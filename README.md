# youtube-takeout-watch-later-parser

Powered by **[MyFreshTools.com](https://www.myfreshtools.com/?utm_source=github&utm_medium=readme&utm_campaign=watch-later-parser)**

Parse your **YouTube Watch Later** list from a **Google Takeout** export into JSON, CSV or Markdown. It has zero dependencies and runs in Node 18+ and in the browser.

YouTube's API can't read Watch Later, so Takeout is the only way to get the list out. Takeout gives you `playlists/Watch later-videos.csv` with video IDs and dates only. This package turns that file into clean rows with links and thumbnails.

**[Try it in your browser →](https://myfreshtools.github.io/youtube-takeout-watch-later-parser/)** (the file never leaves your machine)

## Get the file

1. Open [takeout.google.com](https://takeout.google.com), click **Deselect all**, then tick **YouTube and YouTube Music**.
2. Under *All YouTube data included*, keep only **playlists**.
3. Export, unzip, and open `Takeout/YouTube and YouTube Music/playlists/Watch later-videos.csv`.

## CLI

```bash
npx youtube-takeout-watch-later-parser "Watch later-videos.csv" --format csv > watch-later.csv
```

Formats: `json` (default), `csv`, `md`, `summary`.

## Library

```js
import { parseWatchLater, summarize, toCsv } from "youtube-takeout-watch-later-parser";

const items = parseWatchLater(csvText);
// [{ videoId, addedAt, url, thumbnail }]
summarize(items); // { total, olderThanYear, oldestAddedAt, newestAddedAt, byYear }
```

It handles:
- metadata lines above the header in older exports, and a BOM
- translated headers and any column order (`Video ID`, `Video-ID`, `ID de la vidéo`, `ID del video`, `ID do vídeo`)
- quoted cells and duplicates
- a plain list of YouTube links or IDs, one per line

## What it can't do

The CSV has no titles, channels or durations, and it doesn't say which videos were deleted or made private. Finding those needs the YouTube Data API plus archive lookups for dead videos.

If you'd rather not build that yourself, **[MyFreshTools Watch Later Export](https://www.myfreshtools.com/youtube/export-watch-later?utm_source=github&utm_medium=readme&utm_campaign=watch-later-parser)** adds titles, channels and durations. It also **[finds deleted videos in Watch Later](https://www.myfreshtools.com/youtube/watch-later-deleted-videos?utm_source=github&utm_medium=readme&utm_campaign=watch-later-parser)** and recovers their titles, and **[sorts Watch Later into playlists](https://www.myfreshtools.com/youtube/watch-later-to-playlists?utm_source=github&utm_medium=readme&utm_campaign=watch-later-parser)**. It's free to start and needs no card.

## License

MIT · Powered by [MyFreshTools.com](https://www.myfreshtools.com/?utm_source=github&utm_medium=readme&utm_campaign=watch-later-parser)
