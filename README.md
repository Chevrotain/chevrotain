[![Discussions](https://img.shields.io/github/discussions/chevrotain/chevrotain?style=flat-square)](https://github.com/Chevrotain/chevrotain/discussions)
[![npm](https://img.shields.io/npm/v/chevrotain.svg)](https://www.npmjs.com/package/chevrotain)
![npm](https://img.shields.io/npm/dm/chevrotain)
[![Continuous Integration](https://github.com/Chevrotain/chevrotain/actions/workflows/ci.yml/badge.svg)](https://github.com/Chevrotain/chevrotain/actions/workflows/ci.yml)
[![styled with prettier](https://img.shields.io/badge/styled_with-prettier-ff69b4.svg)](https://github.com/prettier/prettier)
[![Commitizen friendly](https://img.shields.io/badge/commitizen-friendly-brightgreen.svg)](http://commitizen.github.io/cz-cli/)

# Chevrotain

## TLDR

- [**Online Playground**](https://chevrotain.io/playground/)
- [**Getting Started Tutorial**](https://chevrotain.io/docs/tutorial/step0_introduction.html)
- [**YouTube Video**: Introduction to Lexers, Parsers and Interpreters with Chevrotain](https://www.youtube.com/watch?v=l-jMsoAY64k)
- [**Performance benchmark**](https://chevrotain.io/performance/)

## Introduction

Chevrotain is a [**blazing fast**](https://chevrotain.io/performance/)
and [**feature rich**](http://chevrotain.io/docs/features/blazing_fast.html)
**Parser Building Toolkit** for **JavaScript** with built-in support for **LL(K)**.
Grammars and [3rd party plugin for **LL(\*)**](https://github.com/langium/chevrotain-allstar) grammars.
It can be used to build parsers/compilers/interpreters for various use cases ranging from simple configuration files,
to full-fledged programming languages.

Grammars are written as [**pure JavaScript sources**](https://chevrotain.io/docs/FAQ.html#VS_GENERATORS) without a code generation phase,

A more in depth review of Chevrotain can be found in this great article on: [Parsing in JavaScript: Tools and Libraries](https://tomassetti.me/parsing-in-javascript/#chevrotain).

## Installation

- **npm**: `npm install chevrotain`
- **Browser** **ESM** bundled versions:
  These can be downloaded directly via [UNPKG](https://unpkg.com/) or other NPM cdn services, e.g.:
  - Latest:
    - `https://unpkg.com/chevrotain/lib/chevrotain.mjs`
    - `https://unpkg.com/chevrotain/lib/chevrotain.min.mjs`
  - Explicit version number:
    - `https://unpkg.com/chevrotain@13.3.0/lib/chevrotain.mjs`
    - `https://unpkg.com/chevrotain@13.3.0/lib/chevrotain.min.mjs`

## Documentation & Resources

- **[Sample Grammars](https://github.com/chevrotain/chevrotain/blob/master/examples/grammars)**.

- **[FAQ](https://chevrotain.io/docs/FAQ.html).**

- **[Other Examples](https://github.com/chevrotain/chevrotain/blob/master/examples)**.

- **[HTML API docs](https://chevrotain.io/documentation).**

- [ALL(\*) Lookahead in Langium](https://www.typefox.io/blog/allstar-lookahead)

## Compatibility

Chevrotain supports modern JavaScript runtimes: the Node.js versions declared
in the published package's `package.json` `engines` field, and current evergreen
browsers.

Chevrotain may rely on modern standard library APIs. Check the relevant
`tsconfig*.json` files and package `engines` fields for exact runtime
requirements.

Legacy runtimes are not supported. If you need to support older browsers,
transpilation and polyfills may be required.

## Contributions

Contributions are **greatly** appreciated.
See [CONTRIBUTING.md](./CONTRIBUTING.md) for details.

## Where used

| Project                                                                         | Description                                                 | Language sample / reference                                                                                                               | Parser source                                                                                                                              | Lexer source                                                                                                                               |
| ------------------------------------------------------------------------------- | ----------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------ |
| [NocoDB](https://github.com/nocodb/nocodb)                                      | No-code platform for databases                              | [Filter syntax and examples](https://nocodb.com/docs/apis/filtering#logical-operators)                                                    | [Parser](https://github.com/nocodb/nocodb/blob/develop/packages/nocodb-sdk/src/lib/parser/queryFilter/query-filter-parser.ts)              | [Lexer](https://github.com/nocodb/nocodb/blob/develop/packages/nocodb-sdk/src/lib/parser/queryFilter/query-filter-lexer.ts)                |
| [SillyTavern](https://github.com/SillyTavern/SillyTavern)                       | Interface for chatting with language models                 | [Macros Docs](https://docs.sillytavern.app/usage/core-concepts/macros/#basic-syntax)                                                      | [Parser](https://github.com/SillyTavern/SillyTavern/blob/release/public/scripts/macros/engine/MacroParser.js)                              | [Lexer](https://github.com/SillyTavern/SillyTavern/blob/release/public/scripts/macros/engine/MacroLexer.js)                                |
| [JHipster Domain Language](https://www.jhipster.tech/jdl/intro/)                | Language for defining JHipster applications and data models | [JDL Getting Started](https://www.jhipster.tech/jdl/getting-started/)                                                                     | [Parser](https://github.com/jhipster/generator-jhipster/blob/main/lib/jdl/core/parsing/parser/parser.ts)                                   | [Lexer](https://github.com/jhipster/generator-jhipster/blob/main/lib/jdl/core/parsing/lexer/lexer.ts)                                      |
| [Penguin Harness](https://github.com/Prism-Shadow/penguin-harness)              | Framework for coding agents                                 | [Plugin feature expression](https://github.com/Prism-Shadow/penguin-harness/blob/main/packages/core/test/plugin-features.test.ts#L57-L60) | [Lexer + parser](https://github.com/Prism-Shadow/penguin-harness/blob/main/packages/core/src/plugin/feature-expr.ts)                       | [Lexer + parser](https://github.com/Prism-Shadow/penguin-harness/blob/main/packages/core/src/plugin/feature-expr.ts)                       |
| [HyperFormula](https://github.com/handsontable/hyperformula)                    | Spreadsheet calculation engine                              | [Formulas specs](https://handsontable.com/docs/hyperformula/guide/cell-references.html)                                                   | [Parser](https://github.com/handsontable/hyperformula/blob/master/hyperformula/src/parser/FormulaParser.ts)                                | [Token definitions](https://github.com/handsontable/hyperformula/blob/master/hyperformula/src/parser/LexerConfig.ts)                       |
| [Azimutt](https://github.com/azimuttapp/azimutt)                                | Database schema explorer                                    | [AML Docs](https://azimutt.app/docs/aml)                                                                                                  | [Lexer + parser](https://github.com/azimuttapp/azimutt/blob/main/libs/aml/src/amlParser.ts)                                                | [Lexer + parser](https://github.com/azimuttapp/azimutt/blob/main/libs/aml/src/amlParser.ts)                                                |
| [React Query Builder](https://github.com/react-querybuilder/react-querybuilder) | React components for building visual query filters          | [Cypher WHERE](https://neo4j.com/docs/cypher-manual/current/clauses/where/)                                                               | [Lexer + parser](https://github.com/react-querybuilder/react-querybuilder/blob/v8.29.0/packages/core/src/utils/parseCypher/parseCypher.ts) | [Lexer + parser](https://github.com/react-querybuilder/react-querybuilder/blob/v8.29.0/packages/core/src/utils/parseCypher/parseCypher.ts) |
| [Langium](https://github.com/eclipse-langium/langium)                           | Toolkit for building languages and their editor tooling     | [Grammar Language](https://langium.org/docs/reference/grammar-language/)                                                                  | [Parser](https://github.com/eclipse-langium/langium/blob/main/packages/langium/src/parser/langium-parser.ts)                               | [Lexer](https://github.com/eclipse-langium/langium/blob/main/packages/langium/src/parser/lexer.ts)                                         |
| [Argdown](https://github.com/argdown/argdown)                                   | Markup language for mapping arguments                       | [The Syntax](https://argdown.org/syntax/)                                                                                                 | [Parser](https://github.com/argdown/argdown/blob/main/packages/argdown-core/src/parser.ts)                                                 | [Lexer](https://github.com/argdown/argdown/blob/main/packages/argdown-core/src/lexer.ts)                                                   |
| [QuestDB SQL Parser](https://github.com/questdb/sql-parser)                     | SQL parser, formatter, and autocomplete for QuestDB         | [Time-series query](https://github.com/questdb/sql-parser/blob/master/README.md#questdb-specific-syntax)                                  | [Parser](https://github.com/questdb/sql-parser/blob/master/src/parser/parser.ts)                                                           | [Lexer](https://github.com/questdb/sql-parser/blob/master/src/parser/lexer.ts)                                                             |
