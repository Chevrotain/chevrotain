import type { LookaheadSequence } from "@chevrotain/types";

export const MAX_DENSE_DFA_CELLS = 4096;
const MAX_RECURSIVE_DFA_PATH_LENGTH = 32;

interface DfaTransition {
  state: number;
  tokenTypeIdx: number;
  target: number;
}

export interface DfaLookaheadMachine {
  root: number | undefined;
  fallbacks: (number | undefined)[];
  transitions: DfaTransition[];
  minTokenTypeIdx: number;
  maxTokenTypeIdx: number;
}

export function denseDfaCellCount(machine: DfaLookaheadMachine): number {
  // Each state needs one fallback column in addition to the token ID range.
  const width = machine.maxTokenTypeIdx - machine.minTokenTypeIdx + 1;
  return machine.fallbacks.length * (Math.max(0, width) + 1);
}

/**
 * In microbenchmarks, Dense DFA beat path scanning with one multi-token
 * path and one single-token path. A lone multi-token path had mixed results.
 * For single-token decisions, specialized lookups were faster than Dense DFA.
 * The maximum path length limits recursion depth during DFA construction.
 */
export function isDfaLookaheadProfitable(
  alternatives: LookaheadSequence[],
): boolean {
  let multiTokenPaths = 0;
  let nonEmptyPaths = 0;
  for (const alternative of alternatives) {
    for (const path of alternative) {
      if (path.length > MAX_RECURSIVE_DFA_PATH_LENGTH) return false;
      if (path.length > 0) nonEmptyPaths++;
      if (path.length > 1) multiTokenPaths++;
    }
  }
  return multiTokenPaths >= 1 && nonEmptyPaths >= 2;
}

export function selectDfa(
  paths: LookaheadSequence[],
  hasPredicates: boolean,
  dynamicTokensEnabled: boolean,
) {
  if (hasPredicates || dynamicTokensEnabled || !isDfaLookaheadProfitable(paths))
    return;
  return buildDfaLookaheadMachine(paths);
}

export function buildDfaLookaheadMachine(
  alternatives: LookaheadSequence[],
): DfaLookaheadMachine | undefined {
  const machine: DfaLookaheadMachine = {
    root: undefined,
    fallbacks: [],
    transitions: [],
    minTokenTypeIdx: Infinity,
    maxTokenTypeIdx: -Infinity,
  };
  const paths: LookaheadSequence = [];
  const owners: number[] = [];
  for (let i = 0; i < alternatives.length; i++) {
    for (const path of alternatives[i]) {
      if (path.length > MAX_RECURSIVE_DFA_PATH_LENGTH) return undefined;
      paths.push(path);
      owners.push(i);
    }
  }
  if (!paths.length) return machine;

  const states = new Map<string, number>();
  function compileState(
    ids: number[],
    depth: number,
    completed?: number,
  ): number | undefined {
    // IDs stay in grammar order. A completed path shadows its own and all later alternatives.
    const end = ids.find((id) => paths[id].length === depth);
    if (end !== undefined) {
      completed = owners[end];
      ids = ids.filter((id) => owners[id] < owners[end]);
    }
    const fallback = completed === undefined ? undefined : -completed - 1;
    if (!ids.length) return fallback;

    const key = `${depth}:${completed}:${ids.join(",")}`;
    const existing = states.get(key);
    if (existing !== undefined) return existing;

    const state = machine.fallbacks.length;
    machine.fallbacks.push(fallback);
    if (denseDfaCellCount(machine) > MAX_DENSE_DFA_CELLS) return undefined;
    states.set(key, state);

    const byToken = new Map<number, number[]>();
    for (const id of ids) {
      const token = paths[id][depth];
      const matches = token.categoryMatches!;
      for (let i = -1; i < matches.length; i++) {
        const idx = i === -1 ? token.tokenTypeIdx! : matches[i];
        let group = byToken.get(idx);
        if (!group) {
          machine.minTokenTypeIdx = Math.min(machine.minTokenTypeIdx, idx);
          machine.maxTokenTypeIdx = Math.max(machine.maxTokenTypeIdx, idx);
          if (denseDfaCellCount(machine) > MAX_DENSE_DFA_CELLS)
            return undefined;
          group = [];
          byToken.set(idx, group);
        }
        group.push(id);
      }
    }

    for (const [tokenTypeIdx, next] of byToken) {
      const target = compileState(next, depth + 1, completed);
      if (target === undefined) return undefined;
      machine.transitions.push({ state, tokenTypeIdx, target });
    }
    return state;
  }

  machine.root = compileState(
    paths.map((_, id) => id),
    0,
  );
  return machine.root === undefined ? undefined : machine;
}
