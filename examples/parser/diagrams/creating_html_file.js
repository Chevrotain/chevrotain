/**
 * A template for generating syntax diagrams html file.
 * See: https://github.com/chevrotain/chevrotain/tree/master/diagrams for more details
 *
 * usage:
 * - From the repository root, run `pnpm pipeline build --full --filter chevrotain`.
 * - From this directory, run `node creating_html_file.js`.
 * - open the "generated_diagrams.html" that will be created in this folder using
 *   your favorite browser.
 */
import path, { dirname } from "path";
import fs from "fs";
import { fileURLToPath } from "url";
import { createSyntaxDiagramsCode } from "chevrotain";
import { JsonParser } from "./grammar.js";

const __dirname = dirname(fileURLToPath(import.meta.url));

// extract the serialized grammar.
const parserInstance = new JsonParser();
const serializedGrammar = parserInstance.getSerializedGastProductions();

// create the HTML Text
const htmlText = createSyntaxDiagramsCode(serializedGrammar);

// Write the HTML file to disk
const outPath = path.resolve(__dirname, "./");
fs.writeFileSync(outPath + "/generated_diagrams.html", htmlText);
