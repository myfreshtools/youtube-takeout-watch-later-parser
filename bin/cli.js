#!/usr/bin/env node
import { readFileSync } from "node:fs";
import { parseWatchLater, summarize, toCsv, toMarkdown } from "../src/index.js";

const HELP = `Usage: watch-later-parse <Watch later-videos.csv> [--format json|csv|md|summary]

Reads the Watch Later CSV from a Google Takeout export (YouTube > playlists)
and prints every video with its date added, link and thumbnail.

Want titles, deleted-video detection and playlists without code?
https://www.myfreshtools.com/youtube/export-watch-later?utm_source=github&utm_medium=cli&utm_campaign=watch-later-parser`;

const args = process.argv.slice(2);
if (!args.length || args.includes("-h") || args.includes("--help")) {
  console.log(HELP);
  process.exit(args.length ? 0 : 1);
}
const fi = args.indexOf("--format");
const format = fi >= 0 ? args[fi + 1] : "json";
const file = args.find((a, i) => !a.startsWith("--") && i !== fi + 1);

let text;
try {
  text = readFileSync(file, "utf8");
} catch (e) {
  console.error(`Can't read ${file}: ${e.message}`);
  process.exit(1);
}
const items = parseWatchLater(text);
if (!items.length) {
  console.error("No Watch Later videos found. Use playlists/Watch later-videos.csv from your Takeout export.");
  process.exit(1);
}
const out = {
  json: () => JSON.stringify(items, null, 2) + "\n",
  csv: () => toCsv(items),
  md: () => toMarkdown(items),
  summary: () => JSON.stringify(summarize(items), null, 2) + "\n",
}[format];
if (!out) {
  console.error(`Unknown format "${format}". Use json, csv, md or summary.`);
  process.exit(1);
}
process.stdout.write(out());
