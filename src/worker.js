// V2 Main Cloudflare Worker entrypoint for "一句话猜番 Pro · 全能动漫猜番社"
// Features: 5 Game Modes, Global Daily 5-Round Challenge, Fast Admin Runtime Cache,
// CORS-safe Image & OGG Audio Proxies, AES-GCM Sealed Solo Tokens, Durable Object Rooms

import {
  DEFAULT_ADMIN_CONFIG,
  clearSessionCookie,
  createSessionCookie,
  hashPassword,
  renderAdminHtml,
  verifyPassword,
  verifySessionRequest,
} from "./admin.js";
import {
  DIFFICULTY_PRESETS,
  ERA_OPTIONS,
  FORMAT_OPTIONS,
  GAME_TYPES,
  POOL_PRESETS,
  RATING_OPTIONS,
  REGION_OPTIONS,
  SOURCE_OPTIONS,
  STUDIO_OPTIONS,
  TAG_OPTIONS,
  USER_COL_OPTIONS,
  attachChoices,
  checkGuess,
  enrichQuestion,
  generateDailyChallenge,
  generateQuestionBatch,
  generateRoomCode,
  getSubjectById,
  getTodayShanghaiInfo,
  previewSubjectForAdmin,
  searchAnimeSubjects,
  serializePublicQuestion,
  serializeRevealQuestion,
} from "./bangumi.js";
import { GameRoom } from "./room.js";
import { ensureT2SDict, getT2SStatus } from "./t2s.js";
import { renderHtml } from "./ui.js";

export { GameRoom };

// Short in-isolate read cache for admin runtime config (invalidated immediately on any /api/admin/* write)
let adminRuntimeCache = { data: null, expiresAt: 0 };

function invalidateAdminRuntimeCache() {
  adminRuntimeCache = { data: null, expiresAt: 0 };
}

async function getTokenAesKey(secret) {
  const keyBytes = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(String(secret || "bgm-guess-v2-fallback-key"))
  );
  return crypto.subtle.importKey("raw", keyBytes, { name: "AES-GCM" }, false, ["encrypt", "decrypt"]);
}

function bytesToBase64Url(bytes) {
  let bin = "";
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function base64UrlToBytes(str) {
  const padded = String(str || "").replace(/-/g, "+").replace(/_/g, "/");
  const bin = atob(padded);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

async function sealSoloQuestion(question, secret) {
  const snapshot = {
    id: question.id,
    kind: question.kind || "synopsis",
    difficulty: question.difficulty || "easy",
    scoreMultiplier: question.scoreMultiplier || 1,
    displayTitle: question.displayTitle,
    originalTitle: question.originalTitle,
    franchiseKey: question.franchiseKey,
    shortClue: question.shortClue,
    extraClue: question.extraClue,
    fullSummary: String(question.fullSummary || "").slice(0, 360),
    year: question.year,
    platform: question.platform,
    score: question.score,
    rank: question.rank,
    eps: question.eps,
    studio: question.studio,
    sourceHint: question.sourceHint,
    tags: (question.tags || []).slice(0, 4),
    coverUrl: question.coverUrl,
    coverMeta: question.coverMeta || null,
    maskedTitle: question.maskedTitle,
    bgmUrl: question.bgmUrl,
    aliases: (question.aliases || []).slice(0, 8),
    acceptedNormalized: (question.acceptedNormalized || []).slice(0, 18),
    audio: question.audio
      ? {
          relationLabel: question.audio.relationLabel,
          songTitle: question.audio.songTitle,
          safeSongHint: question.audio.safeSongHint,
          artist: question.audio.artist,
          ytMusicUrl: question.audio.ytMusicUrl,
          source: question.audio.source,
        }
      : null,
    emoji: question.emoji
      ? {
          icons: question.emoji.icons || [],
          bonusIcon: question.emoji.bonusIcon || "",
          explain: question.emoji.explain || "",
          isCurated: Boolean(question.emoji.isCurated),
        }
      : null,
    exp: Date.now() + 24 * 60 * 60 * 1000,
  };
  const key = await getTokenAesKey(secret);
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const plain = new TextEncoder().encode(JSON.stringify(snapshot));
  const cipher = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, plain));
  const combined = new Uint8Array(iv.length + cipher.length);
  combined.set(iv, 0);
  combined.set(cipher, iv.length);
  return "s2." + bytesToBase64Url(combined);
}

