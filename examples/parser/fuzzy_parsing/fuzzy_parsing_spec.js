import { expect } from "chai";
import { parse } from "./fuzzy_parsing.js";

describe("Fuzzy parsing", () => {
  it("finds dependencies without rules for functions or return statements", () => {
    const result = parse(`
      import "./setup.js";
      const _ = require("lodash");
      function load() {
        return require("./plugin.js");
      }
    `);

    expect(result.dependencies).to.deep.equal([
      "./setup.js",
      "lodash",
      "./plugin.js",
    ]);
    expect(result.lexErrors).to.be.empty;
    expect(result.parseErrors).to.be.empty;
  });

  it("keeps looking after a partial match", () => {
    // Both calls start with require, but only the second has a literal name.
    const result = parse(`require(name); require("./known.js");`);

    expect(result.dependencies).to.deep.equal(["./known.js"]);
    expect(result.lexErrors).to.be.empty;
    expect(result.parseErrors).to.be.empty;
  });

  it("finds a dependency after a call with a missing closing parenthesis", () => {
    const result = parse(`
      require("broken";
      import("./plugin.js");
    `);

    expect(result.dependencies).to.deep.equal(["./plugin.js"]);
    expect(result.lexErrors).to.be.empty;
    expect(result.parseErrors).to.be.empty;
  });
});
