# Reuse only the CST stack that the parser created

[Patch](owned-array.patch) · [Method and controls](../../../README.md#december-18-measurements) · Base: `987bda1e`

**Decision:** Investigate first for CST throughput. The six repeats gained 5.14–7.21% and won 95 of 96 pairs. All 48 subclass arrays stayed intact.

The [array guard](../../discarded/cst-stack/clear-array.md#array-name-conflict) accepted any array in `CST_STACK`.
It erased data in a subclass. Testing for an [empty array](../../discarded/cst-stack/keep-empty.md) still accepted a frozen array.
This patch saves a reference to the original stack under a symbol at construction.
If the field still refers to that array and the array accepts new properties, reset clears the stack.
Otherwise, reset creates an array and saves its reference.

The [earlier symbol experiment](../../discarded/cst-children/symbol.md) stored the current node and removed the stack.
This change keeps the stack and all node operations. The symbol stores one reference per parser.
The patch changes no grammar decisions.

### Measurements on valid input

The six initial CST comparisons used valid input and the default location mode.
One CSS pair with recovery on lost 47.97%. The table includes this pair.
Both execution orders gave positive medians for all six comparisons.

Each independent CST repeat used 16 pairs per grammar and recovery mode. All six intervals exclude zero.
Both execution orders showed gains. With recovery on, ECMA5 individual pairs ranged from −36.33% to +52.18%.
The ECMA5 median was +5.23% with an interval of +4.40% to +7.17%.
The timing results for the [earlier guard](../../discarded/cst-stack/clear-array.md) belong to that version alone.

With recovery off, a separate probe used `%HasSmiElements` and `%HasObjectElements` in V8.
In each grammar, the first parse changed the array from integer elements to object elements.
The next 31 parses retained the array and its element type. This observation does not isolate the cause of the gain.

### Array ownership

The patch includes tests for an exception during a parse, an unused rule named `CST_STACK` and two subclass arrays.
The [48 array cases](../../discarded/cst-stack/clear-array.md#array-name-conflict) preserved every array in the reference and this candidate.
The candidate used a different array in all 48 cases. It reused its new stack on the next input.
After a test froze that stack, reset replaced it again.

Another 68 cases tested foreign fields and changes to the original array. Both builds passed.
Each parser type used both recovery modes. Each of the four combinations used these cases:

- Fourteen replacement values. These included another parser's stack, two proxies and an array with a read-only length.
- Three changes to the parser's own stack: `Object.seal`, `Object.freeze` and `Object.preventExtensions`.

The [24 property cases](../../../README.md#parser-properties) and the [rule name cases](../../discarded/cst-stack/truncate.md#rule-name-conflict) matched the reference.
The unused rule still becomes unavailable after reset. Other rules work.

### Limits

Extensions can observe the extra symbol and the stable identity of the stack.
If an extension replaces `CST_STACK` with an accessor, reset now calls its getter.
If an extension makes only the original stack length read-only, `Object.isExtensible` still returns `true`.
In that test, all four candidate resets threw a `TypeError`. The reference replaced the stack.
This case requires direct modification of the parser's internal array. The public API does not expose it.

The [126 reuse cases](../../../README.md#cst-reuse), [768 location cases](../../../README.md#location-comparisons), 12 wide CST cases and 14 nested recovery cases passed.
The [234 recovery comparisons](../../../README.md#recovery-comparisons), [24,552 short inputs](../../../README.md#additional-tests-for-the-combined-patch) and 32,856 [separator cases](../../discarded/repetition-recovery/matched-separator.md) matched the reference.

The package passed 800 tests. The [144 input comparisons](../../../README.md#input-comparisons) matched the reference. All 48 action and CST cases passed.

## Throughput

| Run    | Scenario | Recovery | Pairs | Grammar | Reference docs/s | Candidate docs/s | Change |       95% interval |  Wins |
| ------ | -------- | -------- | ----: | ------- | ---------------: | ---------------: | -----: | -----------------: | ----: |
| screen | cst      | off      |     6 | JSON    |         6,093.45 |         6,476.23 | +6.35% |   +4.82% to +7.77% |   6/6 |
| screen | cst      | off      |     6 | CSS     |         2,604.06 |         2,781.97 | +6.71% |   +5.59% to +8.09% |   6/6 |
| screen | cst      | off      |     6 | ECMA5   |           476.26 |           500.68 | +5.90% |   +3.62% to +6.49% |   6/6 |
| screen | cst      | on       |     6 | JSON    |         6,023.27 |         6,327.53 | +5.21% |   +3.06% to +6.83% |   6/6 |
| screen | cst      | on       |     6 | CSS     |         2,542.78 |         2,728.84 | +7.53% | −20.51% to +10.36% |   5/6 |
| screen | cst      | on       |     6 | ECMA5   |           461.70 |           489.68 | +5.57% |   +4.77% to +8.36% |   6/6 |
| repeat | cst      | off      |    16 | JSON    |         6,089.67 |         6,413.40 | +5.39% |   +3.90% to +6.47% | 16/16 |
| repeat | cst      | off      |    16 | CSS     |         2,602.23 |         2,793.77 | +7.21% |   +6.87% to +7.89% | 16/16 |
| repeat | cst      | off      |    16 | ECMA5   |           472.91 |           499.79 | +5.87% |   +5.28% to +6.62% | 16/16 |
| repeat | cst      | on       |    16 | JSON    |         6,052.08 |         6,361.36 | +5.14% |   +4.43% to +5.73% | 16/16 |
| repeat | cst      | on       |    16 | CSS     |         2,553.11 |         2,728.84 | +7.10% |   +6.66% to +7.50% | 16/16 |
| repeat | cst      | on       |    16 | ECMA5   |           461.52 |           486.01 | +5.23% |   +4.40% to +7.17% | 15/16 |
| screen | parse    | off      |     6 | JSON    |        20,886.00 |        20,896.28 | +0.14% |   −0.54% to +1.05% |   3/6 |
| screen | parse    | off      |     6 | CSS     |         6,266.26 |         6,258.27 | −0.13% |   −0.84% to +0.17% |   2/6 |
| screen | parse    | off      |     6 | ECMA5   |           923.07 |           922.09 | −0.24% |   −1.10% to +1.00% |   2/6 |
| screen | parse    | on       |     6 | JSON    |        20,465.39 |        20,254.88 | −0.25% |   −1.61% to +0.18% |   2/6 |
| screen | parse    | on       |     6 | CSS     |         5,829.80 |         5,841.78 | −0.23% |   −1.73% to +1.50% |   3/6 |
| screen | parse    | on       |     6 | ECMA5   |           908.06 |           906.08 | −0.14% |   −0.80% to +0.07% |   2/6 |

<details>
<summary>Paired changes in execution order</summary>

Candidate bundle SHA-256: `96f0e4916c92e3a2f8289ebd6dc32846c3115580e7de11d23882e3c7a78b8eb5`.

The reference ran first in odd rounds. The candidate ran first in even rounds.

**screen, cst, recovery off** (09:16:05 UTC, 42.2 s)

| Round |   JSON |    CSS |  ECMA5 |
| ----: | -----: | -----: | -----: |
|     1 | +7.09% | +6.31% | +3.85% |
|     2 | +5.72% | +5.14% | +5.61% |
|     3 | +8.45% | +7.70% | +6.70% |
|     4 | +5.36% | +8.49% | +6.18% |
|     5 | +4.28% | +7.11% | +3.39% |
|     6 | +6.98% | +6.04% | +6.28% |

**screen, cst, recovery on** (09:16:47 UTC, 42.3 s)

| Round |   JSON |     CSS |  ECMA5 |
| ----: | -----: | ------: | -----: |
|     1 | +4.19% |  +6.96% | +9.51% |
|     2 | +6.71% | −47.97% | +7.21% |
|     3 | +1.94% |  +8.79% | +5.67% |
|     4 | +6.23% |  +7.07% | +5.47% |
|     5 | +4.20% |  +7.98% | +4.10% |
|     6 | +6.94% | +11.94% | +5.43% |

**repeat, cst, recovery off** (09:17:47 UTC, 110.9 s)

| Round |   JSON |     CSS |  ECMA5 |
| ----: | -----: | ------: | -----: |
|     1 | +5.08% |  +8.06% | +7.27% |
|     2 | +4.62% |  +5.12% | +4.98% |
|     3 | +6.41% |  +7.58% | +4.13% |
|     4 | +2.75% |  +7.71% | +6.58% |
|     5 | +3.90% |  +6.66% | +8.75% |
|     6 | +4.83% |  +7.35% | +5.61% |
|     7 | +5.70% |  +7.00% | +4.33% |
|     8 | +2.80% | +10.02% | +5.45% |
|     9 | +6.94% |  +6.93% | +6.15% |
|    10 | +6.63% |  +8.03% | +6.91% |
|    11 | +6.90% |  +6.82% | +5.12% |
|    12 | +5.81% |  +7.08% | +5.99% |
|    13 | +3.69% |  +5.62% | +5.75% |
|    14 | +2.57% |  +6.89% | +9.15% |
|    15 | +6.51% |  +9.09% | +5.28% |
|    16 | +6.47% |  +7.89% | +6.62% |

**repeat, cst, recovery on** (09:19:38 UTC, 111.1 s)

| Round |   JSON |    CSS |   ECMA5 |
| ----: | -----: | -----: | ------: |
|     1 | +5.10% | +6.66% |  +1.23% |
|     2 | +1.67% | +7.75% |  +5.06% |
|     3 | +4.64% | +8.37% |  +4.68% |
|     4 | +5.67% | +7.17% | +52.18% |
|     5 | +5.17% | +6.96% |  +6.18% |
|     6 | +6.54% | +6.44% |  +4.80% |
|     7 | +2.50% | +5.82% |  +2.70% |
|     8 | +6.58% | +8.73% |  +5.75% |
|     9 | +4.69% | +6.83% |  +8.35% |
|    10 | +4.03% | +7.26% |  +5.13% |
|    11 | +4.83% | +7.50% |  +7.17% |
|    12 | +5.39% | +5.35% |  +3.73% |
|    13 | +3.94% | +7.04% | −36.33% |
|    14 | +5.53% | +8.09% |  +7.53% |
|    15 | +6.27% | +4.92% |  +9.31% |
|    16 | +6.63% | +7.33% |  +5.33% |

**screen, parse, recovery off** (09:21:47 UTC, 41.5 s)

| Round |   JSON |    CSS |  ECMA5 |
| ----: | -----: | -----: | -----: |
|     1 | +0.32% | −0.20% | −0.89% |
|     2 | −0.49% | −0.99% | +1.49% |
|     3 | −0.04% | +0.23% | −0.36% |
|     4 | +1.72% | −0.06% | −0.12% |
|     5 | −0.59% | −0.68% | −1.30% |
|     6 | +0.39% | +0.11% | +0.51% |

**screen, parse, recovery on** (09:22:29 UTC, 41.5 s)

| Round |   JSON |    CSS |  ECMA5 |
| ----: | -----: | -----: | -----: |
|     1 | −0.76% | −1.26% | −0.10% |
|     2 | +0.01% | −1.79% | −0.49% |
|     3 | −0.27% | +0.80% | −1.12% |
|     4 | −2.47% | −1.67% | −0.19% |
|     5 | +0.36% | +1.00% | +0.10% |
|     6 | −0.24% | +2.00% | +0.05% |

</details>

## Reproduce

Apply this patch alone in a clean checkout of `987bda1e`. See the [build instructions](../../../README.md#reproduce-a-comparison).

```sh
git apply benchmarks/investigations/parser-runtime/for-human-eval/cst-stack/owned-array.patch
cd benchmarks/nodejs-parser
bun run benchmark --baseline 13.4.0 --candidate local --scenario cst --rounds 6 --warmup-ms 300 --batch-ms 80 --batches 9
bun run benchmark --baseline 13.4.0 --candidate local --scenario cst --recovery-enabled --rounds 6 --warmup-ms 300 --batch-ms 80 --batches 9
bun run benchmark --baseline 13.4.0 --candidate local --scenario cst --rounds 16 --warmup-ms 300 --batch-ms 80 --batches 9
bun run benchmark --baseline 13.4.0 --candidate local --scenario cst --recovery-enabled --rounds 16 --warmup-ms 300 --batch-ms 80 --batches 9
bun run benchmark --baseline 13.4.0 --candidate local --scenario parse --rounds 6 --warmup-ms 300 --batch-ms 80 --batches 9
bun run benchmark --baseline 13.4.0 --candidate local --scenario parse --recovery-enabled --rounds 6 --warmup-ms 300 --batch-ms 80 --batches 9
cd ../..
```
