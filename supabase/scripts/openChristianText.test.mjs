import assert from "node:assert/strict";
import test from "node:test";
import {
  buildSectionRows,
  isConfident,
  matchScore,
  splitIntoChapters,
  stripBoilerplate,
} from "./openChristianText.mjs";

test("Gutenberg licence wrapper is removed", () => {
  const text = `Header

*** START OF THE PROJECT GUTENBERG EBOOK SAMPLE ***

Chapter body text.

*** END OF THE PROJECT GUTENBERG EBOOK SAMPLE ***

Footer`;
  const clean = stripBoilerplate(text);
  assert.match(clean, /Chapter body text/);
  assert.doesNotMatch(clean, /START OF|END OF|Footer/);
});

test("chapter headings split a text and skip the table of contents", () => {
  const text = `*** START OF THE PROJECT GUTENBERG EBOOK SAMPLE ***

CHAPTER I
CHAPTER II
CHAPTER III
CHAPTER IV

CHAPTER I

Of the beginning

First chapter body text that is long enough to keep. ${"More first chapter words. ".repeat(15)}

CHAPTER II

Of the middle

Second chapter body text that is long enough to keep. ${"More second chapter words. ".repeat(15)}

CHAPTER III

Of the end

Third chapter body text that is long enough to keep. ${"More third chapter words. ".repeat(15)}

*** END OF THE PROJECT GUTENBERG EBOOK SAMPLE ***`;

  const chapters = splitIntoChapters(text, "Sample");
  assert.equal(chapters.length, 3);
  assert.match(chapters[0].title, /Of the beginning/);
  assert.match(chapters[0].html, /First chapter body/);
  assert.doesNotMatch(chapters[0].html, /Second chapter body/);
  assert.match(chapters[2].html, /Third chapter body/);
});

test("continuous prose is split into readable parts", () => {
  const paragraph = "This is a long paragraph of continuous prose. ".repeat(80);
  const text = Array.from({ length: 6 }, () => paragraph).join("\n\n");
  const chapters = splitIntoChapters(text, "Sermon");
  assert.ok(chapters.length > 1);
  assert.match(chapters[0].title, /Part 1/);
});

test("matches only confident title and author pairs", () => {
  const wanted = { title: "The Imitation of Christ", author: "Thomas a Kempis" };
  assert.ok(isConfident({ title: "The Imitation of Christ", author: "à Kempis Thomas" }, wanted));
  assert.equal(isConfident({ title: "The Psalms of David", author: "Isaac Watts" }, wanted), false);
  assert.ok(matchScore({ title: "The Imitation of Christ", author: "" }, wanted).titleHit === 1);
});

test("section rows get ordered slugs", () => {
  const rows = buildSectionRows("imitation", [
    { title: "One", html: "<p>First chapter text.</p>" },
    { title: "Two", html: "<p>Second chapter text.</p>" },
  ]);
  assert.deepEqual(
    rows.map((row) => row.section_slug),
    ["imitation.1", "imitation.2"],
  );
  assert.equal(rows[1].section_index, 2);
  assert.equal(rows[0].title, "One");
});
