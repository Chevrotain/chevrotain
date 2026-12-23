# LL(\*) lookahead: expressions or arrow parameters?

What distinguishes `(a, b)` from `(a, b) => a + b`?
For a list of identifiers, the parser needs to see the token after `)`.
The list can contain any number of identifiers, so no fixed `maxLookahead` covers every input for this decision.

The [example](./ll_star.js) uses the [Chevrotain Allstar plugin](https://github.com/langium/chevrotain-allstar) to choose between two rules before parsing either one.

```js
import { LLStarLookaheadStrategy } from "chevrotain-allstar";

class LLStarParser extends CstParser {
  constructor() {
    super(tokens, { lookaheadStrategy: new LLStarLookaheadStrategy() });
    // Define the rules here, then call this.performSelfAnalysis().
  }
}
```

The `start` rule uses an ordinary `OR`. The plugin looks ahead until it can distinguish the alternatives.

- `arrowFunction` accepts zero or more identifier parameters. It requires `=>` and a body.
- `parenthesizedExpression` requires at least one expression.

## Compare the two approaches

The [cover grammar](../cover_grammar/README.md) accepts the same small JavaScript subset. It interprets the list in a CST visitor after parsing.

| Input             | LL(\*) parser                     | Cover grammar visitor                |
| ----------------- | --------------------------------- | ------------------------------------ |
| `(a, b)`          | Selects `parenthesizedExpression` | Builds a sequence                    |
| `(a, b) => a + b` | Selects `arrowFunction`           | Interprets `a` and `b` as parameters |
| `(a + b) => a`    | Reports an unexpected `=>`        | Reports an invalid parameter at `+`  |
| `()`              | Expects `=>` after `)`            | Reports a missing expression at `)`  |

The `+` in `(a + b) => a` rules out an identifier list. After parsing `(a + b)`, Chevrotain reports `=>` as redundant input.
The cover grammar keeps the list until the visitor sees the arrow. The visitor can then point back to `+`.

## Run the example

The parser examples workspace includes `chevrotain-allstar`. From `examples/parser`, run the [tests](./ll_star_spec.js):

```sh
pnpm run test --grep "lookahead"
```

To inspect the selected rule, run:

```sh
node --input-type=module -e 'import { parse } from "./ll_star/ll_star.js"; console.log(parse("(a, b) => a + b").cst.children)'
```
