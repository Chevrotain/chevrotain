import * as lexer from "./lexer.ts";
import * as parser from "./parser.ts";
import * as parserInit from "./parser_init.ts";
import * as visitor from "./visitor.ts";

export const scenarios = { lexer, parser, "parser-init": parserInit, visitor };
