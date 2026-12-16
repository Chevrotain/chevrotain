import { createCssGrammar } from "./css/index.ts";
import { createJsonGrammar } from "./json/index.ts";

export const grammars = { json: createJsonGrammar, css: createCssGrammar };
