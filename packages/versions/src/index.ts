import { verify, sign, randomUUID, createHash } from "node:crypto";
import {
  writeFile,
  rm,
  rename,
  readFile,
  readdir,
  mkdir,
  link,
} from "node:fs/promises";
import { join } from "node:path";
import { RuleEngine } from "@usex/rule-engine";
import type {
  RuleType,
  ExecutionTrace,
  CriteriaObject,
} from "@usex/rule-engine";

import type { KeyObject } from "node:crypto";

import { trace, SpanStatusCode } from "@opentelemetry/api";
import type { Tracer } from "@opentelemetry/api";

import type { Octokit } from "@octokit/rest";

function revision(value: number) {
  if (!Number.isSafeInteger(value) || value < 1)
    throw new RangeError("Invalid version");
  return value;
}
function checked(rule: RuleType) {
  if (!rule || !RuleEngine.validate(rule).isValid)
    throw new Error("Invalid rule");
  return rule;
}

export const stageNames = ["draft", "review", "approved", "published"] as const;
type Stage = (typeof stageNames)[number];

export class RuleVersions {
  constructor(private readonly root: string) {}
  private async directory(id: string) {
    if (!/^[\w-]{1,100}$/.test(id)) throw new Error("Invalid rule id");
    const directory = join(this.root, id);
    await mkdir(directory, { recursive: true, mode: 0o700 });
    return directory;
  }
  async stage(id: string, version: number): Promise<Stage> {
    await this.read(id, version);
    const files = await readdir(await this.directory(id));
    let current: Stage = "draft";
    for (const stage of stageNames.slice(1)) {
      if (!files.includes(`${version}.${stage}`)) break;
      current = stage;
    }
    return current;
  }
  async advance(id: string, version: number, next: Stage, actor: string) {
    const stage = await this.stage(id, version);
    if (
      !actor.trim() ||
      !stageNames.includes(next) ||
      stageNames.indexOf(next) !== stageNames.indexOf(stage) + 1
    )
      throw new Error("Invalid transition");
    const directory = await this.directory(id);
    const temp = join(directory, `${randomUUID()}.tmp`);
    try {
      await writeFile(
        temp,
        JSON.stringify({ actor, at: new Date().toISOString() }),
        { mode: 0o600, flag: "wx" },
      );
      await link(temp, join(directory, `${version}.${next}`));
    } finally {
      await rm(temp, { force: true });
    }
  }
  async history(id: string) {
    const files = await readdir(await this.directory(id));
    return files
      .filter((file) => /^[1-9]\d*\.json$/.test(file))
      .map((file) => revision(Number.parseInt(file, 10)))
      .sort((a, b) => a - b);
  }
  private async snapshot(id: string, version: number) {
    const data = JSON.parse(
      await readFile(
        join(await this.directory(id), `${revision(version)}.json`),
        "utf8",
      ),
    );
    return Object.hasOwn(data, "conditions") ? { rule: data } : data;
  }
  async read(id: string, version: number): Promise<RuleType> {
    return checked((await this.snapshot(id, version)).rule);
  }
  async audit(id: string): Promise<AuditEntry[]> {
    const entries: AuditEntry[] = [];
    const directory = await this.directory(id);
    const files = await readdir(directory);
    for (const version of await this.history(id)) {
      const { event } = await this.snapshot(id, version);
      if (event) entries.push(event);
      for (const action of stageNames.slice(1)) {
        const file = `${version}.${action}`;
        if (files.includes(file))
          entries.push({
            ...JSON.parse(await readFile(join(directory, file), "utf8")),
            version,
            action,
          });
      }
    }
    return entries;
  }
  save(id: string, rule: RuleType, expected: number, actor = "system") {
    return this.append(id, rule, expected, actor);
  }
  private async append(
    id: string,
    rule: RuleType,
    expected: number,
    actor: string,
    from?: number,
  ) {
    if (!actor.trim()) throw new Error("Missing actor");
    const version = revision(expected + 1);
    if ((await this.history(id)).at(-1) !== (expected || undefined))
      throw new Error("Version conflict");
    const directory = await this.directory(id);
    const temp = join(directory, `${randomUUID()}.tmp`);
    const snapshot = checked(JSON.parse(JSON.stringify(rule)));
    const json = JSON.stringify({
      rule: snapshot,
      event: {
        version,
        actor,
        from,
        action: from ? "rollback" : "draft",
        at: new Date().toISOString(),
      },
    });
    try {
      await writeFile(temp, json, { flag: "wx", mode: 0o600 });
      await link(temp, join(directory, `${version}.json`));
      return version;
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === "EEXIST")
        throw new Error("Version conflict");
      throw error;
    } finally {
      await rm(temp, { force: true });
    }
  }
  async rollback(
    id: string,
    target: number,
    expected: number,
    actor = "system",
  ) {
    return this.append(
      id,
      await this.read(id, target),
      expected,
      actor,
      target,
    );
  }
}

