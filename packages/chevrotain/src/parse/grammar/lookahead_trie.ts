import type { TokenType } from "@chevrotain/types";

export class LookaheadTrie {
  private children?: Map<number, LookaheadTrie>;
  private endsPath = false;

  add(path: TokenType[], index = 0): void {
    if (index === path.length) {
      this.endsPath = true;
      return;
    }

    const token = path[index];
    this.child(token.tokenTypeIdx!).add(path, index + 1);
    for (const id of token.categoryMatches!) {
      this.child(id).add(path, index + 1);
    }
  }

  private child(id: number): LookaheadTrie {
    this.children ??= new Map();
    let node = this.children.get(id);
    if (node === undefined) {
      node = new LookaheadTrie();
      this.children.set(id, node);
    }
    return node;
  }

  overlaps(path: TokenType[], index = 0): boolean {
    if (index === path.length) return this.endsPath;
    if (this.children === undefined) return false;

    const token = path[index];
    if (this.children.get(token.tokenTypeIdx!)?.overlaps(path, index + 1)) {
      return true;
    }
    // Two different categories can match the same concrete token.
    for (const id of token.categoryMatches!) {
      if (this.children.get(id)?.overlaps(path, index + 1)) return true;
    }
    return false;
  }
}
