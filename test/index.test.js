import { test } from "node:test";
import assert from "node:assert/strict";
import { parseWatchLater, summarize, toCsv, splitCsvLine } from "../src/index.js";

const CSV = `Video ID,Playlist Video Creation Timestamp
dQw4w9WgXcQ,2021-03-04T10:00:00+00:00
9bZkp7q19f0,2024-11-01T08:30:00+00:00
dQw4w9WgXcQ,2022-01-01T00:00:00+00:00
not-an-id,2022-01-01T00:00:00+00:00
`;

test("parses the Takeout CSV, dedupes and drops bad ids", () => {
  const items = parseWatchLater(CSV);
  assert.equal(items.length, 2);
  assert.equal(items[0].videoId, "dQw4w9WgXcQ");
  assert.equal(items[0].addedAt, "2021-03-04T10:00:00.000Z");
  assert.equal(items[0].thumbnail, "https://i.ytimg.com/vi/dQw4w9WgXcQ/mqdefault.jpg");
});

test("skips metadata lines above the header and a BOM", () => {
  const text = "\uFEFFPlaylist ID,Title\nWL,Watch later\n\n" + CSV;
  assert.equal(parseWatchLater(text).length, 2);
});

test("handles reordered, translated columns", () => {
  const text = "Zeitstempel der Videoerstellung,Video-ID\n2023-05-05T00:00:00Z,9bZkp7q19f0\n";
  const [item] = parseWatchLater(text);
  assert.equal(item.videoId, "9bZkp7q19f0");
  assert.equal(item.addedAt, "2023-05-05T00:00:00.000Z");
});

test("handles ID-first headers in French, Spanish, Portuguese and Italian", () => {
  for (const h of ["ID de la vidéo", "ID del video", "ID do vídeo", "ID video"]) {
    const text = `Horodatage de création de la vidéo,${h}\n2023-05-05T00:00:00Z,9bZkp7q19f0\n`;
    const [item] = parseWatchLater(text);
    assert.equal(item?.videoId, "9bZkp7q19f0", h);
    assert.equal(item.addedAt, "2023-05-05T00:00:00.000Z", h);
  }
});

test("a playlist metadata header isn't mistaken for the video header", () => {
  const text = "Playlist ID,Channel ID,Title\nWL,UCxxxxxxxxxxxxxxxxxxxxxx,Watch later\n\nVideo ID,Playlist Video Creation Timestamp\ndQw4w9WgXcQ,2021-03-04T10:00:00Z\n";
  assert.deepEqual(parseWatchLater(text).map((i) => i.videoId), ["dQw4w9WgXcQ"]);
});

test("reads a plain list of links", () => {
  const text = "https://youtu.be/dQw4w9WgXcQ\nhttps://www.youtube.com/watch?v=9bZkp7q19f0&t=3\n";
  assert.deepEqual(parseWatchLater(text).map((i) => i.videoId), ["dQw4w9WgXcQ", "9bZkp7q19f0"]);
});

test("respects limit", () => {
  assert.equal(parseWatchLater(CSV, { limit: 1 }).length, 1);
});

test("quoted CSV cells", () => {
  assert.deepEqual(splitCsvLine('a,"b, c","d ""e"""'), ["a", "b, c", 'd "e"']);
});

test("summarize and toCsv", () => {
  const items = parseWatchLater(CSV);
  const s = summarize(items, Date.parse("2025-06-01"));
  assert.equal(s.total, 2);
  assert.equal(s.olderThanYear, 1);
  assert.deepEqual(s.byYear, { 2021: 1, 2024: 1 });
  assert.match(toCsv(items), /^videoId,addedAt,url,thumbnail\ndQw4w9WgXcQ,/);
});
