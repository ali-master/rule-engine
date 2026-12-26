import { tmpdir } from "node:os";
import { join } from "node:path";
import { rm, mkdtemp } from "node:fs/promises";
import { RuleEngine, Operators } from "@usex/rule-engine";
import { vi, it, expect } from "vitest";
import type { AuditEntry } from "../src";
import {
  verifyRule,
  tenantStore,
  stageNames,
  signRule,
  RuleVersions,
  rollout,
  remotePolicy,
  redactTrace,
  proposePolicy,
  offlinePolicy,
  observeDecision,
  Marketplace,
  experiment,
  environmentStore,
  authorized,
} from "../src";

import { generateKeyPairSync } from "node:crypto";

import type { Tracer } from "@opentelemetry/api";

it("retains snapshots across restarts, serializes competing writers and appends rollbacks", async () => {
  const root = await mkdtemp(join(tmpdir(), "versions-"));
  try {
    const store = new RuleVersions(root);
    const rule = {
      conditions: {
        and: [{ field: "x", operator: Operators.Equals, value: 1 }],
      },
    };
    expect(await store.save("policy", rule, 0)).toBe(1);
    const newer = { ...rule, default: { value: false } };
    const attempts = await Promise.allSettled([
      store.save("policy", newer, 1),
      store.save("policy", newer, 1),
    ]);
    expect(attempts.map((a) => a.status).sort()).toEqual([
      "fulfilled",
      "rejected",
    ]);
    await expect(store.save("policy", rule, 1)).rejects.toThrow("conflict");
    expect(await store.rollback("policy", 1, 2)).toBe(3);
    expect(await new RuleVersions(root).read("policy", 3)).toEqual(rule);
    expect(await store.read("policy", 2)).toEqual(newer);
    await expect(store.save("policy", { conditions: {} }, 3)).rejects.toThrow();
    await expect(store.read("../bad", 1)).rejects.toThrow();
    expect(await store.history("policy")).toEqual([1, 2, 3]);
  } finally {
    await rm(root, { force: true, recursive: true });
  }
});
const policy = {
  conditions: { and: [{ field: "x", operator: Operators.Equals, value: 1 }] },
};
async function temporary(
  run: (store: RuleVersions, root: string) => Promise<void>,
) {
  const root = await mkdtemp(join(tmpdir(), "workflow-"));
  try {
    await run(new RuleVersions(root), root);
  } finally {
    await rm(root, { force: true, recursive: true });
  }
}
it("requires ordered approvals per immutable revision", () =>
  temporary(async (store, root) => {
    await store.save("policy", policy, 0);
    await expect(
      store.advance("policy", 1, "published", "alice"),
    ).rejects.toThrow();
    for (const next of stageNames.slice(1))
      await store.advance("policy", 1, next, "alice");
    expect(await new RuleVersions(root).stage("policy", 1)).toBe("published");
    await store.save("policy", policy, 1);
    expect(await store.stage("policy", 2)).toBe("draft");
  }));
it("ties actor, transition and rollback records to snapshots", () =>
  temporary(async (store) => {
    await store.save("policy", policy, 0, "alice");
    await store.advance("policy", 1, "review", "bob");
    await store.rollback("policy", 1, 1, "chris");
    const entries: AuditEntry[] = await store.audit("policy");
    expect(entries.map((x) => [x.action, x.actor, x.from])).toEqual([
      ["draft", "alice", undefined],
      ["review", "bob", undefined],
      ["rollback", "chris", 1],
    ]);
    expect(await store.read("policy", 2)).toEqual(policy);
  }));
it("checks independent grants before reads, edits and publication", () =>
  temporary(async (store) => {
    const editor = authorized(store, "alice", ["editor"]);
    await editor.save("policy", policy, 0);
    expect(() => editor.read("policy", 1)).toThrow("Forbidden");
    expect(() => editor.advance("policy", 1, "published")).toThrow("Forbidden");
    expect(
      await authorized(store, "bob", ["viewer"]).read("policy", 1),
    ).toEqual(policy);
  }));
it("isolates histories even on case-insensitive filesystems", () =>
  temporary(async (_, root) => {
    await tenantStore(root, "Team").save("p", policy, 0);
    expect(await tenantStore(root, "team").history("p")).toEqual([]);
    expect(() => tenantStore(root, "..")).toThrow();
  }));
it("isolates releases across environments", () =>
  temporary(async (_, root) => {
    const dev = environmentStore(root, "team", "development");
    const prod = environmentStore(root, "team", "production");
    await dev.save("p", policy, 0);
    expect(await prod.history("p")).toEqual([]);
    await prod.save("p", await dev.read("p", 1), 0);
    expect(await prod.stage("p", 1)).toBe("draft");
  }));
