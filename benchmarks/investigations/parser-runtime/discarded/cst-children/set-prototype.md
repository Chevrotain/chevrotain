# Set the prototype of each child dictionary to null

[Patch](set-prototype.patch) · [Method and controls](../../../README.md#december-18-measurements) · Base: `987bda1e`

**Decision:** Reject for throughput. The trees took 37–42% less heap, but parsing lost all 36 pairs.

The ECMA5 fixture creates 20,302 CST nodes per document. V8 uses dictionary storage for each `Object.create(null)` on this host.
The patch starts with an object literal and calls `Object.setPrototypeOf` before the first insertion.
It keeps the null prototype and leaves the insertion code intact.

A separate traversal used V8's `%HasFastProperties` with `--allow-natives-syntax`. All 26,033 child dictionaries used fast properties with this patch.
The reference used none. The change in storage did not offset the cost of the new construction path.

## Retained heap per tree

| Grammar | Reference bytes | Candidate bytes |  Change |
| ------- | --------------: | --------------: | ------: |
| JSON    |         593,375 |         374,798 | −36.84% |
| CSS     |       1,343,974 |         784,283 | −41.64% |
| ECMA5   |       6,291,599 |       3,638,055 | −42.18% |

Each build ran in six fresh processes with `--expose-gc` and recovery off. Each process warmed up with 200 parses.
The process kept 100 JSON trees, 48 CSS trees or 12 ECMA5 trees. All trees shared the input tokens.
The estimate divides the change in `heapUsed` after garbage collection by the tree count. Each column gives the median for that build.
These estimates exclude the parser and input. They do not measure peak heap use.

Twelve additional parses covered wide nodes and labels such as `__proto__`, `constructor` and `toString`.
The [24,552 short inputs](../../../README.md#additional-tests-for-the-combined-patch) also matched the reference.

The package passed 794 tests. The [144 input comparisons](../../../README.md#input-comparisons) matched the reference. All 48 action and CST cases passed.

## Throughput

| Run    | Scenario | Recovery | Pairs | Grammar | Reference docs/s | Candidate docs/s |  Change |       95% interval | Wins |
| ------ | -------- | -------- | ----: | ------- | ---------------: | ---------------: | ------: | -----------------: | ---: |
| screen | cst      | off      |     6 | JSON    |         5,750.19 |         3,933.47 | −31.23% | −32.23% to −29.35% |  0/6 |
| screen | cst      | off      |     6 | CSS     |         2,481.01 |         1,562.48 | −37.02% | −37.46% to −36.03% |  0/6 |
| screen | cst      | off      |     6 | ECMA5   |           447.08 |           273.92 | −38.32% | −44.24% to −37.65% |  0/6 |
| screen | cst      | on       |     6 | JSON    |         5,833.96 |         3,939.11 | −32.50% | −33.35% to −31.48% |  0/6 |
| screen | cst      | on       |     6 | CSS     |         2,444.31 |         1,578.72 | −36.00% | −36.42% to −35.18% |  0/6 |
| screen | cst      | on       |     6 | ECMA5   |           437.71 |           278.87 | −37.46% | −38.54% to −35.10% |  0/6 |

<details>
<summary>Paired changes in execution order</summary>

Candidate bundle SHA-256: `361736673a3203d8c6de58b0bd62a11526351f2e6839cf2257daa4211dafd134`.

The reference ran first in odd rounds. The candidate ran first in even rounds.

**screen, cst, recovery off** (01:29:56 UTC, 42.7 s)

| Round |    JSON |     CSS |   ECMA5 |
| ----: | ------: | ------: | ------: |
|     1 | −31.09% | −36.91% | −38.63% |
|     2 | −31.84% | −37.13% | −49.14% |
|     3 | −27.88% | −37.24% | −39.35% |
|     4 | −32.62% | −35.73% | −38.01% |
|     5 | −30.82% | −37.67% | −37.66% |
|     6 | −31.36% | −36.33% | −37.64% |

**screen, cst, recovery on** (01:30:39 UTC, 42.6 s)

| Round |    JSON |     CSS |   ECMA5 |
| ----: | ------: | ------: | ------: |
|     1 | −30.95% | −36.28% | −37.82% |
|     2 | −32.53% | −35.35% | −39.26% |
|     3 | −32.46% | −36.05% | −37.36% |
|     4 | −33.25% | −35.00% | −34.55% |
|     5 | −33.45% | −36.57% | −35.65% |
|     6 | −32.00% | −35.96% | −37.55% |

</details>

## Reproduce

Apply this patch alone in a clean checkout of `987bda1e`. See the [build instructions](../../../README.md#reproduce-a-comparison).

```sh
git apply benchmarks/investigations/parser-runtime/discarded/cst-children/set-prototype.patch
cd benchmarks/nodejs-parser
bun run benchmark --baseline 13.4.0 --candidate local --scenario cst --rounds 6 --warmup-ms 300 --batch-ms 80 --batches 9
bun run benchmark --baseline 13.4.0 --candidate local --scenario cst --recovery-enabled --rounds 6 --warmup-ms 300 --batch-ms 80 --batches 9
cd ../..
```
