import { TreeRuleBuilder, RuleBuilder } from "@usex/rule-engine-builder";
import type { RuleBuilderProps, FieldConfig } from "@usex/rule-engine-builder";

const fields: FieldConfig[] = [{ name: "name", label: "Name", type: "string" }];
const options: RuleBuilderProps = {
  title: "Customer status",
  fields,
  defaultTheme: "dark",
  testCases: [{ name: "Sample", input: { name: "Alex" } }],
};
<RuleBuilder {...options} readOnly />;
<TreeRuleBuilder fields={fields} />;
// @ts-expect-error Public component props must not degrade to any.
<RuleBuilder readOnly="yes" />;
