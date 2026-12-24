import type { CstNode, CstParser } from "@chevrotain/types";

export type VisitorParser = Pick<CstParser, "getBaseCstVisitorConstructor">;
export type RuleChildren = Record<string, CstNode[]>;

export function countingVisitor(parser: VisitorParser) {
  return class extends parser.getBaseCstVisitorConstructor<void, void>() {
    // Make visits observable and detect incomplete CST traversal.
    count = 0;

    visitAll(nodes?: CstNode[]) {
      if (nodes) {
        for (const node of nodes) this.visit(node);
      }
    }
  };
}
