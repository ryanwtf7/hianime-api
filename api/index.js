// src/vercel.ts
import { getRequestListener } from "@hono/node-server";

// src/app.ts
import { Hono as Hono2 } from "hono";
import { cors } from "hono/cors";
import { logger } from "hono/logger";

// src/routes.ts
import { Hono } from "hono";
import { load as load8 } from "cheerio";

// src/utils/response.ts
var success = (c, data, statusCode = 200) => {
  return c.json({ success: true, data }, statusCode);
};
var fail = (c, message = "internal server error", statusCode = 500, details = null) => {
  return c.json({ success: false, message, details }, statusCode);
};

// src/utils/errors.ts
var AppError = class extends Error {
  statusCode;
  details;
  constructor(message, statusCode = 500, details = null) {
    super(message);
    this.statusCode = statusCode;
    this.details = details;
  }
};
var NotFoundError = class extends AppError {
  constructor(message = "resource not found", details = null) {
    super(message, 404, details);
  }
};
var validationError = class extends AppError {
  constructor(message = "validaion failed", details = null) {
    super(message, 400, details);
  }
};

// src/utils/handler.ts
var handler = (fn) => {
  return async (c, next) => {
    try {
      const result = await fn(c, next);
      return success(c, result, 200);
    } catch (error) {
      if (error instanceof AppError) {
        return fail(c, error.message, error.statusCode, error.details);
      }
      if (error instanceof Error) {
        console.error(error.message);
        return fail(c, error.message, 500);
      }
      return fail(c, "Internal server error", 500);
    }
  };
};
var handler_default = handler;

// src/utils/filter.ts
var filterOptions = {
  type: ["all", "movie", "tv", "ova", "ona", "special", "music"],
  status: ["all", "finished_airing", "currently_airing", "not_yet_aired"],
  rated: ["all", "g", "pg", "pg-13", "r", "r+", "rx"],
  score: [
    "all",
    "appalling",
    "horrible",
    "very_bad",
    "bad",
    "average",
    "fine",
    "good",
    "very_good",
    "great",
    "masterpiece"
  ],
  season: ["all", "spring", "summer", "fall", "winter"],
  language: ["all", "sub", "dub", "sub_dub"],
  sort: [
    "default",
    "recently-added",
    "recently-updated",
    "score",
    "name-az",
    "released-date",
    "most-watched"
  ],
  genres: [
    "action",
    "adventure",
    "cars",
    "comedy",
    "dementia",
    "demons",
    "drama",
    "ecchi",
    "fantasy",
    "game",
    "harem",
    "historical",
    "horror",
    "isekai",
    "josei",
    "kids",
    "magic",
    "martial-arts",
    "mecha",
    "military",
    "music",
    "mystery",
    "parody",
    "police",
    "psychological",
    "romance",
    "samurai",
    "school",
    "sci-fi",
    "seinen",
    "shoujo",
    "shoujo-ai",
    "shounen",
    "shounen-ai",
    "slice-of-life",
    "space",
    "sports",
    "super-power",
    "supernatural",
    "thriller",
    "vampire",
    "yaoi",
    "yuri"
  ]
};
var genreNames = {
  action: "Action",
  adventure: "Adventure",
  cars: "Cars",
  comedy: "Comedy",
  dementia: "Dementia",
  demons: "Demons",
  drama: "Drama",
  ecchi: "Ecchi",
  fantasy: "Fantasy",
  game: "Game",
  harem: "Harem",
  historical: "Historical",
  horror: "Horror",
  isekai: "Isekai",
  josei: "Josei",
  kids: "Kids",
  magic: "Magic",
  "martial-arts": "Martial Arts",
  mecha: "Mecha",
  military: "Military",
  music: "Music",
  mystery: "Mystery",
  parody: "Parody",
  police: "Police",
  psychological: "Psychological",
  romance: "Romance",
  samurai: "Samurai",
  school: "School",
  "sci-fi": "Sci-Fi",
  seinen: "Seinen",
  shoujo: "Shoujo",
  "shoujo-ai": "Shoujo Ai",
  shounen: "Shounen",
  "shounen-ai": "Shounen Ai",
  "slice-of-life": "Slice of Life",
  space: "Space",
  sports: "Sports",
  "super-power": "Super Power",
  supernatural: "Supernatural",
  thriller: "Thriller",
  vampire: "Vampire",
  yaoi: "Yaoi",
  yuri: "Yuri"
};
var filter_default = filterOptions;

// src/config.ts
var config = {
  baseurl: "https://hinime-proxy.6ickzone.workers.dev",
  origin: "*",
  port: 5e3,
  headers: {
    "User-Agent": "Mozilla/5.0 (X11; Linux x86_64; rv:122.0) Gecko/20100101 Firefox/122.0"
  },
  logLevel: "INFO",
  enableLogging: false,
  isProduction: true,
  isDevelopment: false,
  isVercel: false
};
var config_default = config;

