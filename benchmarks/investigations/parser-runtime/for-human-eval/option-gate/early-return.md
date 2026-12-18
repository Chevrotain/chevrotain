# Evaluate an OPTION gate directly

[Patch](early-return.patch) · [Method and controls](../../../README.md) · Base: `987bda1e`

**Decision:** Review this small change separately. It preserved call order and won all six ECMA5 rounds. The other two intervals include zero.

The patch calls the gate once before lookahead. A false result ends the option immediately.
The original code creates a function that captures the gate and the lookahead function.
The ECMA5 input calls a gate 2,711 times per document. JSON and CSS use no gates.

Sixteen extra cases covered both parser types with recovery on and off.
The tests recorded call order for a gate that throws, a false gate, a lookahead miss, and a match.
The tests also examined the action result or the label in the CST.

The package passed 794 tests. All benchmark workers passed the output comparisons. The [input comparisons](../../../README.md#input-comparisons) also matched the reference.

## parse, 6 rounds, recovery off

| Grammar | Reference docs/s | Candidate docs/s | Change |     95% interval | Wins |
| ------- | ---------------: | ---------------: | -----: | ---------------: | ---: |
| JSON    |        20,802.12 |        20,849.16 | +0.12% | −1.13% to +0.64% |  3/6 |
| CSS     |         6,184.22 |         6,240.09 | +0.71% | −0.14% to +2.45% |  5/6 |
| ECMA5   |           949.53 |           989.99 | +4.10% | +2.77% to +5.30% |  6/6 |

<details>
<summary>Throughput changes in round order</summary>

Candidate bundle SHA-256: `1bf4d24eddbdaab1efac622a571a4f5db08f873433b3a73c20d123e9dd5a3d7e`.

**parse, 6 rounds, recovery off** (20:41:42 UTC, 41.6 s)

| Round | First build |   JSON |    CSS |  ECMA5 |
| ----: | ----------- | -----: | -----: | -----: |
|     1 | Reference   | −0.84% | +0.70% | +5.03% |
|     2 | Candidate   | −1.42% | +0.17% | +3.81% |
|     3 | Reference   | +0.84% | +3.48% | +5.58% |
|     4 | Candidate   | −0.11% | +0.72% | +4.39% |
|     5 | Reference   | +0.43% | +1.42% | +3.76% |
|     6 | Candidate   | +0.35% | −0.46% | +1.78% |

</details>

## Reproduce

Start in a clean checkout of `987bda1e` with the workspace dependencies installed.
Apply this patch alone.

```sh
git apply benchmarks/investigations/parser-runtime/for-human-eval/option-gate/early-return.patch
cd benchmarks/nodejs-parser
bun run benchmark --baseline 13.4.0 --candidate local --scenario parse --rounds 6 --warmup-ms 300 --batch-ms 80 --batches 9
```