async function unsealSoloQuestion(token, secret) {
  const s = String(token || "");
  if (!s.startsWith("s2.") && !s.startsWith("s1.")) return null;
  try {
    const raw = base64UrlToBytes(s.slice(3));
    if (raw.length < 28) return null;
    const iv = raw.slice(0, 12);
    const cipher = raw.slice(12);
    const key = await getTokenAesKey(secret);
    const plainBuf = await crypto.subtle.decrypt({ name: "AES-GCM", iv }, key, cipher);
    const parsed = JSON.parse(new TextDecoder().decode(plainBuf));
    if (!parsed || !parsed.id || (parsed.exp && Date.now() > parsed.exp)) return null;
    return parsed;
  } catch {
    return null;
  }
}

async function resolveSoloToken(token, env) {
  return unsealSoloQuestion(token, env.SESSION_SECRET);
}

function jsonResponse(data, status = 200, extraHeaders = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
      ...extraHeaders,
    },
  });
}

function isAllowedImageUrl(rawUrl) {
  try {
    const u = new URL(rawUrl);
    if (u.protocol !== "https:") return false;
    return u.hostname === "lain.bgm.tv" || u.hostname === "api.bgm.tv" || u.hostname === "s4.anilist.co";
  } catch {
    return false;
  }
}

function isAllowedAudioUrl(rawUrl) {
  try {
    const u = new URL(rawUrl);
    if (u.protocol !== "https:") return false;
    return u.hostname === "a.animethemes.moe" && u.pathname.toLowerCase().endsWith(".ogg");
  } catch {
    return false;
  }
}

