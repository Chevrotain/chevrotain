# Runtime Performance

This document lists tips and tricks to optimize runtime performance.

## Using a Singleton Parser

Do not create a new Parser instance for each new input.
Instead, re-use a single instance and reset its state between iterations. For example:

```javascript
// reuse the same parser instance.
const parser = new JsonParser([]);

module.exports = function (text) {
  const lexResult = JsonLexer.tokenize(text);

  // setting a new input will RESET the parser instance's state.
  parser.input = lexResult.tokens;

  const value = parser.json();

  return {
    value: value,
    lexErrors: lexResult.errors,
    parseErrors: parser.errors,
  };
};
```

Avoiding the creation of new instances is important to avoid re-paying the Parser's initialization costs.
Additionally, re-using the same instance may leverage hot-spot optimizations of the respective JavaScript engine.

Note that this means that if your parser "carries" additional state, that state should also be reset.
Simply override the Parser's [reset](https://chevrotain.io/documentation/13_7_0/classes/CstParser.html#reset) method
to accomplish that.

## Ensuring Lexer Optimizations

Ensure that the lexer's optimizations are enabled.
The Chevrotain Lexer performs optimizations by filtering the potential token matches
using the next [charCode](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/String/charCodeAt) to be consumed.
These optimizations can provide anywhere from a **30% boost** for small lexers
to **several multiples** improvement in large Lexers with many TokenTypes.

To apply this optimization, the first possible charCodes for **every** TokenType must be identified.
Sometimes a TokenType's first charCodes cannot be automatically identified.
In that case, the lexer will **silently** revert to using the unoptimized algorithms.

If the TokenType's first charCodes cannot be automatically identified, you can set the [`start_chars_hint`](https://chevrotain.io/documentation/13_7_0/interfaces/ITokenConfig.html#start_chars_hint) property when calling `createToken()`. If you define a custom [pattern](https://chevrotain.io/documentation/13_7_0/interfaces/ITokenConfig.html#pattern) for your token, then you should set `start_chars_hint` manually for optimal performance.

It is possible to configure the Lexer to **throw** an error
in case the optimizations cannot be enabled by turning on the
"ensureOptimizations" flag:

```javascript
import { Lexer } from "chevrotain";
const myLexer = new Lexer(
  [
    /* tokens */
  ],
  { ensureOptimizations: true },
);
```

With the "ensureOptimizations" flag enabled, the Lexer will also print error messages
to the console with details on how to resolve optimization errors.

## Caching Arrays of Alternatives

Each time a rule calls `OR` with an array literal, JavaScript creates the array and its callbacks.
In a frequently used rule, even two alternatives can make caching worthwhile.

Use a separate field on the parser instance for each `OR` call.
Declare the field before `performSelfAnalysis()` to keep the parser instance shape stable.
The `||=` operator creates the array once and reuses it on subsequent calls.

```javascript
class BooleanParser extends CstParser {
  booleanAlternatives;

  constructor() {
    super([True, False]);
    this.performSelfAnalysis();
  }

  booleanValue = this.RULE("booleanValue", () => {
    this.OR(
      (this.booleanAlternatives ||= [
        { ALT: () => this.CONSUME(True) },
        { ALT: () => this.CONSUME(False) },
      ]),
    );
  });
}
```

### When to leave alternatives uncached

If an `ALT` or `GATE` callback captures **state** specific to one rule call, **do not cache the array**.
Chevrotain runs rule definitions during grammar recording.
A cached callback can retain a local variable or argument from that phase or from an earlier call.

For example, this gate needs the `allowNull` argument from each call:

```javascript
this.RULE("value", (allowNull) => {
  this.OR([
    { ALT: () => this.CONSUME(NumberLiteral) },
    { GATE: () => allowNull, ALT: () => this.CONSUME(Null) },
  ]);
});
```

### Benchmark results

Caching reusable `OR` arrays increased throughput by **41–79%** in the
[benchmark grammars](https://github.com/Chevrotain/chevrotain/tree/master/benchmarks/grammars/src) compared with no caching.

| Grammar      | Cached `OR` calls | Node.js 24.22.1 | Node.js 27.0.0-alpha.0.4.0 |
| ------------ | ----------------: | --------------: | -------------------------: |
| JSON         |            2 of 2 |          +71.8% |                     +78.5% |
| CSS          |          13 of 13 |          +43.3% |                     +48.7% |
| ECMAScript 5 |          15 of 17 |          +51.9% |                     +46.4% |
| MiniJava     |            9 of 9 |          +41.2% |                     +44.3% |

Median change in parses per second across six paired rounds on an Apple M1 Max, excluding lexing and CST construction.

## Minor Runtime Optimizations

These are only required if you are trying to squeeze every tiny bit of performance out of your parser.

1.  **Reduce the amount of Token position tracking** the lexer performs.
    See the [ILexerConfig.positionTracking](https://chevrotain.io/documentation/13_7_0/interfaces/ILexerConfig.html) property.

2.  **Avoid creating parsing rules which only parse a single Terminal.**

    There is a small fixed overhead for the invocation of each parsing rule.
    Normally there is no reason to pay it for a Rule which only consumes a single Terminal.
    For example:

    ```javascript
    this.myRedundantRule = this.RULE("myRedundantRule", function () {
      $.CONSUME(StringLiteral);
    });
    ```

    Instead, such a rule's contents should be (manually) inlined in its call sites.
