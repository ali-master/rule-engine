declare module "dmn-moddle" {
  interface Entry {
    text: string;
  }
  interface Table {
    $type: string;
    hitPolicy: string;
    input: { inputExpression: Entry }[];
    output: { defaultOutputEntry?: Entry }[];
    rule: { inputEntry: Entry[]; outputEntry: Entry[] }[];
  }
  export default class Moddle {
    fromXML(xml: string): Promise<{
      warnings: unknown[];
      rootElement: { drgElement: { $type: string; decisionLogic: Table }[] };
    }>;
  }
}
