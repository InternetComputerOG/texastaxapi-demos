// Run with `npm test` from the repo root (node:test, no dependency).
// examples.json holds worked examples; texastaxapi.com's own page is tested on the same file.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { escrow } from "./calc.js";

const { examples } = JSON.parse(
  readFileSync(new URL("./examples.json", import.meta.url), "utf8"),
);

for (const ex of examples) {
  test(ex.name, () => {
    assert.deepEqual(escrow(ex.input, ex.input.units), ex.expected);
  });
}

const base = { recorded_value: 100000, tax_year: 2026, finished_value: 300000, closing_month: "2026-12", lender_monthly: null };

test("refuses an input that is not one", () => {
  assert.equal(escrow({ ...base, finished_value: "abc" }, []), null);
  assert.equal(escrow({ ...base, closing_month: "2026-13" }, []), null);
  assert.equal(escrow({ ...base, lender_monthly: "-1" }, []), null);
});