// src/fetch.ts
var MAX_RETRIES = 3;
var RETRY_DELAY = 1e3;
var TIMEOUT = 1e4;
var AJAX_TIMEOUT = 15e3;
var TOKEN_RE = /window\.AJAX_TOKEN\s*=\s*"([^"]+)"/;
var ua = config_default.headers?.["User-Agent"] || "Mozilla/5.0";
var sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
var withTimeout = (ms) => {
  const controller = new AbortController();
  const id = setTimeout(() => controller.abort(), ms);
  return { signal: controller.signal, done: () => clearTimeout(id) };
};
var animeNumId = (id) => id.split("-").at(-1) || id;
var getHtml = async (endpoint, options = {}) => {
  const { headers: customHeaders = {}, retries = MAX_RETRIES } = options;
  const url = config_default.baseurl + endpoint;
  let lastError = null;
  for (let attempt = 0; attempt < retries; attempt++) {
    try {
      if (attempt > 0) await sleep(RETRY_DELAY * Math.pow(2, attempt - 1));
      const { signal, done } = withTimeout(TIMEOUT);
      const response = await fetch(url, {
        headers: {
          ...config_default.headers || {},
          ...customHeaders,
          Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
          "Accept-Language": "en-US,en;q=0.5",
          Connection: "keep-alive"
        },
        signal
      });
      done();
      if (response.status === 429) {
        const retryAfter = response.headers.get("retry-after");
        await sleep(retryAfter ? parseInt(retryAfter) * 1e3 : RETRY_DELAY * 2);
        continue;
      }
      if (response.status >= 500 && response.status < 600) {
        throw new Error(`Server error: HTTP ${response.status}`);
      }
      if (!response.ok) throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      const data = await response.text();
      if (!data) throw new Error("Empty response received");
      return { success: true, data };
    } catch (error) {
      lastError = error instanceof Error ? error : new Error(String(error));
      if (lastError.name === "AbortError") {
        lastError = new Error("Request timeout - the external API took too long to respond");
      }
      if (lastError.message.includes("HTTP 40") && !lastError.message.includes("429")) break;
      if (attempt === retries - 1) break;
    }
  }
  return { success: false, message: lastError?.message || "Unknown error occurred" };
};
var TOKEN_PAGES = ["/watch/naruto-11?ep=1", "/naruto-11", "/home"];
var cachedToken = null;
var cachedCookie = null;
var bootstrapToken = async (preferred) => {
  const candidates = [preferred, ...TOKEN_PAGES].filter((p, i, a) => a.indexOf(p) === i);
  let lastError = null;
  for (const pagePath of candidates) {
    for (let attempt = 0; attempt < MAX_RETRIES; attempt++) {
      try {
        if (attempt > 0) await sleep(RETRY_DELAY * Math.pow(2, attempt - 1));
        const t = withTimeout(AJAX_TIMEOUT);
        const pageRes = await fetch(`${config_default.baseurl}${pagePath}`, {
          headers: {
            "User-Agent": ua,
            Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
            Referer: `${config_default.baseurl}/`
          },
          signal: t.signal
        });
        t.done();
        if (!pageRes.ok) {
          lastError = new Error(`Session bootstrap failed: HTTP ${pageRes.status}`);
          continue;
        }
        const html = await pageRes.text();
        const token = html.match(TOKEN_RE)?.[1];
        if (!token) {
          lastError = new Error("Session bootstrap failed: no page token found");
          continue;
        }
        const rawCookies = typeof pageRes.headers.getSetCookie === "function" ? pageRes.headers.getSetCookie() : [];
        const cookie = rawCookies.map((c) => c.split(";")[0].trim()).join("; ");
        cachedToken = token;
        cachedCookie = cookie;
        return { token, cookie, referer: pagePath };
      } catch (error) {
        lastError = error instanceof Error ? error : new Error(String(error));
        if (lastError.name === "AbortError") {
          lastError = new Error("Request timeout - the external API took too long to respond");
        }
      }
    }
  }
  if (cachedToken) {
    return { token: cachedToken, cookie: cachedCookie || "", referer: preferred };
  }
  throw lastError || new Error("Session bootstrap failed");
};
var siteAjax = async (ajaxPath, refererPath = "/home") => {
  const { token, cookie, referer } = await bootstrapToken(refererPath);
  const ajax = withTimeout(AJAX_TIMEOUT);
  const res = await fetch(`${config_default.baseurl}${ajaxPath}`, {
    headers: {
      "User-Agent": ua,
      Accept: "application/json",
      Referer: `${config_default.baseurl}${referer}`,
      Origin: config_default.baseurl,
      "X-Requested-With": "XMLHttpRequest",
      "X-Page-Token": token,
      ...cookie ? { Cookie: cookie } : {}
    },
    signal: ajax.signal
  });
  ajax.done();
  if (!res.ok) throw new Error(`HTTP ${res.status}: ${res.statusText}`);
  return await res.json();
};
var cachedHosts = null;
var getPlayerHosts = async (watchPath = "/watch/12?ep=1") => {
  if (cachedHosts) return cachedHosts;
  const result = await getHtml(watchPath);
  if (!result.success)
    throw new Error(result.message || "failed to load watch page for player hosts");
  const html = result.data;
  const cdn = html.match(/const\s+CDN\s*=\s*"([^"]+)"/)?.[1];
  const zcdn = html.match(/const\s+ZCDN\s*=\s*"([^"]+)"/)?.[1];
  const flixera = html.match(/https:\/\/flixera\.[a-z]+/)?.[0];
  if (!cdn || !zcdn || !flixera) {
    throw new Error("failed to scrape player hosts from watch page");
  }
  cachedHosts = { flixera, cdn, zcdn };
  return cachedHosts;
};

// src/extractor/home.ts
import { load } from "cheerio";
var extractHomepage = (html) => {
  const $ = load(html);
  const response = {
    spotlight: [],
    trending: [],
    topAiring: [],
    mostPopular: [],
    mostFavorite: [],
    latestCompleted: [],
    latestEpisode: [],
    newAdded: [],
    topUpcoming: [],
    top10: {
      today: null,
      week: null,
      month: null
    },
    genres: []
  };
  const $spotlight = $(".deslide-wrap .swiper-wrapper .swiper-slide");
  const $featured = $(".anif-blocks .row .anif-block");
  const $home = $("section.block_area");
  const $top10 = $(".block_area .cbox");
  const $genres = $(".sb-genre-list");
  $($spotlight).each((i, el) => {
    const obj = {
      title: null,
      alternativeTitle: null,
      id: null,
      poster: null,
      rank: i + 1,
      type: null,
      quality: null,
      duration: null,
      aired: null,
      synopsis: null,
      episodes: {
        sub: null,
        dub: null,
        eps: null
      }
    };
    const hrefs = $(el).find(".desi-buttons a").toArray().map((a) => $(a).attr("href") || "");
    const detailHref = hrefs.find((h) => h && !h.startsWith("/watch")) || hrefs[0] || "";
    obj.id = detailHref.split("?")[0].split("/").at(-1) || null;
    obj.poster = $(el).find(".deslide-cover .film-poster-img").attr("data-src") || $(el).find(".deslide-cover-img img").attr("src") || null;
    const titles = $(el).find(".desi-head-title");
    obj.title = titles.text().trim() || null;
    obj.alternativeTitle = titles.attr("data-jname") || null;
    obj.synopsis = $(el).find(".desi-description").text().trim();
    const details = $(el).find(".sc-detail");
    obj.type = details.find(".scd-item").eq(0).text().trim();
    obj.duration = details.find(".scd-item").eq(1).text().trim();
    obj.aired = details.find(".scd-item.m-hide").text().trim();
    obj.quality = details.find(".scd-item .quality").text().trim();
    obj.episodes.sub = Number(details.find(".tick-sub").text().trim()) || null;
    obj.episodes.dub = Number(details.find(".tick-dub").text().trim()) || null;
    const epsText = details.find(".tick-eps").length ? details.find(".tick-eps").text().trim() : details.find(".tick-sub").text().trim();
    obj.episodes.eps = Number(epsText) || null;
    response.spotlight.push(obj);
  });
  $("#tl-trending .swiper-wrapper .swiper-slide").each((i, el) => {
    const card = $(el).find(".tl-card");
    const titleEl = card.find(".tl-rank-title");
    const linkEl = card.find("a.tl-poster-link");
    response.trending.push({
      title: titleEl.attr("data-title") || titleEl.text().trim() || null,
      alternativeTitle: titleEl.attr("data-jname") || null,
      rank: i + 1,
      poster: card.find("img.tl-poster-img").attr("data-src") || card.find("img.tl-poster-img").attr("src") || null,
      id: card.attr("data-id") || linkEl.attr("href")?.split("?")[0].split("/").at(-1) || null
    });
  });
  $($featured).each((i, el) => {
    const data = $(el).find(".anif-block-ul ul li").map((index, item) => {
      const obj = {
        title: null,
        alternativeTitle: null,
        id: null,
        poster: null,
        type: null,
        duration: null,
        episodes: {
          sub: null,
          dub: null,
          eps: null
        }
      };
      const titleEl = $(item).find(".film-detail .film-name a");
      obj.title = titleEl.attr("title") || titleEl.attr("data-title") || titleEl.text().trim() || null;
      obj.alternativeTitle = titleEl.attr("data-jname") || null;
      obj.id = titleEl.attr("href")?.split("?")[0].split("/").at(-1) || null;
      obj.poster = $(item).find(".film-poster .film-poster-img").attr("data-src") || $(item).find(".film-poster .film-poster-img").attr("src") || null;
      const infoItems = $(item).find(".fd-infor .fdi-item");
      obj.type = infoItems.eq(0).text().trim() || null;
      obj.duration = infoItems.eq(1).text().trim() || null;
      obj.episodes.sub = Number($(item).find(".tick .tick-sub").text()) || null;
      obj.episodes.dub = Number($(item).find(".tick .tick-dub").text()) || null;
      const epsText = $(item).find(".fd-infor .tick-eps").length ? $(item).find(".fd-infor .tick-eps").text() : $(item).find(".fd-infor .tick-sub").text();
      obj.episodes.eps = Number(epsText) || null;
      return obj;
    }).get();
    const dataType = $(el).find(".anif-block-header").text().replace(/\s+/g, "");
    const normalizedDataType = dataType.charAt(0).toLowerCase() + dataType.slice(1);
    response[normalizedDataType] = data;
  });
  $($home).each((i, el) => {
    const data = $(el).find(".tab-content .film_list-wrap .flw-item").map((index, item) => {
      const obj = {
        title: null,
        alternativeTitle: null,
        id: null,
        poster: null,
        type: null,
        // Default
        episodes: {
          sub: null,
          dub: null,
          eps: null
        }
      };
      const titleEl = $(item).find(".film-detail .film-name .dynamic-name");
      obj.title = titleEl.attr("title") || titleEl.attr("data-title") || titleEl.text().trim() || null;
      obj.alternativeTitle = titleEl.attr("data-jname") || null;
      obj.id = titleEl.attr("href")?.split("?")[0].split("/").at(-1) || null;
      obj.poster = $(item).find(".film-poster img").attr("data-src") || $(item).find(".film-poster img").attr("src") || null;
      const episodesEl = $(item).find(".film-poster .tick");
      obj.episodes.sub = Number($(episodesEl).find(".tick-sub").text()) || null;
      obj.episodes.dub = Number($(episodesEl).find(".tick-dub").text()) || null;
      const epsText = $(episodesEl).find(".tick-eps").length ? $(episodesEl).find(".tick-eps").text() : $(episodesEl).find(".tick-sub").text();
      obj.episodes.eps = Number(epsText) || null;
      return obj;
    }).get();
    const dataType = $(el).find(".cat-heading").first().text().replace(/\s+/g, "");
    const normalizedDataType = dataType.charAt(0).toLowerCase() + dataType.slice(1);
    if (data.length < 1) return;
    if (normalizedDataType in response) {
      const current = response[normalizedDataType];
      if (Array.isArray(current) && current.length > 0) return;
      response[normalizedDataType] = data;
    }
  });
  const extractTopTen = (id) => {
    const res = $top10.find(`${id} ul li`).map((i, el) => {
      const linkEl = $(el).find(".film-name a");
      const obj = {
        title: linkEl.attr("title") || linkEl.text().trim() || null,
        rank: i + 1,
        alternativeTitle: linkEl.attr("data-jname") || null,
        id: linkEl.attr("href")?.split("?")[0].split("/").pop() || null,
        poster: $(el).find(".film-poster img").attr("data-src") || $(el).find(".film-poster img").attr("src") || null
      };
      return obj;
    }).get();
    return res;
  };
  response.top10.today = extractTopTen("#top-viewed-day");
  response.top10.week = extractTopTen("#top-viewed-week");
  response.top10.month = extractTopTen("#top-viewed-month");
  $($genres).find("li").each((i, el) => {
    const genre = $(el).find("a").attr("title")?.toLocaleLowerCase() || "";
    response.genres.push(genre);
  });
  return response;
};

