#!/usr/bin/env node
import { readFile } from "node:fs/promises";
import process from "node:process";
import { createInterface } from "node:readline";
import { localURL, terminal } from "../dist/monitor-cli.js";
const [cmd, raw, flag] = process.argv.slice(2);
if (cmd !== "monitor" || !raw)
  throw new Error(
    "Usage: rule-devtools monitor <session.json|loopback-url> [--once]",
  );
const once = flag === "--once";
const url = raw.includes("://") ? localURL(raw) : null;
let query = "";
let done = false;
if (!once) {
  const input = createInterface({ input: process.stdin });
  input.on("line", (line) => {
    if (line === ":q") {
      done = true;
      input.close();
    } else query = line === ":all" ? "" : line;
  });
  input.on("SIGINT", () => {
    done = true;
    input.close();
  });
}
async function read() {
  if (!url) return readFile(raw, "utf8");
  const token = process.env.USEX_RULE_TOKEN;
  if (!token) throw new Error("Missing USEX_RULE_TOKEN");
  const res = await fetch(url, {
    headers: { Authorization: `Bearer ${token}` },
    redirect: "error",
    signal: AbortSignal.timeout(5000),
  });
  if (!res.ok) throw new Error("Connection failed");
  return res.text();
}
async function draw() {
  if (done) return;
  try {
    const data = terminal(await read(), query);
    if (process.stdout.isTTY && !once)
      process.stdout.write("\u001B[2J\u001B[H");
    process.stdout.write("◈  RULE ENGINE   ·   filter / :all / :q\n");
    process.stdout.write(`${data || "No matches"}\n`);
  } catch (error) {
    if (once) throw error;
    console.error("Recording unavailable");
  }
  if (!once && !done) setTimeout(draw, 1000);
}
void draw().catch((e) => {
  process.stderr.write(String(e));
  process.exitCode = 1;
});