export interface AuditEntry {
  version: number;
  action: Stage | "rollback";
  actor: string;
  at: string;
  from?: number;
}

export type Role = "viewer" | "editor" | "reviewer" | "publisher";
export function authorized(
  store: RuleVersions,
  actor: string,
  roles: readonly Role[],
) {
  if (!actor.trim()) throw new Error("Missing actor");
  const grants = new Set(roles);
  const requireRole = (role: Role) => {
    if (!grants.has(role)) throw new Error("Forbidden");
  };
  return {
    read(id: string, version: number) {
      requireRole("viewer");
      return store.read(id, version);
    },
    history(id: string) {
      requireRole("viewer");
      return store.history(id);
    },
    audit(id: string) {
      requireRole("reviewer");
      return store.audit(id);
    },
    save(id: string, rule: RuleType, expected: number) {
      requireRole("editor");
      return store.save(id, rule, expected, actor);
    },
    rollback(id: string, target: number, expected: number) {
      requireRole("editor");
      return store.rollback(id, target, expected, actor);
    },
    advance(id: string, version: number, stage: Stage) {
      requireRole(
        stage === "published"
          ? "publisher"
          : stage === "approved"
            ? "reviewer"
            : "editor",
      );
      return store.advance(id, version, stage, actor);
    },
  };
}

export function tenantStore(root: string, tenant: string) {
  if (!/^[\w-]{1,100}$/.test(tenant)) throw new Error("Invalid tenant");
  return new RuleVersions(
    join(root, "tenants", Buffer.from(tenant).toString("hex")),
  );
}

export function environmentStore(
  root: string,
  tenant: string,
  environment: "development" | "staging" | "production",
) {
  if (!["development", "staging", "production"].includes(environment))
    throw new Error("Invalid environment");
  return tenantStore(join(root, "environments", environment), tenant);
}
function bucket(experimentId: string, subject: string) {
  if (!experimentId || !subject)
    throw new Error("Missing experiment or subject");
  return (
    createHash("sha256")
      .update(JSON.stringify([experimentId, subject]))
      .digest()
      .readUInt32BE() /
    2 ** 32
  );
}
export async function experiment(
  id: string,
  subject: string,
  a: RuleType,
  b: RuleType,
  input: Record<string, unknown>,
) {
  const variant = bucket(id, subject) < 0.5 ? "A" : "B";
  const { result } = await RuleEngine.getInstance().trace(
    variant === "A" ? a : b,
    input,
  );
  return { variant, result };
}