// src/extractor/detail.ts
import { load as load2 } from "cheerio";
var extractDetailpage = (html) => {
  const $ = load2(html);
  const obj = {
    title: null,
    alternativeTitle: null,
    japanese: null,
    id: null,
    poster: null,
    rating: null,
    type: null,
    is18Plus: false,
    episodes: {
      sub: null,
      dub: null,
      eps: null
    },
    synopsis: null,
    synonyms: null,
    aired: {
      from: null,
      to: null
    },
    premiered: null,
    duration: null,
    status: null,
    MAL_score: null,
    genres: [],
    studios: [],
    producers: [],
    moreSeasons: [],
    related: [],
    mostPopular: [],
    recommended: []
  };
  const main = $("#ani_detail .anis-content");
  const moreSeasons = $("#main-content .block_area-seasons");
  const relatedAndMostPopular = $("#main-sidebar .block_area");
  const recommended = $(
    ".block_area.block_area_category .tab-content .block_area-content .film_list-wrap .flw-item"
  );
  obj.poster = main.find(".film-poster .film-poster-img").attr("src") || main.find(".film-poster .film-poster-img").attr("data-src") || null;
  obj.is18Plus = Boolean(main.find(".film-poster .tick-rate").length > 0);
  const titleEl = main.find(".anisc-detail .film-name");
  obj.title = titleEl.text().trim() || null;
  obj.alternativeTitle = titleEl.attr("data-jname") || null;
  const info = main.find(".film-stats .tick");
  obj.rating = info.find(".tick-pg").text().trim() || null;
  obj.episodes.sub = Number(info.find(".tick-sub").text()) || null;
  obj.episodes.dub = Number(info.find(".tick-dub").text()) || null;
  obj.episodes.eps = info.find(".tick-eps").length ? Number(info.find(".tick-eps").text()) || null : Number(info.find(".tick-sub").text()) || null;
  obj.type = info.find(".item").first().text().trim() || null;
  const idLink = main.find(".film-buttons .btn");
  obj.id = idLink.length ? idLink.attr("href")?.split("?")[0].split("/").at(-1) || null : null;
  const moreInfo = main.find(".anisc-info-wrap .anisc-info .item");
  moreInfo.each((i, el) => {
    const name = $(el).find(".item-head").text();
    switch (name) {
      case "Overview:":
        obj.synopsis = $(el).find(".text").text().trim() || null;
        break;
      case "Japanese:":
        obj.japanese = $(el).find(".name").text().trim() || null;
        break;
      case "Synonyms:":
        obj.synonyms = $(el).find(".name").text().trim() || null;
        break;
      case "Aired:": {
        const aired = $(el).find(".name").text().split("to");
        obj.aired.from = aired[0].trim() || null;
        if (aired.length > 1) {
          const secondPart = aired[1].trim();
          obj.aired.to = secondPart === "?" || !secondPart ? null : secondPart;
        } else {
          obj.aired.to = null;
        }
        break;
      }
      case "Premiered:":
        obj.premiered = $(el).find(".name").text().trim() || null;
        break;
      case "Duration:":
        obj.duration = $(el).find(".name").text().trim() || null;
        break;
      case "Status:":
        obj.status = $(el).find(".name").text().trim() || null;
        break;
      case "MAL Score:":
        obj.MAL_score = $(el).find(".name").text().trim() || null;
        break;
      case "Genres:":
        obj.genres = $(el).find("a").map((i2, genre) => $(genre).text().trim()).get();
        break;
      case "Studios:":
        obj.studios = $(el).find("a").map((i2, studio) => $(studio).attr("href")?.split("/").at(-1)).get();
        break;
      case "Producers:":
        obj.producers = $(el).find("a").map((i2, producer) => $(producer).attr("href")?.split("/").at(-1)).get();
        break;
      default:
        break;
    }
  });
  if (moreSeasons.length) {
    $(moreSeasons).find(".os-list .os-item").each((i, el) => {
      const innerObj = {
        title: null,
        alternativeTitle: null,
        id: null,
        poster: null,
        isActive: false
      };
      innerObj.title = $(el).attr("title") || null;
      innerObj.id = $(el).attr("href")?.split("/").pop() || null;
      innerObj.alternativeTitle = $(el).find(".title").text();
      const posterStyle = $(el).find(".season-poster").attr("style");
      if (posterStyle) {
        const match = posterStyle.match(/url\((['"])?(.*?)\1\)/);
        innerObj.poster = match ? match[2] : null;
      }
      innerObj.isActive = $(el).hasClass("active");
      obj.moreSeasons.push(innerObj);
    });
  }
  const extractRelatedAndMostPopular = (index, array) => {
    relatedAndMostPopular.eq(index).find(".cbox .ulclear li").each((i, el) => {
      const innerObj = {
        title: null,
        alternativeTitle: null,
        id: null,
        poster: null,
        type: null,
        episodes: {
          sub: null,
          dub: null,
          eps: null
        }
      };
      const titleEl2 = $(el).find(".film-name .dynamic-name");
      innerObj.title = titleEl2.text().trim() || null;
      innerObj.alternativeTitle = titleEl2.attr("data-jname") || null;
      innerObj.id = titleEl2.attr("href")?.split("/").pop() || null;
      const infor = $(el).find(".fd-infor .tick");
      innerObj.type = infor.contents().filter((i2, el2) => {
        return el2.type === "text" && $(el2).text().trim() !== "";
      }).text().trim();
      innerObj.episodes.sub = Number(infor.find(".tick-sub").text()) || null;
      innerObj.episodes.dub = Number(infor.find(".tick-dub").text()) || null;
      const epsEl = infor.find(".tick-eps").length ? infor.find(".tick-eps").text() : infor.find(".tick-sub").text();
      innerObj.episodes.eps = Number(epsEl) || null;
      innerObj.poster = $(el).find(".film-poster .film-poster-img").attr("data-src") || null;
      array.push(innerObj);
    });
  };
  if (relatedAndMostPopular.length > 1) {
    extractRelatedAndMostPopular(0, obj.related);
    extractRelatedAndMostPopular(1, obj.mostPopular);
  } else {
    extractRelatedAndMostPopular(0, obj.mostPopular);
  }
  recommended.each((i, el) => {
    const innerObj = {
      title: null,
      alternativeTitle: null,
      id: null,
      poster: null,
      type: null,
      duration: null,
      episodes: {
        sub: null,
        dub: null,
        eps: null
      },
      is18Plus: false
    };
    const titleEl2 = $(el).find(".film-detail .film-name .dynamic-name");
    innerObj.title = titleEl2.attr("title") || titleEl2.attr("data-title") || titleEl2.text().trim() || null;
    innerObj.alternativeTitle = titleEl2.attr("data-jname") || null;
    innerObj.id = titleEl2.attr("href")?.split("?")[0].split("/").pop() || null;
    innerObj.type = $(el).find(".fd-infor .fdi-item").first().text().trim() || null;
    innerObj.duration = $(el).find(".fd-infor .fdi-duration").text().trim() || $(el).find(".fd-infor .fdi-item").eq(1).text().trim() || null;
    innerObj.poster = $(el).find(".film-poster .film-poster-img").attr("data-src") || $(el).find(".film-poster .film-poster-img").attr("src") || null;
    innerObj.is18Plus = $(el).find(".film-poster").has(".tick-rate").length > 0;
    innerObj.episodes.sub = Number($(el).find(".film-poster .tick .tick-sub").text()) || null;
    innerObj.episodes.dub = Number($(el).find(".film-poster .tick .tick-dub").text()) || null;
    const epsText = $(el).find(".film-poster .tick .tick-eps").length ? $(el).find(".film-poster .tick .tick-eps").text() : $(el).find(".film-poster .tick .tick-sub").text();
    innerObj.episodes.eps = Number(epsText) || null;
    obj.recommended.push(innerObj);
  });
  return obj;
};

// src/extractor/list.ts
import { load as load3 } from "cheerio";
var extractFilterResults = (json) => {
  const items = Array.isArray(json.data) ? json.data : [];
  const page = typeof json.page === "number" ? json.page : 1;
  const pages = typeof json.pages === "number" ? json.pages : 1;
  return {
    pageInfo: {
      currentPage: page,
      hasNextPage: page < pages,
      totalPages: pages
    },
    response: items.map(
      (anime) => ({
        title: anime.titles?.english || anime.titles?.romaji || anime.title || null,
        alternativeTitle: anime.titles?.native || anime.titles?.romaji || anime.alternativeTitle || null,
        id: anime.slug || (anime.id !== void 0 ? String(anime.id) : null),
        poster: anime.images?.poster || anime.poster || null,
        episodes: {
          sub: typeof anime.sub_count === "number" ? anime.sub_count : null,
          dub: typeof anime.dub_count === "number" ? anime.dub_count : null,
          eps: typeof anime.episodes_count === "number" ? anime.episodes_count : null
        },
        type: anime.type || null,
        duration: anime.duration || (typeof anime.duration_min === "number" ? `${anime.duration_min}m` : null)
      })
    ),
    top10: { today: [], week: [], month: [] },
    genres: []
  };
};
var extractListPage = (html) => {
  const $ = load3(html);
  const response = [];
  const items = $(".flw-item");
  if (items.length < 1) {
    return {
      pageInfo: {
        currentPage: 1,
        hasNextPage: false,
        totalPages: 1
      },
      response: [],
      top10: {
        today: [],
        week: [],
        month: []
      },
      genres: []
    };
  }
  $(".block_area-content.block_area-list.film_list .film_list-wrap .flw-item").each(
    (i, el) => {
      const obj = {
        title: null,
        alternativeTitle: null,
        id: null,
        poster: null,
        episodes: {
          sub: null,
          dub: null,
          eps: null
        },
        type: null,
        duration: null
      };
      obj.poster = $(el).find(".film-poster .film-poster-img").attr("data-src") || $(el).find(".film-poster .film-poster-img").attr("src") || null;
      obj.episodes.sub = Number($(el).find(".film-poster .tick .tick-sub").text()) || null;
      obj.episodes.dub = Number($(el).find(".film-poster .tick .tick-dub").text()) || null;
      const epsText = $(el).find(".film-poster .tick .tick-eps").length ? $(el).find(".film-poster .tick .tick-eps").text() : $(el).find(".film-poster .tick .tick-sub").text();
      obj.episodes.eps = Number(epsText) || null;
      const titleEl = $(el).find(".film-detail .film-name .dynamic-name");
      obj.title = titleEl.attr("title") || titleEl.attr("data-title") || titleEl.text().trim() || null;
      obj.alternativeTitle = titleEl.attr("data-jname") || null;
      const href = titleEl.attr("href") || "";
      const id = href.split("?")[0].split("/").at(-1) || "";
      obj.id = id.includes("?ref=") ? id.split("?")[0] : id;
      obj.type = $(el).find(".fd-infor .fdi-item").first().text().trim() || null;
      obj.duration = $(el).find(".fd-infor .fdi-duration").text().trim() || $(el).find(".fd-infor .fdi-item").eq(1).text().trim() || null;
      response.push(obj);
    }
  );
  const paginationEl = $(".pre-pagination .pagination .page-item");
  let currentPage, hasNextPage, totalPages;
  if (!paginationEl.length) {
    currentPage = 1;
    hasNextPage = false;
    totalPages = 1;
  } else {
    currentPage = Number(paginationEl.find(".active .page-link").text());
    hasNextPage = !paginationEl.last().hasClass("active");
    totalPages = hasNextPage ? Number(paginationEl.last().find(".page-link").attr("href")?.split("page=").at(-1)) || 1 : Number(paginationEl.last().find(".page-link").text()) || 1;
  }
  const pageInfo = {
    totalPages,
    currentPage,
    hasNextPage
  };
  const $top10 = $(".block_area .cbox");
  const $genres = $(".sb-genre-list");
  const extractTopTen = (id) => {
    const res = $top10.find(`${id} ul li`).map((i, el) => {
      const linkEl = $(el).find(".film-name a");
      const obj = {
        title: linkEl.attr("title") || linkEl.text().trim() || null,
        rank: i + 1,
        alternativeTitle: linkEl.attr("data-jname") || null,
        id: linkEl.attr("href")?.split("?")[0].split("/").pop() || null,
        poster: $(el).find(".film-poster img").attr("data-src") || $(el).find(".film-poster img").attr("src") || null
      };
      return obj;
    }).get();
    return res;
  };
  const top10 = {
    today: extractTopTen("#top-viewed-day"),
    week: extractTopTen("#top-viewed-week"),
    month: extractTopTen("#top-viewed-month")
  };
  const genres = [];
  $($genres).find("li").each((i, el) => {
    const genre = $(el).find("a").attr("title")?.toLocaleLowerCase() || "";
    if (genre) genres.push(genre);
  });
  return { pageInfo, response, top10, genres };
};

// src/extractor/eps.ts
var extractEpisodes = (episodes) => {
  if (!Array.isArray(episodes)) return [];
  return episodes.map((ep, i) => {
    const num = typeof ep.number === "number" ? ep.number : i + 1;
    const title = ep.titles?.en || (typeof ep.title === "string" ? ep.title : null) || null;
    const alternativeTitle = ep.titles?.romaji || ep.titles?.ja || (typeof ep.alternativeTitle === "string" ? ep.alternativeTitle : null) || null;
    return {
      title,
      alternativeTitle,
      id: ep.id !== void 0 && ep.id !== null ? String(ep.id) : null,
      isFiller: Boolean(ep.filler),
      episodeNumber: num,
      sub: Boolean(ep.sub),
      dub: Boolean(ep.dub),
      embedId: ep.embed_id !== void 0 && ep.embed_id !== null ? String(ep.embed_id) : null,
      aniId: ep.ani || null,
      malId: ep.mal || null,
      fxSub: ep.flixera?.sub || null,
      fxDub: ep.flixera?.dub || null
    };
  });
};
var getEpisodes = async (id) => {
  let data;
  try {
    data = await siteAjax(
      `/ajax/episodes?id=${encodeURIComponent(animeNumId(id))}`,
      `/watch/${id}?ep=1`
    );
  } catch (err) {
    throw new validationError(err instanceof Error ? err.message : "make sure the id is correct", {
      validIdEX: "one-piece-12"
    });
  }
  if (!data.success || !Array.isArray(data.episodes)) {
    throw new validationError("make sure the id is correct", { validIdEX: "one-piece-12" });
  }
  return extractEpisodes(data.episodes);
};

// src/extractor/servers.ts
var buildEmbedUrl = (hosts, serverName, episodeId, type, aniId, malId, fxId, episodeNumber) => {
  const { flixera, cdn, zcdn } = hosts;
  let base = "";
  let useFlixeraQuery = false;
  if (serverName === "s-1") {
    useFlixeraQuery = true;
    if (aniId) base = `${flixera}/embed/ani/${aniId}/${type}`;
    else if (malId) base = `${flixera}/embed/mal/${malId}/${type}`;
    else if (fxId) base = `${flixera}/embed/${fxId}`;
    else base = `${flixera}/embed/ani/${episodeId}/${type}`;
  } else if (serverName === "s-2") {
    useFlixeraQuery = true;
    base = `${zcdn}/e/${episodeId}/${type}`;
  } else if (serverName === "s-3") {
    if (aniId) base = `${cdn}/embed/hd-2/ani/${aniId}/${type}`;
    else if (malId) base = `${cdn}/embed/hd-2/mal/${malId}/${type}`;
    else base = `${cdn}/embed/hd-2/${episodeId}/${type}`;
  } else if (serverName === "s-4") {
    const aniBits = String(aniId || "").split("/");
    const malBits = String(malId || "").split("/");
    const epNum = parseInt(aniBits[1] || malBits[1] || String(episodeNumber || 1), 10) || 1;
    if (aniBits[0]) base = `${cdn}/embed/ani/${aniBits[0]}/${epNum}/hsub`;
    else if (malBits[0]) base = `${cdn}/embed/mal/${malBits[0]}/${epNum}/hsub`;
    else base = `${cdn}/embed/hd-1/${episodeId}/hsub`;
  } else {
    useFlixeraQuery = true;
    if (aniId) base = `${flixera}/embed/ani/${aniId}/${type}`;
    else if (malId) base = `${flixera}/embed/mal/${malId}/${type}`;
    else base = `${flixera}/embed/ani/${episodeId}/${type}`;
  }
  return useFlixeraQuery ? `${base}?autoplay=0&skipintro=0&skipoutro=0` : `${base}?k=1&autoPlay=0&skipIntro=0&skipOutro=0`;
};
var extractServers = (payload, episodeId, type, hosts, aniId, malId, fxId) => {
  const list = (type === "dub" ? payload.dub : type === "sub" ? payload.sub : payload.raw) || payload.sub || [];
  return {
    episodeId,
    type,
    servers: list.map((entry) => ({
      serverName: entry.serverName || null,
      serverId: entry.serverId || null,
      iframe: buildEmbedUrl(hosts, entry.serverName || "", episodeId, type, aniId, malId, fxId)
    }))
  };
};
var getServers = async (episodeId, type, ani, mal, fx) => {
  const sub = type === "sub" ? 1 : 0;
  const dub = type === "dub" ? 1 : 0;
  let payload;
  try {
    payload = await siteAjax(
      `/ajax/server?ep=${encodeURIComponent(episodeId)}&sub=${sub}&dub=${dub}`
    );
  } catch (err) {
    throw new validationError(
      err instanceof Error ? err.message : "make sure the episodeId is correct"
    );
  }
  const hosts = await getPlayerHosts();
  return extractServers(payload, episodeId, type, hosts, ani, mal, fx);
};

// src/extractor/chars.ts
import { load as load4 } from "cheerio";
var PAGE_SIZE = 12;
var idFromHref = (href, kind) => {
  if (!href) return null;
  const m = href.match(new RegExp(`/${kind}/(\\d+)`));
  return m ? `${kind === "character" ? "character" : "people"}:${m[1]}` : null;
};
var extractCharacters = (html) => {
  const $ = load4(html);
  const root = $("#modalVoiceActors .bac-item").length ? $("#modalVoiceActors .bac-item") : $("#characters-section .bac-item, #main-character-list .bac-item");
  const out = [];
  root.each((_, el) => {
    const item = $(el);
    const charLink = item.find(".per-info.ltr a.pi-avatar, .per-info.ltr a.dynamic-name").first();
    const href = charLink.attr("href") || item.find(".per-info.ltr a").first().attr("href");
    const name = item.find(".per-info.ltr .pi-name .dynamic-name").attr("data-title") || item.find(".per-info.ltr .pi-name a").text().trim() || item.find(".per-info.ltr img").attr("alt") || null;
    const imageUrl = item.find(".per-info.ltr img").attr("src") || item.find(".per-info.ltr img").attr("data-src") || null;
    const role = item.find(".per-info.ltr .pi-cast").first().text().trim() || null;
    const voiceActors = [];
    item.find(".per-info.rtl").each((__, vaEl) => {
      const va = $(vaEl);
      const vaHref = va.find("a.pi-avatar, a.dynamic-name").first().attr("href") || va.find("a").attr("href");
      voiceActors.push({
        name: va.find(".pi-name .dynamic-name").attr("data-title") || va.find(".pi-name a").text().trim() || va.find("img").attr("alt") || null,
        id: idFromHref(vaHref, "people"),
        imageUrl: va.find("img").attr("src") || va.find("img").attr("data-src") || null,
        cast: va.find(".pi-cast").text().trim() || null
      });
    });
    if (!name && !href) return;
    out.push({
      name,
      id: idFromHref(href, "character"),
      imageUrl,
      role,
      voiceActors
    });
  });
  return out;
};
var getCharacters = async (id, page = 1) => {
  const result = await getHtml(`/${id}`);
  if (!result.success || !result.data) throw new validationError("characters not found");
  const all = extractCharacters(result.data);
  if (all.length < 1) throw new validationError("characters not found");
  const totalPages = Math.max(1, Math.ceil(all.length / PAGE_SIZE));
  const currentPage = Math.min(Math.max(page, 1), totalPages);
  const start = (currentPage - 1) * PAGE_SIZE;
  return {
    pageInfo: {
      totalPages,
      currentPage,
      hasNextPage: currentPage < totalPages
    },
    response: all.slice(start, start + PAGE_SIZE)
  };
};

// src/extractor/char.ts
import { load as load5 } from "cheerio";
var extractCharacterDetail = (html) => {
  const $ = load5(html);
  const transformId = (id) => {
    if (!id) return null;
    return id.replace(/^\//, "").replace("/", ":");
  };
  const whoIsHe = $("nav .breadcrumb .active").prev().find("a").text() === "People" ? "people" : "character";
  const obj = {
    name: null,
    type: whoIsHe,
    japanese: null,
    imageUrl: null,
    bio: null
  };
  obj.imageUrl = $(".actor-page-wrap .avatar img").attr("src") || null;
  const allDetails = $(".apw-detail");
  obj.name = allDetails.find(".name").text().trim() || null;
  obj.japanese = allDetails.find(".sub-name").text().trim() || null;
  obj.bio = allDetails.find(".tab-content #bio .bio").html()?.trim() || null;
  if (whoIsHe === "character") {
    obj.animeAppearances = [];
    allDetails.find(".tab-content #animeography .anif-block-ul .ulclear li").each((i, el) => {
      const innerObj = {
        title: null,
        alternativeTitle: null,
        id: null,
        poster: null,
        role: null,
        type: null
      };
      const titleEl = $(el).find(".dynamic-name");
      innerObj.title = titleEl.attr("title") || null;
      innerObj.alternativeTitle = titleEl.attr("data-jname") || null;
      innerObj.id = transformId(titleEl.attr("href"));
      innerObj.poster = $(el).find(".film-poster .film-poster-img").attr("src") || null;
      innerObj.role = $(el).find(".fd-infor .fdi-item").first().text().trim().split(" ").shift() || null;
      innerObj.type = $(el).find(".fd-infor .fdi-item").last().text().trim() || null;
      obj.animeAppearances?.push(innerObj);
    });
    obj.voiceActors = [];
    allDetails.find("#voiactor .sub-box-list .per-info").each((i, el) => {
      const innerObj = {
        name: null,
        imageUrl: null,
        id: null,
        language: null
      };
      innerObj.imageUrl = $(el).find(".pi-avatar img").attr("src") || null;
      innerObj.name = $(el).find(".pi-name a").text().trim() || null;
      innerObj.id = transformId($(el).find(".pi-name a").attr("href"));
      innerObj.language = $(el).find(".pi-cast").text().trim() || null;
      obj.voiceActors?.push(innerObj);
    });
  } else {
    obj.voiceActingRoles = [];
    $("#voice .bac-list-wrap .bac-item").each((i, el) => {
      const animeInfo = $(el).find(".per-info.anime-info");
      const characterInfo = $(el).find(".per-info.rtl");
      const innerObj = {
        anime: {
          title: null,
          poster: null,
          id: null,
          typeAndYear: null
        },
        character: {
          name: null,
          imageUrl: null,
          id: null,
          role: null
        }
      };
      innerObj.anime.title = animeInfo.find(".pi-name a").text().trim();
      innerObj.anime.id = animeInfo.find(".pi-name a").attr("href")?.split("/").pop() || null;
      innerObj.anime.poster = animeInfo.find(".pi-avatar img").attr("src") || null;
      innerObj.anime.typeAndYear = animeInfo.find(".pi-cast").text().trim();
      innerObj.character.name = characterInfo.find(".pi-name a").text().trim();
      innerObj.character.id = transformId(characterInfo.find(".pi-name a").attr("href"));
      innerObj.character.imageUrl = characterInfo.find(".pi-avatar img").attr("src") || null;
      innerObj.character.role = characterInfo.find(".pi-cast").text().trim();
      obj.voiceActingRoles?.push(innerObj);
    });
  }
  return obj;
};

// src/extractor/news.ts
import { load as load6 } from "cheerio";
var extractNews = (html) => {
  const $ = load6(html);
  const news = [];
  $(".zr-news-list .item").each((i, el) => {
    const obj = {
      id: null,
      title: null,
      description: null,
      thumbnail: null,
      uploadedAt: null,
      url: null
    };
    const link = $(el).find(".zrn-title").attr("href");
    obj.id = link?.split("/").pop() || null;
    obj.url = link || null;
    obj.title = $(el).find(".news-title").text().trim() || null;
    obj.description = $(el).find(".description").text().trim() || null;
    obj.thumbnail = $(el).find(".zrn-image").attr("src") || null;
    obj.uploadedAt = $(el).find(".time-posted").text().trim() || null;
    if (obj.title) {
      news.push(obj);
    }
  });
  return {
    news,
    total: news.length
  };
};

// src/extractor/sched.ts
var extractSchedule = (items) => {
  if (!Array.isArray(items)) return [];
  return items.map((item) => ({
    title: item.title || item.name || null,
    alternativeTitle: item.alternativeTitle || null,
    id: item.slug || (item.id !== void 0 ? String(item.id) : null),
    time: item.time || null,
    episode: typeof item.episode === "number" ? item.episode : null
  }));
};

// src/extractor/next.ts
var extractNextEpisodeSchedule = (json) => {
  if (!json || typeof json.episode !== "number") return null;
  return {
    episode: json.episode,
    airingAt: json.airing_at_iso || null,
    timeUntilAiring: typeof json.timeUntilAiring === "number" ? json.timeUntilAiring : null
  };
};

// src/extractor/suggest.ts
var extractSuggestions = (json) => {
  const items = Array.isArray(json.response) ? json.response : [];
  return items.map((anime) => ({
    title: anime.title || null,
    alternativeTitle: anime.alternativeTitle || anime.titles?.romaji || anime.jname_native || null,
    poster: anime.images?.poster || anime.poster || null,
    id: anime.slug || (anime.id !== void 0 ? String(anime.id) : null),
    aired: anime.year !== void 0 ? String(anime.year) : null,
    type: anime.type || null,
    duration: anime.duration || null
  }));
};

// src/extractor/top.ts
import { load as load7 } from "cheerio";
var extractTopSearch = (html) => {
  const $ = load7(html);
  const topSearch = [];
  $(".xhashtag .item").each((i, el) => {
    const link = $(el).attr("href") || null;
    const id = link && !link.includes("/search?") ? link.split("/").pop()?.split("?")[0] || null : null;
    topSearch.push({
      title: $(el).text().trim() || null,
      link,
      id
    });
  });
  return topSearch;
};

// src/routes.ts
var router = new Hono();
var GENRES = [
  "action",
  "adventure",
  "cars",
  "comedy",
  "dementia",
  "demons",
  "drama",
  "ecchi",
  "fantasy",
  "game",
  "harem",
  "historical",
  "horror",
  "isekai",
  "josei",
  "kids",
  "magic",
  "martial arts",
  "mecha",
  "military",
  "music",
  "mystery",
  "parody",
  "police",
  "psychological",
  "romance",
  "samurai",
  "school",
  "sci-fi",
  "seinen",
  "shoujo",
  "shoujo ai",
  "shounen",
  "shounen ai",
  "slice of life",
  "space",
  "sports",
  "super power",
  "supernatural",
  "thriller",
  "vampire",
  "yaoi",
  "yuri"
];
var LIST_QUERIES = [
  "top-airing",
  "most-popular",
  "most-favorite",
  "completed",
  "recently-added",
  "recently-updated",
  "top-upcoming",
  "genre",
  "producer",
  "az-list",
  "subbed-anime",
  "dubbed-anime",
  "movie",
  "tv",
  "ova",
  "ona",
  "special",
  "events"
];
router.get(
  "/home",
  handler_default(async () => {
    const result = await getHtml("/home");
    if (!result.success || !result.data) {
      throw new validationError(result.message || "Failed to fetch homepage");
    }
    return extractHomepage(result.data);
  })
);
router.get(
  "/top-search",
  handler_default(async () => {
    const result = await getHtml("/");
    if (!result.success || !result.data) {
      throw new validationError(result.message || "Failed to fetch top search");
    }
    return extractTopSearch(result.data);
  })
);
router.get(
  "/schedules",
  handler_default(async (c) => {
    const today = /* @__PURE__ */ new Date();
    const dateParam = c.req.query("date");
    let startDate = today;
    if (dateParam) {
      const [year, month, day] = dateParam.split("-").map(Number);
      startDate = new Date(year, month - 1, day);
      if (isNaN(startDate.getTime())) {
        throw new validationError("Invalid date format. Use YYYY-MM-DD");
      }
    }
    const dates = [];
    for (let i = 0; i < 7; i++) {
      const d = new Date(startDate);
      d.setDate(startDate.getDate() + i);
      dates.push(
        `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`
      );
    }
    const results = await Promise.all(
      dates.map(async (date) => {
        try {
          const result = await getHtml(`/ajax/schedules?date=${date}`);
          if (!result.success || !result.data) throw new Error(result.message || "Failed to fetch");
          const jsonData = JSON.parse(result.data);
          const byData = jsonData.data;
          const items = jsonData[date] || byData?.[date] || [];
          return { date, shows: extractSchedule(items) };
        } catch {
          return { date, shows: [] };
        }
      })
    );
    const response = {};
    results.forEach((r) => {
      response[r.date] = r.shows;
    });
    return response;
  })
);
router.get(
  "/schedule/next/:id",
  handler_default(async (c) => {
    const id = c.req.param("id");
    if (!id) throw new validationError("id is required");
    const data = await getHtml(`/ajax/schedule?animeId=${encodeURIComponent(animeNumId(id))}`);
    if (!data.success || !data.data) {
      throw new validationError(data.message || "make sure id is correct");
    }
    const json = JSON.parse(data.data);
    const response = extractNextEpisodeSchedule(json);
    if (!response) throw new validationError("no upcoming episode found for this anime");
    return response;
  })
);
router.get(
  "/anime/:id",
  handler_default(async (c) => {
    const id = c.req.param("id");
    const result = await getHtml(`/${id}`);
    if (!result.success || !result.data) {
      throw new validationError(
        result.message || "Failed to fetch detail page",
        "maybe id is incorrect : " + id
      );
    }
    return extractDetailpage(result.data);
  })
);
router.get(
  "/animes/:query/:category?",
  handler_default(async (c) => {
    const query = c.req.param("query")?.toLowerCase() || "";
    if (!LIST_QUERIES.includes(query)) {
      throw new validationError("invalid query", { validateQueries: LIST_QUERIES });
    }
    let category = c.req.param("category") || null;
    const page = c.req.query("page") || "1";
    if ((query === "genre" || query === "producer") && !category) {
      throw new validationError(`category is require for query ${query}`);
    }
    if (query !== "genre" && query !== "producer" && query !== "az-list" && category) {
      category = null;
    }
    const normalized = category && category.replaceAll(" ", "-").toLowerCase();
    const endpoint = category ? `/${query}/${normalized}?page=${page}` : `/${query}?page=${page}`;
    const result = await getHtml(endpoint);
    if (!result.success || !result.data) {
      throw new validationError(result.message || "make sure given endpoint is correct");
    }
    const response = extractListPage(result.data);
    if (response.response.length < 1) throw new NotFoundError();
    return response;
  })
);
router.get(
  "/search",
  handler_default(async (c) => {
    const keyword = c.req.query("keyword") || null;
    const page = c.req.query("page") || "1";
    if (!keyword) throw new validationError("query is required");
    const noSpaceKeyword = keyword.trim().toLowerCase().replace(/\s+/g, "+");
    const result = await getHtml(`/search?keyword=${noSpaceKeyword}&page=${page}`);
    if (!result.success || !result.data) {
      throw new validationError(result.message || "make sure given endpoint is correct");
    }
    const response = extractListPage(result.data);
    if (response.response.length < 1) throw new NotFoundError("page not found");
    return response;
  })
);
router.get(
  "/filter/options",
  handler_default(async () => filter_default)
);
router.get(
  "/filter",
  handler_default(async (c) => {
    const {
      keyword = null,
      sort = null,
      genres = null,
      type = null,
      status = null,
      rated = null,
      score = null,
      season = null,
      language = null,
      start_date = null,
      end_date = null,
      page = "1"
    } = c.req.query();
    if (keyword) {
      const noSpaceKeyword = keyword.trim().replace(/\s+/g, "+");
      const pageNum = Number(page) || 1;
      const url = pageNum > 1 ? `/search?keyword=${encodeURIComponent(noSpaceKeyword)}&page=${pageNum}` : `/search?keyword=${encodeURIComponent(noSpaceKeyword)}`;
      const result2 = await getHtml(url);
      if (!result2.success || !result2.data) {
        throw new validationError(result2.message || "something went wrong will queries");
      }
      return extractListPage(result2.data);
    }
    const params = new URLSearchParams();
    if (sort && filter_default.sort.includes(sort)) params.set("sort", sort);
    if (type && filter_default.type.includes(type) && type !== "all") params.set("type", type);
    if (status && filter_default.status.includes(status) && status !== "all")
      params.set("status", status);
    if (rated && filter_default.rated.includes(rated) && rated !== "all") params.set("rated", rated);
    if (score && filter_default.score.includes(score) && score !== "all") params.set("score", score);
    if (season && filter_default.season.includes(season) && season !== "all")
      params.set("season", season);
    if (language && filter_default.language.includes(language) && language !== "all") {
      params.set("language", language);
    }
    if (genres) {
      const names = genres.split(",").map((g) => genreNames[g.trim().toLowerCase().replaceAll(" ", "-").replaceAll("_", "-")]).filter((n) => typeof n === "string");
      if (names.length > 0) params.set("genres", names.join(","));
    }
    const setDate = (value, prefix) => {
      const [y, m, d] = value.split("-").map(Number);
      if (!y || !m || !d) return;
      params.set(`${prefix}y`, String(y));
      params.set(`${prefix}m`, String(m));
      params.set(`${prefix}d`, String(d));
    };
    if (start_date) setDate(start_date, "s");
    if (end_date) setDate(end_date, "e");
    params.set("page", String(Number(page) || 1));
    const result = await getHtml(`/ajax/filter?${params.toString()}`);
    if (!result.success || !result.data) {
      throw new validationError(result.message || "something went wrong will queries");
    }
    return extractFilterResults(JSON.parse(result.data));
  })
);
router.get(
  "/suggestion",
  handler_default(async (c) => {
    const keyword = c.req.query("keyword") || null;
    if (!keyword) throw new validationError("query is required");
    const noSpaceKeyword = keyword.trim().replace(/\s+/g, "+");
    const result = await getHtml(`/ajax/search?keyword=${encodeURIComponent(noSpaceKeyword)}`);
    if (!result.success || !result.data) {
      throw new validationError(result.message || "suggestion not found");
    }
    return extractSuggestions(JSON.parse(result.data));
  })
);
router.get(
  "/characters/:id",
  handler_default(async (c) => {
    const id = c.req.param("id");
    if (!id) throw new validationError("id is required");
    const page = Number(c.req.query("page") || "1") || 1;
    return getCharacters(id, page);
  })
);
router.get(
  "/character/:id",
  handler_default(async (c) => {
    const id = c.req.param("id");
    if (!id) throw new validationError("id is required");
    const path = id.includes(":") || id.includes("/") ? `/${id.replace(":", "/")}` : `/character/${id}`;
    const result = await getHtml(path);
    if (!result.success || !result.data) {
      throw new validationError(result.message || "make sure given endpoint is correct");
    }
    return extractCharacterDetail(result.data);
  })
);
router.get(
  "/episodes/:id",
  handler_default(async (c) => {
    const id = c.req.param("id");
    if (!id) throw new validationError("id is required");
    return getEpisodes(id);
  })
);
router.get(
  "/servers/:episodeId",
  handler_default(async (c) => {
    const episodeId = c.req.param("episodeId");
    if (!episodeId) throw new validationError("episodeId is required");
    const type = (c.req.query("type") || "sub").toLowerCase();
    if (type !== "sub" && type !== "dub") throw new validationError("type must be sub or dub");
    return getServers(
      episodeId,
      type,
      c.req.query("ani") || null,
      c.req.query("mal") || null,
      c.req.query("fx") || null
    );
  })
);
router.get(
  "/genres",
  handler_default(async () => GENRES)
);
router.get(
  "/news",
  handler_default(async (c) => {
    const page = c.req.query("page") || "1";
    const endpoint = page === "1" ? "/news" : `/news?page=${page}`;
    const result = await getHtml(endpoint);
    if (!result.success || !result.data) {
      throw new validationError(result.message || "Failed to fetch news");
    }
    return extractNews(result.data);
  })
);
router.get(
  "/random",
  handler_default(async () => {
    const result = await getHtml("/home");
    if (!result.success || !result.data) {
      throw new validationError(result.message || "Failed to fetch homepage for random selection");
    }
    const $ = load8(result.data);
    const animes = [];
    $(".flw-item").each((_, el) => {
      const link = $(el).find(".film-name .dynamic-name").attr("href");
      const id = link?.split("/").pop();
      if (id) animes.push(id);
    });
    if (animes.length === 0) throw new validationError("No anime found");
    return { id: animes[Math.floor(Math.random() * animes.length)] };
  })
);
var routes_default = router;

// src/app.ts
var app = new Hono2();
var origins = config_default.origin.includes(",") ? config_default.origin.split(",").map((o) => o.trim()) : config_default.origin === "*" ? "*" : [config_default.origin];
app.use(
  cors({
    origin: origins,
    allowMethods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    allowHeaders: ["Content-Type", "Authorization", "X-Requested-With"],
    exposeHeaders: ["Content-Length", "X-Request-Id"],
    maxAge: 600,
    credentials: true
  })
);
if (!config_default.isProduction || config_default.enableLogging) {
  app.use("/api/v2/*", logger());
}
app.get(
  "/ping",
  (c) => c.json({
    status: "ok",
    timestamp: (/* @__PURE__ */ new Date()).toISOString(),
    environment: process.env.VERCEL || config_default.isVercel ? "vercel" : "self-hosted"
  })
);
app.get("/favicon.ico", (c) => c.body(null, 204));
app.route("/api/v2", routes_default);
app.onError((err, c) => {
  if (err instanceof AppError) {
    return fail(c, err.message, err.statusCode, err.details);
  }
  console.error("Unexpected Error:", err.message);
  if (!config_default.isProduction) {
    console.error("Stack:", err.stack);
  }
  return fail(c, "Internal server error", 500);
});
app.notFound((c) => fail(c, "Route not found", 404));
var app_default = app;

// src/vercel.ts
var vercel_default = getRequestListener(app_default.fetch);
export {
  vercel_default as default
};
