import { zipSync, strToU8 } from "fflate";
import { fixture } from "./Record";
import { download } from "./Share";
import { Code } from "../Explorer";
import type { Run } from "../runtime";
import type { StudioProps } from "./ui";
export function archive(row: Run) {
  const data = fixture(row);
  return zipSync({
    "package.json": strToU8(
      JSON.stringify(
        {
          name: "decision-repro",
          private: true,
          type: "module",
          scripts: { test: "vitest run", watch: "vitest" },
          dependencies: { "@usex/rule-engine": "0.0.4", vitest: "^4.0.0" },
        },
        null,
        2,
      ),
    ),
    "fixture.json": strToU8(JSON.stringify(data, null, 2)),
    "decision.test.js": strToU8(`import {it,expect} from "vitest"
import {Evaluator,RuleEngine} from "@usex/rule-engine"
import t from "./fixture.json"
it(t.name,async()=>{
 const providers=Object.fromEntries(Object.entries(t.facts).map(([k,v])=>[k,()=>v]))
 expect(RuleEngine.validate(t.rule).isValid).toBe(true);const trace=await new Evaluator().trace(t.rule,t.input,true,providers)
 expect(trace.result).toMatchObject(t.expected)
})`),
    "README.md": strToU8(
      "# Decision replay\n\nUse Node 22.12+ and npm install followed by npm test. Edit fixture.json in npm run watch. Check the engine version and supply missing custom operators. Review captured literals and inputs before sharing.",
    ),
  });
}
export default function Repro({ run }: StudioProps) {
  if (!run || !(run.input || run.resolved) || run.error || run.overridden)
    return <p>Select an unmodified successful call with inputs.</p>;
  return (
    <>
      <Code title="Review captured data" value={fixture(run)} />
      <button
        className="primary"
        onClick={() =>
          download(
            new Blob([new Uint8Array(archive(run))], {
              type: "application/zip",
            }),
            "decision.zip",
          )
        }
      >
        Download reproduction ZIP
      </button>
    </>
  );
}