it("assigns stable subjects and executes only the chosen arm", async () => {
  const run = (subject: string) =>
    experiment(
      "shipping",
      subject,
      policy,
      { ...policy, default: { value: 42 } },
      { x: 0 },
    );
  expect(await run("abc")).toEqual(await run("abc"));
  const samples = await Promise.all(
    Array.from({ length: 20 }, (_, i) => run(String(i))),
  );
  expect(new Set(samples.map((row) => row.variant)).size).toBe(2);
  for (const sample of samples)
    expect(sample.result.value).toBe(sample.variant === "A" ? false : 42);
});
it("grows a stable rollout cohort monotonically", () => {
  for (let i = 0; i < 100; i++) {
    const enabled = (n: number) => rollout("release", String(i), n);
    expect(enabled(0)).toBe(false);
    expect(enabled(100)).toBe(true);
    if (enabled(25)) expect(enabled(50)).toBe(true);
  }
  expect(() => rollout("release", "x", 101)).toThrow();
});
it("verifies the payload against the expected context and trusted key", () => {
  const { privateKey, publicKey } = generateKeyPairSync("ed25519");
  const signed = signRule(policy, "acme/prod/1", privateKey);
  expect(verifyRule(signed, "acme/prod/1", publicKey)).toEqual(policy);
  expect(() => verifyRule(signed, "other", publicKey)).toThrow();
  expect(() =>
    verifyRule(
      { ...signed, payload: `${signed.payload} ` },
      "acme/prod/1",
      publicKey,
    ),
  ).toThrow();
});
it("ends telemetry spans on success and failure without emitting data", async () => {
  const span = { end: vi.fn(), setStatus: vi.fn(), setAttributes: vi.fn() };
  const tracer = {
    startActiveSpan: (_: string, callback: Function) => callback(span),
  } as unknown as Tracer;
  await observeDecision(policy, { x: 1, secret: "private" }, tracer);
  await expect(
    observeDecision({ conditions: {} }, {}, tracer),
  ).rejects.toBeDefined();
  expect(span.end).toHaveBeenCalledTimes(2);
  expect(span.setStatus).toHaveBeenCalledOnce();
  expect(JSON.stringify(span.setAttributes.mock.calls)).not.toContain(
    "private",
  );
});
it("drops sensitive messages, field names, payloads and values", async () => {
  const run = await RuleEngine.getInstance().trace(
    {
      conditions: {
        and: [{ field: "secret", operator: Operators.Equals, value: "secret" }],
        result: { value: "secret", message: "secret" },
      },
    },
    { secret: "secret" },
    { includeValues: true },
  );
  expect(JSON.stringify(redactTrace(run))).not.toContain("secret");
  expect(run.result.value).toBe("secret");
});
it("proposes validated immutable revisions via a draft pull request", async () => {
  const git = {
    getRef: vi.fn(async () => ({ data: { object: { sha: "base" } } })),
    createRef: vi.fn(),
  };
  const repos = { createOrUpdateFileContents: vi.fn() };
  const pulls = {
    create: vi.fn(async () => ({ data: { html_url: "draft" } })),
  };
  const client = { rest: { git, repos, pulls } } as unknown as Parameters<
    typeof proposePolicy
  >[0];
  const config = { owner: "o", repo: "r", base: "main", id: "age", version: 1 };
  await expect(
    proposePolicy(client, config, { conditions: {} }),
  ).rejects.toThrow();
  expect(git.getRef).not.toHaveBeenCalled();
  expect(
    await proposePolicy(client, config, {
      conditions: {
        and: [{ field: "x", operator: Operators.Equals, value: 1 }],
      },
    }),
  ).toBe("draft");
  expect(repos.createOrUpdateFileContents).toHaveBeenCalledWith(
    expect.objectContaining({ path: "policies/age/v1.rule.json" }),
  );
  expect(pulls.create).toHaveBeenCalledWith(
    expect.objectContaining({ draft: true, base: "main" }),
  );
});
const keys = generateKeyPairSync("ed25519");
const release = (version: number) => ({
  version,
  envelope: signRule(
    {
      conditions: {
        and: [{ field: "x", operator: Operators.Equals, value: 1 }],
      },
    },
    JSON.stringify(["scope", version]),
    keys.privateKey,
  ),
});
const config = {
  endpoint: "https://example.test/active",
  context: "scope",
  key: keys.publicKey,
};
it("activates only verified newer remote policies", async () => {
  let body = release(2);
  const remote = remotePolicy({
    ...config,
    send: async () => Response.json(body),
  });
  await expect(remote.evaluate({})).rejects.toThrow("No verified");
  expect(await remote.refresh()).toBe(2);
  body = release(1);
  await expect(remote.refresh()).rejects.toThrow("Stale");
  body.version = 3;
  await expect(remote.refresh()).rejects.toThrow("context");
  expect((await remote.evaluate({ x: 1 })).isPassed).toBe(true);
});
it("revalidates persisted releases without networking at startup", async () => {
  const dir = await mkdtemp(join(tmpdir(), "offline-"));
  try {
    const online = await offlinePolicy(
      { ...config, send: async () => Response.json(release(4)) },
      dir,
    );
    await online.refresh();
    const offline = await offlinePolicy(
      {
        ...config,
        send: async () => {
          throw new Error("down");
        },
      },
      dir,
    );
    await expect(offline.refresh()).rejects.toThrow("down");
    expect((await offline.evaluate({ x: 1 })).isPassed).toBe(true);
    await expect(
      offlinePolicy(
        { ...config, key: generateKeyPairSync("ed25519").publicKey },
        dir,
      ),
    ).rejects.toThrow();
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});
it("publishes immutable templates and installs only trusted packs", async () => {
  const dir = await mkdtemp(join(tmpdir(), "market-"));
  try {
    const register = vi.fn();
    const market = new Marketplace(dir, new Map([["extra", register]]));
    const item = {
      id: "age",
      version: 1,
      description: "Eligibility",
      templates: {
        adult: {
          conditions: {
            and: [{ field: "age", operator: Operators.GreaterThan, value: 17 }],
          },
        },
      },
      operatorPack: "extra",
    };
    await market.publish(item);
    await expect(market.publish(item)).rejects.toThrow();
    expect(await market.search("elig")).toEqual([item]);
    await expect(new Marketplace(dir).install("age", 1)).rejects.toThrow(
      "Untrusted",
    );
    expect(await market.install("age", 1)).toEqual(item.templates);
    expect(register).toHaveBeenCalledOnce();
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});
