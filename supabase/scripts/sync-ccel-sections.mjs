/**
 * Import clean chapters for the Christian classics into Supabase.
 *
 * The reader serves every chapter from `ccel_book_sections`, so it never has to
 * call CCEL (which answers automated requests for uncached chapters with HTTP
 * 403). This script resolves each catalogue work to a public-domain text from an
 * open Christian source — Project Gutenberg first, Internet Archive second — and
 * stores its chapters in that table.
 *
 * Only `source = 'ccel'` catalogue rows are touched; church uploads are never
 * read or written. A work that has already been imported is skipped unless
 * --force is given, so the script is safe to re-run.
 *
 * Usage (from the repository root, with the app's Supabase credentials):
 *
 *   SUPABASE_URL=... SUPABASE_SERVICE_ROLE_KEY=... \
 *     node supabase/scripts/sync-ccel-sections.mjs
 *
 * Options:
 *   --book=<author_slug>/<work_slug>  only this work (repeatable)
 *   --all                             every available catalogue work
 *   --limit=<n>                       stop after n works
 *   --force                           re-import works already stored
 *   --delay-ms=<n>                    pause between works (default: 800)
 *   --dry-run                         resolve sources without writing anything
 */

/* global process, console, fetch, setTimeout */

import { sanitizeCcelHtml } from "../../src/lib/ccelHtml.js";
import { buildSectionRows, loadOpenText, splitIntoChapters } from "./openChristianText.mjs";

const DEFAULT_DELAY_MS = 800;
const INSERT_BATCH = 10;

const POPULAR_BOOKS = [
  "kempis/imitation",
  "augustine/confessions",
  "bunyan/pilgrim",
  "lawrence/practice",
  "spurgeon/morneve",
  "spurgeon/grace",
  "murray/prayer",
  "murray/surrender",
  "calvin/institutes",
  "calvin/calcom01",
  "calvin/calcom34",
  "calvin/calcom38",
  "henry/mhc1",
];

const SUPABASE_URL = (process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || "").replace(/\/+$/, "");
const SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || "";

if (!SUPABASE_URL || !SERVICE_KEY) {
  console.error("Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY first.");
  process.exit(1);
}

const REST = `${SUPABASE_URL}/rest/v1`;
const headers = {
  apikey: SERVICE_KEY,
  authorization: `Bearer ${SERVICE_KEY}`,
  "content-type": "application/json",
};

const args = process.argv.slice(2);
const books = args.filter((arg) => arg.startsWith("--book=")).map((arg) => arg.slice(7));
const allBooks = args.includes("--all");
const force = args.includes("--force");
const dryRun = args.includes("--dry-run");
const limitArg = args.find((arg) => arg.startsWith("--limit="));
const limit = limitArg ? Number(limitArg.slice(8)) : Infinity;
const delayArg = args.find((arg) => arg.startsWith("--delay-ms="));
const delayMs = delayArg ? Number(delayArg.slice(11)) : DEFAULT_DELAY_MS;