export function rollout(id: string, subject: string, percent: number) {
  if (!Number.isFinite(percent) || percent < 0 || percent > 100)
    throw new RangeError("Invalid percentage");
  return bucket(id, subject) * 100 < percent;
}
export function signRule(rule: RuleType, context: string, key: KeyObject) {
  if (key.type !== "private" || key.asymmetricKeyType !== "ed25519" || !context)
    throw new TypeError("Expected context and Ed25519 private key");
  const payload = JSON.stringify(["usex-rule-v1", context, rule]);
  checked(JSON.parse(payload)[2]);
  return {
    payload,
    signature: sign(null, Buffer.from(payload), key).toString("base64url"),
  };
}
export function verifyRule(
  envelope: { payload: string; signature: string },
  context: string,
  key: KeyObject,
) {
  if (!context || key.type !== "public" || key.asymmetricKeyType !== "ed25519")
    throw new TypeError("Expected context and Ed25519 public key");
  const signature = Buffer.from(envelope.signature, "base64url");
  if (
    signature.toString("base64url") !== envelope.signature ||
    !verify(null, Buffer.from(envelope.payload), key, signature)
  )
    throw new Error("Invalid signature");
  const [format, scope, rule] = JSON.parse(envelope.payload);
  if (format !== "usex-rule-v1" || scope !== context)
    throw new Error("Invalid context");
  return checked(rule);
}
export function observeDecision(
  rule: RuleType,
  input: Record<string, unknown>,
  tracer: Tracer = trace.getTracer("@usex/rule-engine"),
) {
  return tracer.startActiveSpan("rule.evaluate", async (span) => {
    try {
      const run = await RuleEngine.getInstance().trace(rule, input);
      span.setAttributes({
        "rule.matched": run.result.isPassed,
        "rule.steps": run.steps.length,
      });
      return run.result;
    } catch (error) {
      span.setStatus({ code: SpanStatusCode.ERROR });
      throw error;
    } finally {
      span.end();
    }
  });
}
export function redactTrace(run: ExecutionTrace) {
  return {
    matched: run.result.isPassed,
    steps: run.steps.map(({ kind, path, isPassed, durationMs }) => ({
      kind,
      path,
      isPassed,
      durationMs,
    })),
  };
}
export async function proposePolicy(
  client: Pick<Octokit, "rest">,
  config: {
    owner: string;
    repo: string;
    base: string;
    id: string;
    version: number;
  },
  rule: RuleType,
) {
  const { owner, repo, base, id, version } = config;
  if (!/^[\w-]{1,100}$/.test(id)) throw new Error("Invalid policy id");
  const path = `policies/${id}/v${revision(version)}.rule.json`;
  const content = Buffer.from(
    `${JSON.stringify(checked(rule), null, 2)}\n`,
  ).toString("base64");
  const branch = `policy/${id}-${version}-${randomUUID()}`;
  const title = `feat(policy): propose ${id} v${version}`;
  const ref = await client.rest.git.getRef({
    owner,
    repo,
    ref: `heads/${base}`,
  });
  await client.rest.git.createRef({
    owner,
    repo,
    ref: `refs/heads/${branch}`,
    sha: ref.data.object.sha,
  });
  await client.rest.repos.createOrUpdateFileContents({
    owner,
    repo,
    path,
    branch,
    content,
    message: title,
  });
  const pr = await client.rest.pulls.create({
    owner,
    repo,
    head: branch,
    base,
    title,
    draft: true,
  });
  return pr.data.html_url;
}
export interface Release {
  version: number;
  envelope: ReturnType<typeof signRule>;
}
export interface Distribution {
  endpoint: string;
  context: string;
  key: KeyObject;
  send?: typeof fetch;
}
function runtime(
  { endpoint, context, key, send = fetch }: Distribution,
  initial?: Release,
  persist?: (release: Release) => Promise<void>,
) {
  const url = new URL(endpoint);
  if (!context || url.protocol !== "https:" || url.username || url.password)
    throw new Error("Invalid distribution configuration");
  function prepare(release: Release) {
    const version = revision(release.version);
    const rule = verifyRule(
      release.envelope,
      JSON.stringify([context, version]),
      key,
    );
    return { version, run: RuleEngine.getInstance().compile(rule) };
  }
  let active = initial ? prepare(initial) : undefined;
  let pending: Promise<number> | undefined;
  async function refresh() {
    const response = await send(url, {
      redirect: "error",
      cache: "no-store",
      signal: AbortSignal.timeout(10000),
    });
    if (!response.ok) throw new Error(`Distribution HTTP ${response.status}`);
    const release: Release = await response.json();
    const next = prepare(release);
    if (active && next.version < active.version)
      throw new Error("Stale revision");
    if (next.version === active?.version) return active.version;
    await persist?.(release);
    active = next;
    return next.version;
  }
  return {
    version: () => active?.version,
    refresh() {
      pending ??= refresh().finally(() => {
        pending = undefined;
      });
      return pending;
    },
    async evaluate(input: CriteriaObject) {
      if (!active) throw new Error("No verified policy");
      return active.run(input);
    },
  };
}
export function remotePolicy(config: Distribution) {
  return runtime(config);
}
export async function offlinePolicy(config: Distribution, directory: string) {
  await mkdir(directory, { recursive: true, mode: 0o700 });
  const name = join(
    directory,
    `${createHash("sha256").update(config.context).digest("hex")}.json`,
  );
  let saved: Release | undefined;
  try {
    saved = JSON.parse(await readFile(name, "utf8"));
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
  }
  return runtime(config, saved, async (release) => {
    const temp = join(directory, `${randomUUID()}.tmp`);
    try {
      await writeFile(temp, JSON.stringify(release), {
        flag: "wx",
        flush: true,
        mode: 0o600,
      });
      await rename(temp, name);
    } finally {
      await rm(temp, { force: true });
    }
  });
}

