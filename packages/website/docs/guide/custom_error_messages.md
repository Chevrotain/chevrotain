# Customizing Parser Errors

Suppose a statement consists of a name followed by a semicolon.
When the parser sees `hello world`, it expects a semicolon after `hello`.
How can we tell the user what's missing without exposing the token name
`SemiColon`?

## Give a token a readable label

Set `label` on the token type to describe it wherever the default parser
error messages refer to it. This example also uses `ERR_MSG` for a different
error, a missing name at the start of the statement.

```javascript
import { createToken, CstParser, Lexer } from "chevrotain";

const Space = createToken({
  name: "Space",
  pattern: /\s+/,
  group: Lexer.SKIPPED,
});
const Name = createToken({ name: "Name", pattern: /[a-z]+/ });
const SemiColon = createToken({
  name: "SemiColon",
  pattern: /;/,
  label: "a semicolon",
});

const tokens = [Space, Name, SemiColon];
const lexer = new Lexer(tokens);

class StatementParser extends CstParser {
  constructor() {
    super(tokens);
    this.RULE("statement", () => {
      this.CONSUME(Name, { ERR_MSG: "Start the statement with a name." });
      this.CONSUME(SemiColon);
    });
    this.performSelfAnalysis();
  }
}

const parser = new StatementParser();

function parse(text) {
  const result = lexer.tokenize(text);
  if (result.errors.length > 0) return result.errors;
  parser.input = result.tokens;
  parser.statement();
  return parser.errors;
}

console.log(parse("hello world")[0].message);
// Expecting --> a semicolon <-- but found --> 'world' <--

console.log(parse(";")[0].message);
// Start the statement with a name.
```

The lowercase `label` belongs to the token type. The uppercase `LABEL` option
on a `CONSUME` call names a child in the [concrete syntax tree](./concrete_syntax_tree.md).
It does not change the error message.

## Customize one grammar location

For the input `;`, the parser fails at the first `CONSUME`.
Its `ERR_MSG` replaces the entire mismatch message for that call.
Other rules that consume `Name` keep their usual messages.

For `OR`, `AT_LEAST_ONE` and `AT_LEAST_ONE_SEP`, the default error provider
uses `ERR_MSG` to describe what was expected and still reports the actual input.
For example, if your lexer also defines a `NumberLiteral` token, replace the
first `CONSUME` in `statement` with this choice to accept a name or a number:

```javascript
this.OR({
  DEF: [
    { ALT: () => this.CONSUME(Name) },
    { ALT: () => this.CONSUME(NumberLiteral) },
  ],
  ERR_MSG: "a name or a number",
});
```

To change how a whole class of errors is formatted, supply an
[error message provider](../features/custom_errors.md) when creating the parser.