async function getAdminRuntime(env) {
  const now = Date.now();
  if (adminRuntimeCache.data && now < adminRuntimeCache.expiresAt) {
    return adminRuntimeCache.data;
  }
  try {
    const stub = env.GAME_ROOM.getByName("__ADMIN_CONTROL__");
    const resp = await stub.fetch("https://admin.internal/__admin/runtime");
    if (resp.ok) {
      const data = await resp.json();
      adminRuntimeCache = { data, expiresAt: now + 12_000 };
      return data;
    }
  } catch {}
  return {
    config: { ...DEFAULT_ADMIN_CONFIG },
    blacklistIds: [],
    curatedIds: [],
    overrides: {},
  };
}

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    const path = url.pathname;

    try {
      // 0. Admin Dashboard & Admin APIs
      if (request.method === "GET" && (path === "/admin" || path === "/admin/")) {
        const isAuthed = await verifySessionRequest(request, env.SESSION_SECRET);
        return new Response(renderAdminHtml(isAuthed), {
          headers: {
            "Content-Type": "text/html; charset=utf-8",
            "Cache-Control": "no-store",
          },
        });
      }

      if (request.method === "POST" && path === "/api/admin/login") {
        const body = await request.json().catch(() => ({}));
        const adminStub = env.GAME_ROOM.getByName("__ADMIN_CONTROL__");
        const fullResp = await adminStub.fetch("https://admin.internal/__admin/full");
        const full = fullResp.ok ? await fullResp.json() : { auth: null };
        const ok = await verifyPassword(body.password, full.auth, env.ADMIN_SECRET);
        if (!ok) return jsonResponse({ error: "管理员密码错误" }, 401);
        if (!env.SESSION_SECRET) return jsonResponse({ error: "服务端未配置 SESSION_SECRET" }, 500);
        const cookie = await createSessionCookie(env.SESSION_SECRET);
        return jsonResponse({ ok: true }, 200, { "Set-Cookie": cookie });
      }

      if (request.method === "POST" && path === "/api/admin/logout") {
        return jsonResponse({ ok: true }, 200, { "Set-Cookie": clearSessionCookie() });
      }

      if (path.startsWith("/api/admin/")) {
        const authed = await verifySessionRequest(request, env.SESSION_SECRET);
        if (!authed) return jsonResponse({ error: "未登录或会话已过期，请重新登录" }, 401);
        const adminStub = env.GAME_ROOM.getByName("__ADMIN_CONTROL__");

        if (request.method === "GET" && path === "/api/admin/overview") {
          await ensureT2SDict();
          const fullResp = await adminStub.fetch("https://admin.internal/__admin/full");
          const full = await fullResp.json();
          const { auth: _ignored, ...safeFull } = full;
          return jsonResponse({ ...safeFull, t2s: getT2SStatus() });
        }

        if (request.method === "POST" && path === "/api/admin/config") {
          invalidateAdminRuntimeCache();
          const body = await request.json().catch(() => ({}));
          const resp = await adminStub.fetch("https://admin.internal/__admin/config", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(body),
          });
          return jsonResponse(await resp.json(), resp.status);
        }

        if (request.method === "POST" && path === "/api/admin/password") {
          const body = await request.json().catch(() => ({}));
          const newPwd = String(body.newPassword || "");
          if (newPwd.length < 6 || newPwd.length > 64) {
            return jsonResponse({ error: "新密码长度需在 6–64 位之间" }, 400);
          }
          const hashed = await hashPassword(newPwd);
          const resp = await adminStub.fetch("https://admin.internal/__admin/password", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(hashed),
          });
          return jsonResponse(await resp.json(), resp.status);
        }

        if (request.method === "POST" && path === "/api/admin/blacklist") {
          invalidateAdminRuntimeCache();
          const body = await request.json().catch(() => ({}));
          const resp = await adminStub.fetch("https://admin.internal/__admin/blacklist", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(body),
          });
          return jsonResponse(await resp.json(), resp.status);
        }

        const delBlMatch = path.match(/^\/api\/admin\/blacklist\/(\d+)$/);
        if (request.method === "DELETE" && delBlMatch) {
          invalidateAdminRuntimeCache();
          const resp = await adminStub.fetch(`https://admin.internal/__admin/blacklist/${delBlMatch[1]}`, {
            method: "DELETE",
          });
          return jsonResponse(await resp.json(), resp.status);
        }

        if (request.method === "POST" && path === "/api/admin/curated") {
          invalidateAdminRuntimeCache();
          const body = await request.json().catch(() => ({}));
          const resp = await adminStub.fetch("https://admin.internal/__admin/curated", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(body),
          });
          return jsonResponse(await resp.json(), resp.status);
        }

        if (request.method === "POST" && path === "/api/admin/curated/import") {
          invalidateAdminRuntimeCache();
          const body = await request.json().catch(() => ({}));
          const resp = await adminStub.fetch("https://admin.internal/__admin/curated/import", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(body),
          });
          return jsonResponse(await resp.json(), resp.status);
        }

        const delCurMatch = path.match(/^\/api\/admin\/curated\/(\d+)$/);
        if (request.method === "DELETE" && delCurMatch) {
          invalidateAdminRuntimeCache();
          const resp = await adminStub.fetch(`https://admin.internal/__admin/curated/${delCurMatch[1]}`, {
            method: "DELETE",
          });
          return jsonResponse(await resp.json(), resp.status);
        }

        if (request.method === "GET" && path === "/api/admin/preview") {
          const id = url.searchParams.get("id") || "";
          const preview = await previewSubjectForAdmin(id);
          return jsonResponse(preview);
        }

        const closeRoomMatch = path.match(/^\/api\/admin\/rooms\/([A-Za-z0-9]{4,10})\/close$/);
        if (request.method === "POST" && closeRoomMatch) {
          const code = closeRoomMatch[1].toUpperCase();
          const roomStub = env.GAME_ROOM.getByName(code);
          await roomStub.fetch(`https://room.internal/force-close?code=${code}`, { method: "POST" }).catch(() => {});
          await adminStub.fetch("https://admin.internal/__admin/room-event", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ action: "remove", code }),
          });
          return jsonResponse({ ok: true, code });
        }

        return jsonResponse({ error: "Not Found" }, 404);
      }

      // 1. HTML SPA Entrypoints (/, /daily, /room/ABCDEF)
      if (request.method === "GET" && (path === "/" || path === "/daily" || /^\/room\/[A-Za-z0-9]{4,10}\/?$/.test(path))) {
        const adminRuntime = await getAdminRuntime(env);
        const cfg = adminRuntime.config || DEFAULT_ADMIN_CONFIG;
        const curatedCount = Array.isArray(adminRuntime.curatedIds) ? adminRuntime.curatedIds.length : 0;

        const roomMatch = path.match(/^\/room\/([A-Za-z0-9]{4,10})\/?$/);
        const initialRoom = roomMatch ? roomMatch[1].toUpperCase() : (url.searchParams.get("room") || "").toUpperCase();
        const initialChallenge = url.searchParams.get("q") || "";
        const initialView = path === "/daily" ? "daily" : "";
        const initialDifficulty = DIFFICULTY_PRESETS[url.searchParams.get("diff")]
          ? url.searchParams.get("diff")
          : cfg.defaultDifficulty || "easy";
        const initialGameType = GAME_TYPES[url.searchParams.get("type")]
          ? url.searchParams.get("type")
          : cfg.defaultGameType || "synopsis";

        const pools = Object.values(POOL_PRESETS)
          .filter((p) => p.id !== "curated" || curatedCount > 0)
          .map(({ id, label, desc }) => ({
            id,
            label: id === "curated" ? `${label}（${curatedCount}部）` : label,
            desc,
          }));

        const dailyMeta = getTodayShanghaiInfo();

        return new Response(
          renderHtml({
            version: "v2",
            siteTitle: cfg.siteTitle || "一句话猜番 Pro",
            announcement: cfg.announcement || "",
            allowRoomCreate: cfg.allowRoomCreate !== false,
            dailyMeta,
            defaults: {
              gameType: cfg.defaultGameType || "synopsis",
              difficulty: cfg.defaultDifficulty || "easy",
              answerMode: cfg.defaultAnswerMode === "input" ? "input" : "choice",
            },
            initialView,
            initialRoom,
            initialChallenge,
            initialDifficulty,
            initialGameType,
            gameTypes: Object.values(GAME_TYPES),
            difficulties: Object.values(DIFFICULTY_PRESETS).map(({ id, label, shortLabel, desc, scoreMultiplier }) => ({
              id,
              label,
              shortLabel,
              desc,
              scoreMultiplier,
            })),
            pools,
            tags: TAG_OPTIONS,
            eras: ERA_OPTIONS,
            formats: FORMAT_OPTIONS,
            sources: SOURCE_OPTIONS,
            regions: REGION_OPTIONS,
            studios: STUDIO_OPTIONS,
            ratings: RATING_OPTIONS,
            userColTypes: USER_COL_OPTIONS,
          }),
          {
            headers: {
              "Content-Type": "text/html; charset=utf-8",
              "Cache-Control": "no-cache",
            },
          }
        );
      }

      // 2. Health check
      if (request.method === "GET" && path === "/api/health") {
        await ensureT2SDict();
        return jsonResponse({
          ok: true,
          service: "bgm-guess-anime-v2",
          version: "4.0",
          modes: Object.keys(GAME_TYPES),
          daily: getTodayShanghaiInfo(),
          t2s: getT2SStatus(),
          ts: Date.now(),
        });
      }

      // 3. Safe CORS-enabled Bangumi/AniList Image Proxy (supports Canvas pixelation without taint!)
      if (request.method === "GET" && path === "/api/img") {
        const target = url.searchParams.get("url") || "";
        if (!isAllowedImageUrl(target)) {
          return new Response("Forbidden image host", { status: 403 });
        }
        const imgResp = await fetch(target, {
          headers: {
            "User-Agent": "antigravity/bgm-guess-anime-v2 (https://github.com/bangumi/api)",
            Referer: "https://bgm.tv/",
          },
          cf: { cacheTtl: 86400, cacheEverything: true },
        });
        if (!imgResp.ok) {
          return new Response("Image upstream error", { status: 502 });
        }
        const headers = new Headers();
        headers.set("Content-Type", imgResp.headers.get("Content-Type") || "image/jpeg");
        headers.set("Cache-Control", "public, max-age=86400");
        headers.set("Access-Control-Allow-Origin", "*");
        return new Response(imgResp.body, { status: 200, headers });
      }

      // 3b. Safe AnimeThemes.moe OGG Audio CORS Proxy (enables WASM Ogg-Opus decoding on iPad/iOS Safari)
      if (request.method === "GET" && path === "/api/audio") {
        const target = url.searchParams.get("url") || "";
        if (!isAllowedAudioUrl(target)) {
          return new Response("Forbidden audio host", { status: 403 });
        }
        const upstreamHeaders = { "User-Agent": "bgm-guess-anime-v2/4.0" };
        const rangeHdr = request.headers.get("Range");
        if (rangeHdr) upstreamHeaders.Range = rangeHdr;
        const audioResp = await fetch(target, {
          headers: upstreamHeaders,
          cf: { cacheTtl: 86400, cacheEverything: true },
        });
        if (!audioResp.ok && audioResp.status !== 206) {
          return new Response("Audio upstream error", { status: 502 });
        }
        const headers = new Headers();
        headers.set("Content-Type", audioResp.headers.get("Content-Type") || "audio/ogg");
        headers.set("Cache-Control", "public, max-age=86400");
        headers.set("Access-Control-Allow-Origin", "*");
        const cr = audioResp.headers.get("Content-Range");
        if (cr) headers.set("Content-Range", cr);
        const ar = audioResp.headers.get("Accept-Ranges");
        if (ar) headers.set("Accept-Ranges", ar);
        return new Response(audioResp.body, { status: audioResp.status, headers });
      }

      // 4. Live Bangumi anime title search (autocomplete)
      if (request.method === "GET" && path === "/api/search") {
        const q = (url.searchParams.get("q") || "").trim();
        if (!q || q.length > 60) return jsonResponse({ items: [] });
        const items = await searchAnimeSubjects(q, 8);
        return jsonResponse({ items }, 200, { "Cache-Control": "public, max-age=600" });
      }

      // 4b. V2 Global Daily 5-Round Challenge (deterministic per UTC+8 date)
      if (request.method === "GET" && path === "/api/daily") {
        const adminRuntime = await getAdminRuntime(env);
        const bundle = await generateDailyChallenge(adminRuntime);
        const sealedRounds = await Promise.all(
          bundle.questions.map(async (q, idx) => {
            const pub = serializePublicQuestion(q, 0, true);
            const safeChoices = (pub.choices || []).map((c, cIdx) => ({
              cid: `d${idx}_${cIdx}`,
              title: c.title,
              originalTitle: c.originalTitle,
              year: c.year,
            }));
            const qToken = await sealSoloQuestion(q, env.SESSION_SECRET);
            return {
              roundIndex: idx,
              qToken,
              kind: q.kind || "synopsis",
              difficulty: q.difficulty || "normal",
              scoreMultiplier: q.scoreMultiplier || 1,
              shortClue: pub.shortClue,
              audio: pub.audio,
              emoji: pub.emoji,
              cover: pub.cover,
              choices: safeChoices,
              mode: "choice",
            };
          })
        );
        return jsonResponse({
          dateKey: bundle.dateKey,
          dayNumber: bundle.dayNumber,
          totalRounds: sealedRounds.length,
          rounds: sealedRounds,
        });
      }

      // 5. Single-player: fetch a new question (or shared ?subjectId= challenge)
      if (request.method === "GET" && path === "/api/single/question") {
        await ensureT2SDict();
        const adminRuntime = await getAdminRuntime(env);
        const gameType = GAME_TYPES[url.searchParams.get("gameType")]
          ? url.searchParams.get("gameType")
          : "synopsis";
        const difficulty = DIFFICULTY_PRESETS[url.searchParams.get("difficulty")]
          ? url.searchParams.get("difficulty")
          : "easy";
        const pool = url.searchParams.get("pool") || "popular";
        const tag = url.searchParams.get("tag") || "";
        const customTag = url.searchParams.get("customTag") || "";
        const era = url.searchParams.get("era") || "";
        const format = url.searchParams.get("format") || "";
        const source = url.searchParams.get("source") || "";
        const region = url.searchParams.get("region") || "";
        const studio = url.searchParams.get("studio") || "";
        const minRating = url.searchParams.get("minRating") || "";
        const username = url.searchParams.get("username") || "";
        const userColType = url.searchParams.get("userColType") || "2";
        const mode = url.searchParams.get("mode") === "input" ? "input" : "choice";
        const subjectIdParam = url.searchParams.get("subjectId");
        const excludeIds = (url.searchParams.get("exclude") || "")
          .split(",")
          .map((x) => Number(x))
          .filter((x) => Number.isInteger(x) && x > 0);
        const excludeFranchises = (url.searchParams.get("excludeTitles") || "")
          .split("|")
          .map((s) => s.trim())
          .filter(Boolean)
          .slice(0, 30);
        const excludeToken = url.searchParams.get("excludeToken") || "";
        if (excludeToken) {
          const activeQ = await resolveSoloToken(excludeToken, env);
          if (activeQ) {
            if (activeQ.id) excludeIds.push(Number(activeQ.id));
            if (activeQ.franchiseKey) excludeFranchises.push(activeQ.franchiseKey);
            else if (activeQ.displayTitle) excludeFranchises.push(activeQ.displayTitle);
          }
        }
        const avoidChoiceTitles = (url.searchParams.get("avoidTitles") || "")
          .split("|")
          .map((s) => s.trim())
          .filter(Boolean)
          .slice(0, 24);

        let question = null;
        if (subjectIdParam) {
          const raw = await getSubjectById(subjectIdParam);
          const targetKind = ["bgm", "emoji", "cover"].includes(gameType) ? gameType : "synopsis";
          question = await enrichQuestion(raw, difficulty, targetKind, adminRuntime);
          if (!question) {
            return jsonResponse(
              { error: targetKind === "bgm" ? "该番剧暂未找到可用的原版 OP/ED 音轨" : "该番剧缺少可用于猜题的资料" },
              400
            );
          }
          if (mode === "choice") {
            const distractors = await generateQuestionBatch({
              pool: "popular",
              difficulty,
              gameType: "synopsis",
              count: 6,
              excludeIds: [question.id],
              includeChoices: false,
              adminRuntime,
            });
            question = attachChoices(question, [question, ...distractors]);
          }
        } else {
          const batch = await generateQuestionBatch({
            gameType,
            difficulty,
            pool,
            tag,
            customTag,
            era,
            format,
            source,
            region,
            studio,
            minRating,
            username,
            userColType,
            count: 1,
            excludeIds,
            excludeFranchises,
            avoidChoiceTitles,
            includeChoices: mode === "choice",
            adminRuntime,
          });
          question = batch[0];
        }

        ctx.waitUntil(
          env.GAME_ROOM.getByName("__ADMIN_CONTROL__")
            .fetch("https://admin.internal/__admin/stat-solo", { method: "POST" })
            .catch(() => {})
        );

        const pub = serializePublicQuestion(question, 0, mode === "choice");
        const safeChoices = pub.choices
          ? pub.choices.map((c, idx) => ({
              cid: `c${idx}`,
              title: c.title,
              originalTitle: c.originalTitle,
              year: c.year,
            }))
          : undefined;

        const qToken = await sealSoloQuestion(question, env.SESSION_SECRET);
        return jsonResponse({
          qToken,
          kind: question.kind || "synopsis",
          difficulty,
          scoreMultiplier: question.scoreMultiplier || 1,
          shortClue: pub.shortClue,
          audio: pub.audio,
          emoji: pub.emoji,
          cover: pub.cover,
          choices: safeChoices,
          mode,
        });
      }

      // 6. Single-player & Daily: unlock progressive hint — instant local decrypt, 0 upstream calls
      if ((request.method === "GET" || request.method === "POST") && path === "/api/single/hint") {
        let qToken = "";
        let level = 1;
        if (request.method === "POST") {
          const body = await request.json().catch(() => ({}));
          qToken = body.qToken || "";
          level = Math.max(1, Math.min(3, Number(body.level) || 1));
        } else {
          qToken = url.searchParams.get("qToken") || "";
          level = Math.max(1, Math.min(3, Number(url.searchParams.get("level")) || 1));
        }
        const question = await resolveSoloToken(qToken, env);
        if (!question) return jsonResponse({ error: "题目令牌已过期，请点击下一题" }, 400);
        const pub = serializePublicQuestion(question, level, false);
        return jsonResponse({ hintLevel: level, hints: pub.hints, cover: pub.cover });
      }

      // 7. Single-player & Daily: check guess — instant local decrypt, 0 upstream calls
      if (request.method === "POST" && path === "/api/single/guess") {
        const body = await request.json().catch(() => ({}));
        const question = await resolveSoloToken(body.qToken, env);
        if (!question) return jsonResponse({ error: "题目令牌已过期，请点击下一题" }, 400);
        await ensureT2SDict();
        const correct = checkGuess(question, {
          guessText: body.text || "",
          guessSubjectId: body.subjectId || null,
          guessTitle: body.title || "",
        });
        const reveal = correct || Boolean(body.revealOnWrong) ? serializeRevealQuestion(question) : null;
        return jsonResponse({ correct, reveal });
      }

      // 8. Single-player & Daily: reveal / skip — instant local decrypt, 0 upstream calls
      if (request.method === "POST" && path === "/api/single/reveal") {
        const body = await request.json().catch(() => ({}));
        const question = await resolveSoloToken(body.qToken, env);
        if (!question) return jsonResponse({ error: "题目令牌已过期，请点击下一题" }, 400);
        return jsonResponse({ reveal: serializeRevealQuestion(question) });
      }

      // 9. Multiplayer: create room
      if (request.method === "POST" && path === "/api/rooms") {
        const adminRuntime = await getAdminRuntime(env);
        const cfg = adminRuntime.config || DEFAULT_ADMIN_CONFIG;
        if (cfg.allowRoomCreate === false) {
          const isAdmin = await verifySessionRequest(request, env.SESSION_SECRET);
          if (!isAdmin) {
            return jsonResponse(
              { error: "管理员已开启团建控场模式，仅限管理员创建新房间，请通过邀请链接或房间码加入" },
              403
            );
          }
        }
        const body = await request.json().catch(() => ({}));
        const code = generateRoomCode(6);
        const stub = env.GAME_ROOM.getByName(code);
        const defaultSettings = {
          gameType: cfg.defaultGameType || "mixed",
          difficulty: cfg.defaultDifficulty || "easy",
          answerMode: cfg.defaultAnswerMode === "input" ? "input" : "choice",
          ...(body.settings || {}),
        };
        const initResp = await stub.fetch(`https://room.internal/init?code=${code}`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ settings: defaultSettings }),
        });
        const initData = await initResp.json();
        return jsonResponse({
          code,
          shareUrl: `${url.origin}/room/${code}`,
          ...initData,
        });
      }

      // 10. Multiplayer: room info preview
      const roomInfoMatch = path.match(/^\/api\/rooms\/([A-Za-z0-9]{4,10})$/);
      if (request.method === "GET" && roomInfoMatch) {
        const code = roomInfoMatch[1].toUpperCase();
        const stub = env.GAME_ROOM.getByName(code);
        const infoResp = await stub.fetch(`https://room.internal/info?code=${code}`);
        const infoData = await infoResp.json();
        return jsonResponse(infoData, infoResp.status);
      }

      // 11. Multiplayer: WebSocket connection
      const roomWsMatch = path.match(/^\/api\/rooms\/([A-Za-z0-9]{4,10})\/ws$/);
      if (request.method === "GET" && roomWsMatch) {
        if (request.headers.get("Upgrade")?.toLowerCase() !== "websocket") {
          return new Response("Expected WebSocket Upgrade", { status: 426 });
        }
        const code = roomWsMatch[1].toUpperCase();
        const stub = env.GAME_ROOM.getByName(code);
        const forwardUrl = new URL(request.url);
        forwardUrl.searchParams.set("code", code);
        return stub.fetch(new Request(forwardUrl.toString(), request));
      }

      return new Response("Not Found", { status: 404 });
    } catch (err) {
      console.error(
        JSON.stringify({
          message: "worker_v2_error",
          method: request.method,
          path,
          error: err instanceof Error ? err.message : String(err),
        })
      );
      return jsonResponse(
        { error: err instanceof Error ? err.message : "服务器开小差了，请稍后重试" },
        500
      );
    }
  },
};
