# Cover grammar: expressions or arrow parameters?

Both `(a, b)` and `(a, b) => a + b` start with the same list.
The list can contain any number of items. The `=>` after the closing parenthesis tells us how to interpret them.

The [example](./cover_grammar.js) uses a **cover grammar**: one rule accepts syntax for both forms and defers context-specific restrictions.

The [LL(\*) example](../ll_star/README.md) uses the same inputs but chooses a rule before parsing the list.

| Input             | Interpretation                     |
| ----------------- | ---------------------------------- |
| `(a, b)`          | Sequence of two expressions        |
| `(a, b) => a + b` | Arrow function with two parameters |
| `(a + b)`         | Addition                           |
| `(a + b) => a`    | Invalid parameter at `+`           |
| `()`              | Missing expression at `)`          |
| `() => 42`        | Arrow function with no parameters  |

## How it works

1. `CoverParser` parses the list once with `MANY_SEP`. An `OPTION` captures the arrow and its body in the concrete syntax tree (CST).
2. `AstVisitor` reads the CST and builds an abstract syntax tree (AST). With `=>`, each item must be an identifier. Without `=>`, the list must contain at least one expression.

For example, the parser accepts `()` and `(a + b) => a`. The visitor rejects both and reports the offending token in `validationErrors`.
A missing arrow body produces a parser error instead. After a lexer or parser error, `parse` skips the visitor.

This example covers a small subset of JavaScript. Each input starts with a parenthesized list.
Expressions contain identifiers, integers, and addition. The example omits destructuring, nested parentheses, default parameters, and duplicate-name checks.

## Run the example

From `examples/parser`, run the [tests](./cover_grammar_spec.js):

```sh
pnpm run test --grep "Cover grammar"
```

To inspect a result, run:

```sh
node --input-type=module -e 'import { parse } from "./cover_grammar/cover_grammar.js"; console.log(parse("(a + b) => a"))'
```

## Prior art

The visitor defers interpretation until after parsing. The following parsers make a similar decision during parsing.

- [ECMAScript](https://tc39.es/ecma262/#prod-CoverParenthesizedExpressionAndArrowParameterList) defines `CoverParenthesizedExpressionAndArrowParameterList`, the shared syntax for both forms.
- [Acorn](https://github.com/acornjs/acorn/blob/master/acorn/src/expression.js) distinguishes the forms in `parseParenAndDistinguishExpression` and uses `toAssignableList` to convert parameters.
- [Babel](https://github.com/babel/babel/blob/main/packages/babel-parser/src/parser/expression.ts) collects items in `parseParenAndDistinguishExpression` before it interprets them as expressions or parameters.
- [Esprima](https://github.com/jquery/esprima/blob/master/src/parser.ts) parses the group in `parseGroupExpression` and converts expression nodes to patterns with `reinterpretExpressionAsPattern`.