if (
  (limitArg && (!Number.isInteger(limit) || limit < 1)) ||
  !Number.isInteger(delayMs) ||
  delayMs < 0
) {
  console.error("Use a positive integer for --limit and a non-negative integer for --delay-ms.");
  process.exit(1);
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function textLength(html) {
  return String(html || "").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim().length;
}

function chunks(items, size) {
  const out = [];
  for (let index = 0; index < items.length; index += size) out.push(items.slice(index, index + size));
  return out;
}

async function loadBooks() {
  const select = "id,title,author,author_slug,work_slug,sections,content_imported_at";
  if (books.length) {
    const filters = books
      .map((pair) => {
        const [author, work] = pair.split("/");
        return `and(author_slug.eq.${author},work_slug.eq.${work})`;
      })
      .join(",");
    const query = `${REST}/ccel_library_books?select=${select}&source=eq.ccel&or=(${filters})`;
    const response = await fetch(query, { headers });
    if (!response.ok) throw new Error(`Could not read the catalogue (HTTP ${response.status}).`);
    return response.json();
  }

  if (allBooks) {
    const query = `${REST}/ccel_library_books?select=${select}&source=eq.ccel&is_available=eq.true&order=title`;
    const response = await fetch(query, { headers });
    if (!response.ok) throw new Error(`Could not read the catalogue (HTTP ${response.status}).`);
    return response.json();
  }

  const popularFilters = POPULAR_BOOKS.map((pair) => {
    const [author, work] = pair.split("/");
    return `and(author_slug.eq.${author},work_slug.eq.${work})`;
  });
  const query =
    `${REST}/ccel_library_books?select=${select}&source=eq.ccel&is_available=eq.true` +
    `&or=(${["is_featured.eq.true", ...popularFilters].join(",")})&order=title`;
  const response = await fetch(query, { headers });
  if (!response.ok) throw new Error(`Could not read the catalogue (HTTP ${response.status}).`);
  return response.json();
}

async function deleteStoredSections(bookId) {
  const response = await fetch(`${REST}/ccel_book_sections?book_id=eq.${bookId}`, {
    method: "DELETE",
    headers,
  });
  if (!response.ok) throw new Error(`Could not clear old sections (HTTP ${response.status}).`);
}

async function storeSections(bookId, rows) {
  for (const batch of chunks(rows, INSERT_BATCH)) {
    const response = await fetch(`${REST}/ccel_book_sections?on_conflict=book_id,section_slug`, {
      method: "POST",
      headers: { ...headers, prefer: "resolution=merge-duplicates,return=minimal" },
      body: JSON.stringify(
        batch.map((row) => ({
          book_id: bookId,
          section_slug: row.section_slug,
          section_index: row.section_index,
          title: row.title,
          html_content: row.html_content,
          updated_at: new Date().toISOString(),
        })),
      ),
    });
    if (!response.ok) {
      throw new Error(`Could not store sections (HTTP ${response.status}): ${await response.text()}`);
    }
  }
}

async function markImported(book, source, rows) {
  const response = await fetch(`${REST}/ccel_library_books?id=eq.${book.id}`, {
    method: "PATCH",
    headers: { ...headers, prefer: "return=minimal" },
    body: JSON.stringify({
      sections: rows.map((row) => ({
        slug: row.section_slug,
        title: row.title,
        order: row.section_index,
      })),
      content_source: source,
      content_imported_at: new Date().toISOString(),
    }),
  });
  if (!response.ok) throw new Error(`Could not update the catalogue row (HTTP ${response.status}).`);
}

/** Turn every downloaded part of a work into sanitized, ordered chapter rows. */
function chaptersFor(book, openText) {
  const chapters = [];
  openText.parts.forEach((part, partIndex) => {
    const fallback = openText.parts.length > 1 ? `Volume ${partIndex + 1}` : book.title;
    for (const chapter of splitIntoChapters(part, fallback)) {
      const html = sanitizeCcelHtml(chapter.html);
      if (textLength(html) < 100) continue;
      const title =
        openText.parts.length > 1 ? `Volume ${partIndex + 1}: ${chapter.title}` : chapter.title;
      chapters.push({ title, html });
    }
  });
  return buildSectionRows(book.work_slug, chapters);
}

async function importBook(book) {
  const openText = await loadOpenText(book);
  if (!openText) {
    console.warn(`- ${book.author_slug}/${book.work_slug}: no open public-domain edition found`);
    return { imported: 0, skipped: true };
  }

  const rows = chaptersFor(book, openText);
  if (!rows.length) {
    console.warn(`- ${book.author_slug}/${book.work_slug}: source text had no readable chapters`);
    return { imported: 0, skipped: true };
  }

  console.log(
    `- ${book.author_slug}/${book.work_slug}: ${rows.length} chapter(s) from ${openText.source}`,
  );
  if (dryRun) return { imported: rows.length, skipped: false, dryRun: true };

  await deleteStoredSections(book.id);
  await storeSections(book.id, rows);
  await markImported(book, openText.source, rows);
  return { imported: rows.length, skipped: false };
}

const catalogue = (await loadBooks()).slice(0, limit);
if (!catalogue.length) {
  console.log("No catalogue works matched.");
  process.exit(0);
}

let totalImported = 0;
let totalBooks = 0;
let totalSkipped = 0;

for (const book of catalogue) {
  if (book.content_imported_at && !force) {
    totalSkipped += 1;
    console.log(`- ${book.author_slug}/${book.work_slug}: already imported, skipping`);
    continue;
  }
  try {
    const result = await importBook(book);
    totalImported += result.imported;
    if (!result.skipped) totalBooks += 1;
    else totalSkipped += 1;
  } catch (error) {
    totalSkipped += 1;
    console.warn(`- ${book.author_slug}/${book.work_slug}: ${error.message}`);
  }
  await sleep(delayMs);
}

console.log(
  `\nDone: ${totalImported} chapter(s) across ${totalBooks} work(s) imported, ` +
    `${totalSkipped} work(s) skipped.`,
);
