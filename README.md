# hianime-api

Unofficial REST API for [zanix.tr](https://zanix.tr). Scrapes anime listings, details, schedules, episodes, servers, characters, news, and search data.

- **Base URL:** `/api/v2`
- **Local default:** `http://localhost:3000`
- **Methods:** `GET` only
- **Runtime:** Bun
- **Stack:** TypeScript, Hono, Cheerio

---

## Important Notice

- This API is recommended for personal/educational use only. Deploy your own instance and customize it as needed.
- This project is an unofficial API for [zanix.tr](https://zanix.tr) and is not affiliated with or endorsed by it.
- Content returned by this API is not hosted by this project. All content belongs to its respective owners.
- Scraping behavior depends on the upstream site. Selectors and endpoints may need updates when zanix.tr changes.

---

## Features

- Homepage spotlight, trending, airing, popular, upcoming, and top 10 rails.
- Anime details, seasons, relations, popularity, and recommendations.
- Search, suggestions, genre/producer/type listings, and advanced filters.
- Weekly schedules and next-episode countdown data.
- Characters, voice actors, and character/actor detail pages.
- Full episode lists and ready-to-embed player iframe URLs.
- Anime news feed, top searches, genres, and random anime endpoint.

---

## Configuration

Edit `src/config.ts` to override defaults:

| Option | Default | Description |
|--------|---------|-------------|
| `baseurl` | `https://zanix.tr` | Upstream site base URL |
| `port` | `3000` | HTTP listen port |
| `origin` | `*` | CORS origin; use `*` or a comma-separated list |
| `headers` | Browser User-Agent | Headers sent to upstream requests |
| `enableLogging` | `false` | Request logging toggle |

The server binds to `0.0.0.0` and all API routes return JSON without authentication.

---

## Project Structure

```text
src/
  app.ts          Hono app, CORS, error handling
  routes.ts       API route definitions
  config.ts       Runtime configuration
  fetch.ts        Upstream HTML and token-gated AJAX helpers
  extractor/      Cheerio/HTML and JSON extractors
  utils/          Responses, errors, and filter options
  types/          Shared TypeScript interfaces
api/index.ts      Vercel serverless entrypoint
index.ts          Bun server entrypoint
```

---

## Quick Start

```bash
git clone https://github.com/ryanwtf7/hianime-api.git
cd hianime-api
bun install
bun run dev
```

Server starts at `http://localhost:3000`.

---

## Deployment

### Docker

```bash
docker build -t hianime-api .
docker run -p 3000:3000 hianime-api
```

### Vercel

Import the repository into Vercel. The serverless entrypoint is `api/index.ts`; `vercel.json` forwards all routes through it.

---

## Response Format

Success:

<details>
<summary>Click to view JSON response</summary>

```json
{
  "success": true,
  "data": {}
}
```

</details>

Error:

<details>
<summary>Click to view JSON response</summary>

```json
{
  "success": false,
  "message": "invalid query",
  "details": {
    "validateQueries": ["top-airing", "most-popular"]
  }
}
```

</details>

Status codes: `200` success, `400` validation/data source error, `404` not found, `500` internal error.

> Response examples below show one representative item per array to keep the document compact.

---

## Endpoints

### Health

#### `GET /ping`

<details>
<summary>Click to view JSON response</summary>

```json
{
  "status": "ok",
  "timestamp": "2026-12-15T14:39:59.422Z",
  "environment": "self-hosted"
}
```

</details>

---

### `GET /api/v2/home`

Homepage rails and metadata.

<details>
<summary>Click to view JSON response</summary>

```json
{
  "success": true,
  "data": {
    "spotlight": [
      {
        "title": "I'm a Witch Who's Crush Requested a Love Potion",
        "alternativeTitle": "どうも、好きな人に惚れ薬を依頼された魔女です。",
        "id": "doumo-suki-na-hito-ni-horegusuri-wo-irai-sareta-majo-desu-20346",
        "poster": "https://s4.zanix.tr/banner/20346.jpg?v=1791231335&w=1280&rq=q3",
        "rank": 1,
        "type": "TV",
        "quality": "HD",
        "duration": "24m",
        "aired": "2026",
        "synopsis": "Synopsis text...",
        "episodes": { "sub": 11, "dub": null, "eps": 12 }
      }
    ],
    "trending": [
      {
        "title": "Overgeared",
        "alternativeTitle": "テムパル～アイテムの力～",
        "rank": 1,
        "poster": "https://s4.zanix.tr/poster/755734.jpg?v=1796473705&w=400&rq=q3",
        "id": "temppal-item-no-chikara-755734"
      }
    ],
    "topAiring": [
      {
        "title": "Black Clover Season 2",
        "alternativeTitle": "ブラッククローバー 第2期",
        "id": "black-clover-season-2-19706",
        "poster": "https://s4.zanix.tr/poster/19706.jpg?v=1791629023&w=400&rq=q3",
        "type": "TV",
        "duration": null,
        "episodes": { "sub": 11, "dub": 9, "eps": 11 }
      }
    ],
    "mostPopular": [],
    "mostFavorite": [],
    "latestCompleted": [],
    "latestEpisode": [],
    "newAdded": [
      {
        "title": "Zombie Stage",
        "alternativeTitle": "Zombie Stage",
        "id": "zombie-stage-792620",
        "poster": "https://s4.zanix.tr/poster/792620.jpg?v=1796794862&w=400&rq=q3",
        "type": "MUSIC",
        "episodes": { "sub": null, "dub": null, "eps": null },
        "duration": "5m"
      }
    ],
    "topUpcoming": [],
    "top10": {
      "today": [],
      "week": [],
      "month": []
    },
    "genres": ["action", "adventure"]
  }
}
```

</details>

`newAdded`, `mostPopular`, `mostFavorite`, `latestCompleted`, and `topUpcoming` use the same anime card shape as `topAiring`. `latestEpisode` mirrors `newAdded` when the site exposes a single new rail.

---

### `GET /api/v2/schedules`

7-day schedule starting from `date` (optional, `YYYY-MM-DD`, defaults to today).

Example: `/api/v2/schedules?date=2026-12-15`

<details>
<summary>Click to view JSON response</summary>

```json
{
  "success": true,
  "data": {
    "2026-12-15": [
      {
        "title": "Jueshi Zhan Hun 2",
        "alternativeTitle": "绝世战魂 第2季",
        "id": "jueshi-zhan-hun-2-771057",
        "time": "03:00 AM",
        "episode": 28
      }
    ]
  }
}
```

</details>

Returns 7 date keys.

---

### `GET /api/v2/schedule/next/:id`

Next episode air time. `:id` can be a slug or numeric anime ID.

<details>
<summary>Click to view JSON response</summary>

```json
{
  "success": true,
  "data": {
    "episode": 1181,
    "airingAt": "2027-01-03T14:16:00.000Z",
    "timeUntilAiring": 1637673
  }
}
```

</details>

`timeUntilAiring` is in seconds. Returns `400` when no upcoming episode is found.

---

### `GET /api/v2/anime/:id`

Full anime details.

<details>
<summary>Click to view JSON response</summary>

```json
{
  "success": true,
  "data": {
    "title": "One Piece",
    "alternativeTitle": "ONE PIECE",
    "japanese": "ONE PIECE",
    "id": "one-piece-12",
    "poster": "https://s4.zanix.tr/poster/12.jpg?v=1791628164",
    "rating": "PG-13",
    "type": "TV",
    "is18Plus": false,
    "episodes": { "sub": 1180, "dub": 1163, "eps": 1180 },
    "synopsis": "Gold Roger was known as the Pirate King...",
    "synonyms": "ワンピース, 海贼王, ...",
    "aired": { "from": "Oct 20, 1999", "to": null },
    "premiered": "FALL 1999",
    "duration": "24m",
    "status": "RELEASING",
    "MAL_score": "8.73",
    "genres": ["Action", "Adventure", "Drama", "Comedy", "Fantasy"],
    "studios": ["toei-animation", "fuji-tv", "tap"],
    "producers": ["fuji-tv", "toei-animation"],
    "moreSeasons": [
      {
        "title": "Re:ZERO -Starting Life in Another World-",
        "alternativeTitle": "Re:ゼロから始める異世界生活",
        "id": "re-zero-starting-life-in-another-world-7986",
        "poster": "https://s4.zanix.tr/poster/7986.jpg?w=400&rq=q3",
        "isActive": false
      }
    ],
    "related": [
      {
        "title": "xxxHOLiC - A Midsummer Night's Dream",
        "alternativeTitle": "劇場版 XXX HOLiC 真夏ノ夜ノ夢",
        "id": "xxxholic-a-midsummer-night-s-dream-700",
        "poster": "https://s4.zanix.tr/poster/700.jpg?w=400&rq=q3",
        "type": "MOVIE",
        "episodes": { "sub": 1, "dub": 1, "eps": 1 }
      }
    ],
    "mostPopular": [
      {
        "title": "One Piece",
        "alternativeTitle": "ONE PIECE",
        "id": "one-piece-12",
        "poster": "https://s4.zanix.tr/poster/12.jpg?w=400&rq=q3",
        "type": "TV",
        "episodes": { "sub": 1180, "dub": 1163, "eps": 1180 }
      }
    ],
    "recommended": [
      {
        "title": "Naruto",
        "alternativeTitle": "NARUTO -ナルト-",
        "id": "naruto-11",
        "poster": "https://s4.zanix.tr/poster/11.jpg?w=400&rq=q3",
        "type": "TV",
        "duration": "23m",
        "episodes": { "sub": 220, "dub": 220, "eps": 220 },
        "is18Plus": false
      }
    ]
  }
}
```

</details>

---

### `GET /api/v2/animes/:query/:category?`

Anime list pages.

Valid `:query` values:

| Query | Category |
|-------|----------|
| `top-airing`, `most-popular`, `most-favorite`, `completed`, `recently-added`, `recently-updated`, `top-upcoming` | No |
| `subbed-anime`, `dubbed-anime`, `movie`, `tv`, `ova`, `ona`, `special` | No |
| `genre` | Required genre slug |
| `producer` | Required producer slug |
| `az-list` | Optional `0-9` or `a-z` |

Query params: `page` (default `1`).

Example: `/api/v2/animes/top-airing?page=1`

<details>
<summary>Click to view JSON response</summary>

```json
{
  "success": true,
  "data": {
    "pageInfo": {
      "totalPages": 15,
      "currentPage": 1,
      "hasNextPage": true
    },
    "response": [
      {
        "title": "Re:ZERO -Starting Life in Another World- Season 4",
        "alternativeTitle": "Re:ゼロから始める異世界生活 4th season",
        "id": "re-zero-starting-life-in-another-world-season-4-19509",
        "poster": "https://s4.zanix.tr/poster/19509.jpg?v=1791628471&w=400&rq=q3",
        "episodes": { "sub": 19, "dub": 19, "eps": 19 },
        "type": "TV",
        "duration": "24m"
      }
    ],
    "top10": { "today": [], "week": [], "month": [] },
    "genres": ["action", "adventure"]
  }
}
```

</details>

---

### `GET /api/v2/search`

Query params: `keyword` (required), `page` (default `1`).

Example: `/api/v2/search?keyword=one%20piece&page=1`

<details>
<summary>Click to view JSON response</summary>

```json
{
  "success": true,
  "data": {
    "pageInfo": {
      "totalPages": 4,
      "currentPage": 1,
      "hasNextPage": true
    },
    "response": [
      {
        "title": "One Piece",
        "alternativeTitle": "ONE PIECE",
        "id": "one-piece-12",
        "poster": "https://s4.zanix.tr/poster/12.jpg?v=1791628164",
        "episodes": { "sub": 1180, "dub": 1163, "eps": 1180 },
        "type": "TV",
        "duration": "24m"
      }
    ],
    "top10": { "today": [], "week": [], "month": [] },
    "genres": ["action", "adventure"]
  }
}
```

</details>

---

### `GET /api/v2/suggestion`

Query params: `keyword` (required).

Example: `/api/v2/suggestion?keyword=one%20piece`

<details>
<summary>Click to view JSON response</summary>

```json
{
  "success": true,
  "data": [
    {
      "title": "One Piece Fan Letter",
      "alternativeTitle": "ONE PIECE FAN LETTER",
      "poster": "https://s4.zanix.tr/poster/18914.jpg?v=1791629021&w=400&rq=q3",
      "id": "one-piece-fan-letter-18914",
      "aired": "2024",
      "type": "SPECIAL",
      "duration": "24m"
    }
  ]
}
```

</details>

---

### `GET /api/v2/filter`

Advanced filter and keyword search.

Query params:

| Param | Values / Format |
|-------|-----------------|
| `type` | `all`, `movie`, `tv`, `ova`, `ona`, `special`, `music` |
| `status` | `all`, `finished_airing`, `currently_airing`, `not_yet_aired` |
| `rated` | `all`, `g`, `pg`, `pg-13`, `r`, `r+`, `rx` |
| `score` | `all`, `appalling`, `horrible`, `very_bad`, `bad`, `average`, `fine`, `good`, `very_good`, `great`, `masterpiece` |
| `season` | `all`, `spring`, `summer`, `fall`, `winter` |
| `language` | `all`, `sub`, `dub`, `sub_dub` |
| `sort` | `default`, `recently-added`, `recently-updated`, `score`, `name-az`, `released-date`, `most-watched` |
| `genres` | Comma-separated slugs, e.g. `action,fantasy` |
| `start_date` | `YYYY-MM-DD` |
| `end_date` | `YYYY-MM-DD` |
| `keyword` | Search shortcut; runs search instead of filter |
| `page` | Default `1` |

Example: `/api/v2/filter?type=tv&status=currently_airing&sort=score&genres=action,fantasy&page=1`

<details>
<summary>Click to view JSON response</summary>

```json
{
  "success": true,
  "data": {
    "pageInfo": {
      "currentPage": 1,
      "hasNextPage": false,
      "totalPages": 1
    },
    "response": [
      {
        "title": "Re:ZERO -Starting Life in Another World- Season 4",
        "alternativeTitle": "Re:ゼロから始める異世界生活 4th season",
        "id": "re-zero-starting-life-in-another-world-season-4-19509",
        "poster": "https://s4.zanix.tr/poster/19509.jpg?v=1791628471",
        "episodes": { "sub": 19, "dub": 19, "eps": 19 },
        "type": "TV",
        "duration": "24m"
      }
    ],
    "top10": { "today": [], "week": [], "month": [] },
    "genres": []
  }
}
```

</details>

---

### `GET /api/v2/filter/options`

<details>
<summary>Click to view JSON response</summary>

```json
{
  "success": true,
  "data": {
    "type": ["all", "movie", "tv", "ova", "ona", "special", "music"],
    "status": ["all", "finished_airing", "currently_airing", "not_yet_aired"],
    "rated": ["all", "g", "pg", "pg-13", "r", "r+", "rx"],
    "score": ["all", "appalling", "horrible", "very_bad", "bad", "average", "fine", "good", "very_good", "great", "masterpiece"],
    "season": ["all", "spring", "summer", "fall", "winter"],
    "language": ["all", "sub", "dub", "sub_dub"],
    "sort": ["default", "recently-added", "recently-updated", "score", "name-az", "released-date", "most-watched"],
    "genres": ["action", "adventure", "cars"]
  }
}
```

</details>

`genres` contains the 41 genre slugs accepted by `/filter` and `/genres`.

---

### `GET /api/v2/characters/:id`

Anime characters with pagination. `:id` is anime slug or numeric ID. Page size: 12.

Example: `/api/v2/characters/one-piece-12?page=1`

<details>
<summary>Click to view JSON response</summary>

```json
{
  "success": true,
  "data": {
    "pageInfo": {
      "totalPages": 25,
      "currentPage": 1,
      "hasNextPage": true
    },
    "response": [
      {
        "name": "Luffy Monkey",
        "id": "character:1480-luffy-monkey",
        "imageUrl": "https://s4.zanix.tr/character/1480.jpg",
        "role": "MAIN",
        "voiceActors": [
          {
            "name": "Mayumi Tanaka",
            "id": "people:7111-mayumi-tanaka",
            "imageUrl": "https://s4.zanix.tr/staff/7111.jpg",
            "cast": "Japanese"
          }
        ]
      }
    ]
  }
}
```

</details>

---

### `GET /api/v2/character/:id`

Character or voice actor details. `:id` accepts numeric IDs, `character:<id-or-slug>`, or `people:<id-or-slug>`.

Character example: `/api/v2/character/character:1927-asta`

<details>
<summary>Click to view JSON response</summary>

```json
{
  "success": true,
  "data": {
    "name": "Asta",
    "type": "character",
    "japanese": "アスタ",
    "imageUrl": "https://s4.zanix.tr/character/1927.jpg",
    "bio": "<div class=\"character-info mb-4\">...</div>",
    "animeAppearances": [
      {
        "title": "Black Clover Season 2",
        "alternativeTitle": "ブラッククローバー 第2期",
        "id": "black-clover-season-2-19706",
        "poster": "https://s4.zanix.tr/poster/19706.jpg?v=1791629023&w=400&rq=q3",
        "role": "MAIN",
        "type": "TV"
      }
    ],
    "voiceActors": [
      {
        "name": "Gakuto Kajiwara",
        "imageUrl": "https://s4.zanix.tr/staff/6704.jpg",
        "id": "people:6704-gakuto-kajiwara",
        "language": "Japanese"
      }
    ]
  }
}
```

</details>

Voice actor example: `/api/v2/character/people:6704-gakuto-kajiwara`

<details>
<summary>Click to view JSON response</summary>

```json
{
  "success": true,
  "data": {
    "name": "Gakuto Kajiwara",
    "type": "people",
    "japanese": "梶原岳人",
    "imageUrl": "https://s4.zanix.tr/staff/6704.jpg",
    "bio": "<div class=\"character-info mb-4\">...</div>",
    "voiceActingRoles": [
      {
        "anime": {
          "title": "Dr. Stone",
          "poster": "https://s4.zanix.tr/poster/10766.jpg",
          "id": "dr-stone-10766",
          "typeAndYear": "Japanese"
        },
        "character": {
          "name": "Sekai no Hitobito",
          "imageUrl": "/public/images/no-avatar.jpeg",
          "id": "character:190181-sekai-no-hitobito",
          "role": "BACKGROUND"
        }
      }
    ]
  }
}
```

</details>

---

### `GET /api/v2/episodes/:id`

Full episode list for an anime. No pagination; returns all episodes ordered by number. `:id` is anime slug or numeric ID.

<details>
<summary>Click to view JSON response</summary>

```json
{
  "success": true,
  "data": [
    {
      "title": "I'm Luffy! The Man Who's Gonna Be King of the Pirates!",
      "alternativeTitle": "Ore wa Luffy! Kaizoku Ou ni Naru Otoko Da!",
      "id": "1",
      "isFiller": false,
      "episodeNumber": 1,
      "sub": true,
      "dub": true
    }
  ]
}
```

</details>

Single-episode titles without episode rows may use synthetic IDs such as `a418e1`.

---

### `GET /api/v2/servers/:episodeId`

Ready-to-embed player URLs for an episode. `:episodeId` is the `id` from `/episodes/:id`.

Query params: `type=sub` (default) or `type=dub`.

Example: `/api/v2/servers/1?type=sub`

<details>
<summary>Click to view JSON response</summary>

```json
{
  "success": true,
  "data": {
    "episodeId": "1",
    "type": "sub",
    "servers": [
      {
        "serverName": "s-2",
        "serverId": "1-s2",
        "iframe": "https://zanixcloud.blog/e/1/sub?autoplay=0&skipintro=0&skipoutro=0"
      },
      {
        "serverName": "s-1",
        "serverId": "1-s1",
        "iframe": "https://zanixcloud.blog/e/E2-0imhNjQYZPnqr?s=tcdn&autoplay=0&skipintro=0&skipoutro=0"
      },
      {
        "serverName": "s-3",
        "serverId": "1-s3",
        "iframe": "https://novuscloud.buzz/embed/hd-1/ani/21/1/sub?k=1&autoPlay=0&skipIntro=0&skipOutro=0"
      }
    ]
  }
}
```

</details>

Use directly:

```html
<iframe
  src="https://zanixcloud.blog/e/1/sub?autoplay=0&skipintro=0&skipoutro=0"
  width="100%"
  height="500"
  frameborder="0"
  allow="autoplay; fullscreen; picture-in-picture"
></iframe>
```

---

### `GET /api/v2/genres`

Array of 41 genre slugs.

<details>
<summary>Click to view JSON response</summary>

```json
{
  "success": true,
  "data": [
    "action", "adventure", "cars", "comedy", "dementia", "demons", "drama",
    "ecchi", "fantasy", "game", "harem", "historical", "horror", "isekai",
    "josei", "kids", "magic", "martial arts", "mecha", "military", "music",
    "mystery", "parody", "police", "psychological", "romance", "samurai",
    "school", "sci-fi", "seinen", "shoujo", "shoujo ai", "shounen",
    "shounen ai", "slice of life", "space", "sports", "super power",
    "supernatural", "thriller", "vampire"
  ]
}
```

</details>

---

### `GET /api/v2/top-search`

Trending search terms from the landing page.

<details>
<summary>Click to view JSON response</summary>

```json
{
  "success": true,
  "data": [
    {
      "title": "Overgeared",
      "link": "https://zanix.tr/search?keyword=Overgeared",
      "id": null
    }
  ]
}
```

</details>

---

### `GET /api/v2/news`

Query params: `page` (default `1`). 24 items per page.

Example: `/api/v2/news?page=1`

<details>
<summary>Click to view JSON response</summary>

```json
{
  "success": true,
  "data": {
    "news": [
      {
        "id": "new-digimon-tv-anime-video-unveils-cast-staff-digimon-crest-azul-title-april-4-d-244807",
        "title": "New Digimon TV Anime's Video Unveils Cast, Staff, Digimon Crest Azul Title, April 4 Debut",
        "description": "New series stars Reiji Kawashima, Marina Inoue, more; debuts on April 4...",
        "thumbnail": "https://www.animenewsnetwork.com/thumbnails/crop348x200gH6/cms/news.10/244807/digimon.jpg",
        "uploadedAt": "3 hours ago",
        "url": "/news/2026-12-15/new-digimon-tv-anime-video-unveils-cast-staff-digimon-crest-azul-title-april-4-d-244807"
      }
    ],
    "total": 24
  }
}
```

</details>

`total` is the number of items in the current page response.

---

### `GET /api/v2/random`

Random anime slug from the homepage listing.

<details>
<summary>Click to view JSON response</summary>

```json
{
  "success": true,
  "data": {
    "id": "6hp-six-hearts-princess-784266"
  }
}
```

</details>

---

## Contributing

Contributions are welcome via issues or pull requests. Please keep changes focused, run type-check/lint/build before opening a PR, and follow the [Code of Conduct](./CODE_OF_CONDUCT.md).

1. Fork the repository.
2. Create a feature/fix branch from `master`.
3. Make your changes and verify with `bun run type-check`, `bun run lint`, and `bun run build`.
4. Open a pull request describing the change and tested endpoints.

Report bugs or request features through [GitHub Issues](https://github.com/ryanwtf7/hianime-api/issues).

---

## License

Released under the [MIT License](./LICENSE).