export interface Listing {
  id: string;
  version: number;
  description: string;
  templates: Record<string, RuleType>;
  operatorPack?: string;
}
function listingKey(id: string, version: number) {
  if (!/^[\w-]{1,80}$/.test(id)) throw new Error("Invalid listing id");
  return `${id}@${revision(version)}.json`;
}
function manifest(data: Listing) {
  listingKey(data.id, data.version);
  if (
    !data.description.trim() ||
    !data.templates ||
    Array.isArray(data.templates) ||
    typeof data.templates !== "object" ||
    (!Object.keys(data.templates).length && !data.operatorPack)
  )
    throw new Error("Empty listing");
  if (
    data.operatorPack !== undefined &&
    (typeof data.operatorPack !== "string" || !data.operatorPack.trim())
  )
    throw new Error("Invalid pack");
  for (const rule of Object.values(data.templates)) checked(rule);
  return data;
}
export class Marketplace {
  constructor(
    private directory: string,
    private packs: ReadonlyMap<string, () => void> = new Map(),
  ) {}
  async publish(item: Listing) {
    const data = manifest(JSON.parse(JSON.stringify(item)));
    await mkdir(this.directory, { recursive: true });
    const temp = join(this.directory, `${randomUUID()}.tmp`);
    try {
      await writeFile(temp, JSON.stringify(data), { flag: "wx", mode: 0o600 });
      await link(temp, join(this.directory, listingKey(data.id, data.version)));
    } finally {
      await rm(temp, { force: true });
    }
  }
  private async load(name: string) {
    const item = manifest(
      JSON.parse(await readFile(join(this.directory, name), "utf8")),
    );
    if (listingKey(item.id, item.version) !== name)
      throw new Error("Listing mismatch");
    return item;
  }
  async search(query = "") {
    await mkdir(this.directory, { recursive: true });
    const items = await Promise.all(
      (await readdir(this.directory))
        .filter((file) => file.endsWith(".json"))
        .sort()
        .map((file) => this.load(file)),
    );
    return items.filter((item) =>
      `${item.id} ${item.description}`
        .toLowerCase()
        .includes(query.toLowerCase()),
    );
  }
  async install(id: string, version: number) {
    const item = await this.load(listingKey(id, version));
    if (item.operatorPack) {
      const register = this.packs.get(item.operatorPack);
      if (!register) throw new Error("Untrusted pack");
      register();
    }
    return item.templates;
  }
}
