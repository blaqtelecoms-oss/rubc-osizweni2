import assert from "node:assert/strict";
import test from "node:test";
import {
  parsePlainTextSections,
  parseThmlSections,
  thmlSections,
} from "./ccelStaticSections.mjs";

test("ThML section IDs map to catalogue slugs without including child sections", () => {
  const sections = [
    { slug: "imitation.ONE", title: "Part One" },
    { slug: "imitation.ONE.1", title: "Chapter One" },
  ];
  const xml = `
    <div1 id="ONE">
      <head>Part One</head>
      <p>Parent section text.</p>
      <div2 id="1">
        <head>Chapter One</head>
        <p>Child section text.</p>
        <script>alert('not content')</script>
      </div2>
    </div1>`;

  const parsed = parseThmlSections(xml, "imitation", sections);

  assert.match(parsed.get("imitation.ONE"), /Parent section text/);
  assert.doesNotMatch(parsed.get("imitation.ONE"), /Child section text/);
  assert.match(parsed.get("imitation.ONE.1"), /Child section text/);
  assert.doesNotMatch(parsed.get("imitation.ONE.1"), /<script/i);
});

test("plain-text chapter titles map to catalogue sections", () => {
  const sections = [
    { slug: "sample.i", title: "Chapter One" },
    { slug: "sample.ii", title: "Chapter Two" },
  ];
  const text = `Chapter One

First chapter text.

Chapter Two

Second chapter text.`;

  const parsed = parsePlainTextSections(text, sections);

  assert.match(parsed.get("sample.i"), /First chapter text/);
  assert.doesNotMatch(parsed.get("sample.i"), /Second chapter text/);
  assert.match(parsed.get("sample.ii"), /Second chapter text/);
});

test("ThML divisions become sections and front matter is skipped", () => {
  const body = `<p>${"Word ".repeat(60)}</p>`;
  const xml = `
    <div1 id="i" title="TITLE">${body}</div1>
    <div1 id="ii" title="PREFACE">${body}</div1>
    <div1 id="v" title="A">${body}</div1>
    <div1 id="vi" title="B.">${body}</div1>`;

  const rows = thmlSections(xml, "dictionarybible");

  assert.deepEqual(
    rows.map((row) => [row.section_slug, row.title, row.section_index]),
    [
      ["dictionarybible.v", "A", 1],
      ["dictionarybible.vi", "B.", 2],
    ],
  );
  assert.match(rows[0].html_content, /<h3>A<\/h3>/);
});
