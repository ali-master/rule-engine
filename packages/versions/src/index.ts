import { randomUUID } from "node:crypto";
import {
  writeFile,
  rm,
  readFile,
  readdir,
  mkdir,
  link,
} from "node:fs/promises";
import { join } from "node:path";
import { RuleEngine } from "@usex/rule-engine";
import type { RuleType } from "@usex/rule-engine";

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
  async read(id: string, version: number): Promise<RuleType> {
    return checked(
      JSON.parse(
        await readFile(
          join(await this.directory(id), `${revision(version)}.json`),
          "utf8",
        ),
      ),
    );
  }
  async save(id: string, rule: RuleType, expected: number) {
    const version = revision(expected + 1);
    if ((await this.history(id)).at(-1) !== (expected || undefined))
      throw new Error("Version conflict");
    const directory = await this.directory(id);
    const temp = join(directory, `${randomUUID()}.tmp`);
    const json = JSON.stringify(rule);
    checked(JSON.parse(json));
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
  async rollback(id: string, target: number, expected: number) {
    return this.save(id, await this.read(id, target), expected);
  }
}
