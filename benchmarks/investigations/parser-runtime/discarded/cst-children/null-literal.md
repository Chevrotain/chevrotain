# Create the child dictionary with a null prototype literal

[Patch](null-literal.patch) · [Method and controls](../../../README.md#december-18-measurements) · Base: `987bda1e`

**Decision:** Keep `Object.create(null)`. The literal lost all 18 pairs.

This patch sets `__proto__` in the object literal. It avoids a separate [prototype change](set-prototype.md) for each node.
The type assertion describes the result to TypeScript. The literal creates no own property named `__proto__`.

The V8 probe found dictionary storage for all 26,033 nodes across the three inputs. The reference used the same storage.
Twelve extra parses preserved the null prototype, label order and token identity across two uses of each parser.

The package passed 794 tests. The [144 input comparisons](../../../README.md#input-comparisons) matched the reference. All 48 action and CST cases passed.

## Throughput

| Run    | Scenario | Recovery | Pairs | Grammar | Reference docs/s | Candidate docs/s |  Change |       95% interval | Wins |
| ------ | -------- | -------- | ----: | ------- | ---------------: | ---------------: | ------: | -----------------: | ---: |
| screen | cst      | off      |     6 | JSON    |         5,686.57 |         3,499.07 | −37.45% | −39.04% to −36.51% |  0/6 |
| screen | cst      | off      |     6 | CSS     |         2,393.66 |         1,381.76 | −42.65% | −44.00% to −41.38% |  0/6 |
| screen | cst      | off      |     6 | ECMA5   |           428.01 |           258.26 | −39.45% | −48.87% to −37.39% |  0/6 |

<details>
<summary>Paired changes in execution order</summary>

Candidate bundle SHA-256: `72f4bff09989956f61c093c6b6bc33f3e4da6e6c9651153c7a24aeb4910bf9a5`.

The reference ran first in odd rounds. The candidate ran first in even rounds.

**screen, cst, recovery off** (01:32:50 UTC, 42.9 s)

| Round |    JSON |     CSS |   ECMA5 |
| ----: | ------: | ------: | ------: |
|     1 | −37.57% | −43.22% | −36.29% |
|     2 | −36.85% | −40.90% | −56.28% |
|     3 | −38.66% | −41.86% | −38.49% |
|     4 | −37.33% | −43.01% | −39.96% |
|     5 | −36.18% | −44.79% | −41.45% |
|     6 | −39.42% | −42.29% | −38.94% |

</details>

## Reproduce

Apply this patch alone in a clean checkout of `987bda1e`. See the [build instructions](../../../README.md#reproduce-a-comparison).

```sh
git apply benchmarks/investigations/parser-runtime/discarded/cst-children/null-literal.patch
cd benchmarks/nodejs-parser
bun run benchmark --baseline 13.4.0 --candidate local --scenario cst --rounds 6 --warmup-ms 300 --batch-ms 80 --batches 9
cd ../..
```
