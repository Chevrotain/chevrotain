# Fuzzy parsing: Find JavaScript dependencies

How can an editor find the modules that a file references without parsing every JavaScript statement?
The [example](./fuzzy_parsing.js) uses **fuzzy parsing**. The grammar recognizes a few dependency patterns and skips unrelated tokens.

```js
import "./styles.css";
const express = require("express");

// require("ignored")
const message = 'import "ignored"';
require(name);

async function loadPlugin() {
  return await import("./plugin.js");
}
```

`parse(text).dependencies` lists the module names in source order:

```js
["./styles.css", "express", "./plugin.js"];
```

## How the Chevrotain example works

The lexer skips comments and treats each quoted string as one token.
The parser uses this algorithm to find dependencies:

1. Use `GATE` and `LA` to look ahead without consuming tokens.
   A side-effect import such as `import "pkg"` takes two tokens.
   Both `require("pkg")` and `import("pkg")` take four tokens.
2. If a rule matches, consume the matched tokens and record the module name.
3. If no rule matches, **skip** one token with `CONSUME(AnyToken)`.
4. Repeat until you reach the end of the input.

For example, the third token in `require(name)` is an identifier. The gate requires a quoted string, so the parser skips `require`.

The example skips default and named imports. It omits regular expression literals and template literals.
It assumes that `require` refers to the module loader.

## Run the tests

From `examples/parser`, run the [tests](./fuzzy_parsing_spec.js):

```sh
pnpm run test --grep "Fuzzy parsing"
```

## Fuzzy parsing in practice: How TypeScript finds dependencies

An editor can call [TypeScript’s `preProcessFile`](https://github.com/microsoft/TypeScript/blob/v5.9.3/src/services/preProcess.ts#L16) to get module names and their positions from `importedFiles`.
The editor can then resolve those names to files.

Excerpt from [TypeScript’s scan loop](https://github.com/microsoft/TypeScript/blob/v5.9.3/src/services/preProcess.ts#L400-L413):

<!-- prettier-ignore -->
```ts
if (
    tryConsumeDeclare() ||
    tryConsumeImport() ||
    tryConsumeExport() ||
    (detectJavaScriptImports && (
        tryConsumeRequireCall(/*skipCurrentToken*/ false, /*allowTemplateLiterals*/ true) ||
        tryConsumeDefine()
    ))
) {
    continue;
}
else {
    nextToken(); // --> skip
}
```

See [`tryConsumeDeclare`](https://github.com/microsoft/TypeScript/blob/v5.9.3/src/services/preProcess.ts#L77-L92) for a short example of a scan rule.
