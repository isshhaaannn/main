import test from "node:test";
import assert from "node:assert/strict";
import { looseMatch } from "../lib/catalogue.js";

const text = "snake plant\nsansevieria trifasciata\nplants\nair purifying\nceramic planter";

test("a single typo still finds the product", () => {
  assert.equal(looseMatch(text, "sanseveria"), true);
  assert.equal(looseMatch(text, "cermic planter"), true);
});

test("everyday synonyms match", () => {
  assert.equal(looseMatch(text, "ceramic pot"), true);
});

test("unrelated words do not match", () => {
  assert.equal(looseMatch(text, "bamboo"), false);
  assert.equal(looseMatch(text, "rose"), false);
});
