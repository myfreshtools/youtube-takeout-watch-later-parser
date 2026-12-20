// Parse YouTube's "Watch later-videos.csv" from a Google Takeout export.
// Zero dependencies; runs in Node 18+ and in the browser.

const ID = /^[A-Za-z0-9_-]{11}$/;
// "Video ID", "Video-ID", "VideoID", and ID-first languages:
// "ID de la vidéo", "ID del video", "ID do vídeo", "ID video".
const VIDEO_ID = /v[ií]d[eé]o[\s_-]*id|\bid\b[\p{L}\s]{0,10}v[ií]d[eé]o/iu;
const DATE_HEADER = /creation|time|date|added|zeit|fecha|horodatage|data/i;

export const WATCH_LATER_FILE = /watch.?later|regarder plus tard|später ansehen|ver más tarde|guarda più tardi|assistir mais tarde/i;

export function splitCsvLine(line) {
  const out = [];
  let cur = "";
  let quoted = false;
  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    if (ch === '"') {
      if (quoted && line[i + 1] === '"') {
        cur += '"';
        i += 1;
      } else quoted = !quoted;
    } else if (ch === "," && !quoted) {
      out.push(cur);
      cur = "";
    } else cur += ch;
  }
  out.push(cur);
  return out.map((c) => c.trim());
}

function toIso(text) {
  const t = Date.parse(String(text || "").trim());
  return Number.isNaN(t) ? "" : new Date(t).toISOString();
}

// Older exports put a few metadata lines above the "Video ID" header.
function fromVideoHeader(text) {
  const all = String(text || "").replace(/^\uFEFF/, "").split(/\r?\n/);
  const at = all.findIndex((l) => VIDEO_ID.test(l));
  return at > 0 ? all.slice(at) : all;
}

/**
 * Parse Watch Later CSV text (any column order, any Takeout language),
 * or a plain list of YouTube links / IDs, one per line.
 * @returns {{videoId: string, addedAt: string, url: string, thumbnail: string}[]}
 */
export function parseWatchLater(text, { limit = Infinity } = {}) {
  const lines = fromVideoHeader(text).filter((l) => l.trim());
  if (!lines.length) return [];
  const seen = new Set();
  const items = [];
  const push = (videoId, addedAt) => {
    if (!ID.test(videoId) || seen.has(videoId) || items.length >= limit) return;
    seen.add(videoId);
    items.push({
      videoId,
      addedAt,
      url: `https://www.youtube.com/watch?v=${videoId}`,
      thumbnail: `https://i.ytimg.com/vi/${videoId}/mqdefault.jpg`,
    });
  };
  const header = splitCsvLine(lines[0]);
  const idCol = header.findIndex((h) => VIDEO_ID.test(h));
  if (idCol >= 0) {
    const dateCol = header.findIndex((h, i) => i !== idCol && DATE_HEADER.test(h));
    for (const line of lines.slice(1)) {
      const cols = splitCsvLine(line);
      push(cols[idCol] || "", dateCol >= 0 ? toIso(cols[dateCol]) : "");
    }
  } else {
    for (const line of lines) {
      const m = line.match(/(?:v=|youtu\.be\/|shorts\/|embed\/)([A-Za-z0-9_-]{11})/) || line.trim().match(/^([A-Za-z0-9_-]{11})\b/);
      if (m) push(m[1], toIso((line.match(/\d{4}-\d{2}-\d{2}(?:[T ][\d:.]+Z?)?/) || [])[0]));
    }
  }
  return items;
}

/** Counts and date range for a parsed list. */
export function summarize(items, now = Date.now()) {
  const dates = items.map((i) => Date.parse(i.addedAt)).filter((t) => !Number.isNaN(t)).sort((a, b) => a - b);
  const year = 365 * 86400000;
  const byYear = {};
  for (const t of dates) {
    const y = new Date(t).getUTCFullYear();
    byYear[y] = (byYear[y] || 0) + 1;
  }
  return {
    total: items.length,
    olderThanYear: dates.filter((t) => now - t > year).length,
    oldestAddedAt: dates.length ? new Date(dates[0]).toISOString() : "",
    newestAddedAt: dates.length ? new Date(dates[dates.length - 1]).toISOString() : "",
    byYear,
  };
}

const csvCell = (v) => (/[",\n]/.test(String(v)) ? `"${String(v).replace(/"/g, '""')}"` : String(v));

export function toCsv(items) {
  const cols = ["videoId", "addedAt", "url", "thumbnail"];
  return [cols.join(","), ...items.map((i) => cols.map((c) => csvCell(i[c] ?? "")).join(","))].join("\n") + "\n";
}

export function toMarkdown(items) {
  return items.map((i) => `- [${i.videoId}](${i.url})${i.addedAt ? ` — added ${i.addedAt.slice(0, 10)}` : ""}`).join("\n") + "\n";
}
