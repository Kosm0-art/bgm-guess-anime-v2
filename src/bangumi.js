// V2 Bangumi API v0 client, 5-mode question builder (Synopsis / BGM / Emoji / Blurred Cover / Mixed),
// Deterministic Global Daily Challenge generator, smart era-matched distractors, and batch AnimeThemes pre-warming

import { hasCuratedEmoji, resolveAnimeEmoji } from "./emoji.js";
import { ensureT2SDict, toSimplifiedSync } from "./t2s.js";
import { BGM_CLIP_SECONDS, hasKnownTheme, prewarmKnownThemesBatch, resolveAnimeAudio } from "./ytmusic.js";

const BGM_API_BASE = "https://api.bgm.tv";
const BGM_USER_AGENT = "antigravity/bgm-guess-anime-v2 (https://github.com/bangumi/api)";

export const GAME_TYPES = {
  synopsis: {
    id: "synopsis",
    label: "📖 看简介猜番",
    desc: "根据无剧透简体中文剧情简介猜动画",
  },
  bgm: {
    id: "bgm",
    label: "🎵 听 BGM 猜番",
    desc: "直连 AnimeThemes.moe 原版 90 秒 TV 动画 OP·ED 音频库，听曲猜番名",
  },
  emoji: {
    id: "emoji",
    label: "🧩 看 Emoji 猜番",
    desc: "根据 155+ 精妙 Emoji 表情组合脑洞猜番剧，支持三档难度与表情解读",
  },
  cover: {
    id: "cover",
    label: "🖼️ 看图猜番",
    desc: "Canvas 像素马赛克渐清封面挑战！越早猜出得分越高，线索逐步去码",
  },
  mixed: {
    id: "mixed",
    label: "🎲 混合派对",
    desc: "简介 + BGM + Emoji + 看图 四种玩法随机轮番上阵，团建最嗨",
  },
};

export const DIFFICULTY_PRESETS = {
  easy: {
    id: "easy",
    label: "简单（热门出圈 · 宽松线索）",
    shortLabel: "🟢 简单",
    desc: "大众出圈热门番；简介1句 / BGM 30秒 / 5–6表情 / 轻度马赛克",
    maxSentences: 1,
    minLen: 24,
    maxLen: 90,
    extraMaxLen: 96,
    scoreMultiplier: 1.0,
    offsetMin: 0,
    offsetMax: 200,
    rankMax: 1100,
    coverBlock: 11,
    coverZoom: 1.05,
  },
  normal: {
    id: "normal",
    label: "普通（口碑进阶 · ×1.25分）",
    shortLabel: "🟡 普通",
    desc: "口碑进阶佳作；简介2句 / BGM 22秒 / 4表情 / 中度像素裁切",
    maxSentences: 2,
    minLen: 70,
    maxLen: 165,
    extraMaxLen: 110,
    scoreMultiplier: 1.25,
    offsetMin: 40,
    offsetMax: 360,
    rankMax: 2400,
    coverBlock: 18,
    coverZoom: 1.32,
  },
  hard: {
    id: "hard",
    label: "困难（硬核挑战 · ×1.5分）",
    shortLabel: "🔴 困难",
    desc: "深度宝藏番剧；长简介 / ED 15秒 / 3极简表情 / 重度像素局部特写",
    maxSentences: 3,
    minLen: 115,
    maxLen: 235,
    extraMaxLen: 120,
    scoreMultiplier: 1.5,
    offsetMin: 120,
    offsetMax: 640,
    rankMax: 4800,
    coverBlock: 25,
    coverZoom: 1.65,
  },
};

export const POOL_PRESETS = {
  curated: {
    id: "curated",
    label: "⭐ 管理员精选专场",
    desc: "由管理员精心挑选与定制的团建专属题库",
    sort: "heat",
    maxOffset: 0,
    filter: { type: [2], nsfw: false },
  },
  popular: {
    id: "popular",
    label: "🔥 全站综合题库",
    desc: "按难度自动匹配全站热门度区间",
    sort: "heat",
    maxOffset: 160,
    filter: { type: [2], nsfw: false, rank: [">=1", "<=1500"] },
  },
  top: {
    id: "top",
    label: "🏆 Top 300 经典神作",
    desc: "Bangumi 全站高分排名前 320 殿堂神作",
    sort: "rank",
    maxOffset: 240,
    filter: { type: [2], nsfw: false, rank: [">=1", "<=320"] },
  },
  new2024: {
    id: "new2024",
    label: "🆕 2024–2026 当季最新",
    desc: "近两年最新热门新番与话题霸权",
    sort: "heat",
    maxOffset: 120,
    filter: { type: [2], nsfw: false, air_date: [">=2024-01-01"] },
  },
  recent: {
    id: "recent",
    label: "✨ 2018+ 近年热门",
    desc: "2018 年至今热门动画，年轻群聊必玩",
    sort: "heat",
    maxOffset: 160,
    filter: { type: [2], nsfw: false, air_date: [">=2018-01-01"], rank: [">=1", "<=3000"] },
  },
  golden2010: {
    id: "golden2010",
    label: "🌟 2010–2017 黄金年代",
    desc: "命运石之门、小圆、巨人、刀剑等黄金十年",
    sort: "heat",
    maxOffset: 200,
    filter: { type: [2], nsfw: false, air_date: [">=2010-01-01", "<=2017-12-31"], rank: [">=1", "<=2800"] },
  },
  classic: {
    id: "classic",
    label: "📼 2000–2009 怀旧经典",
    desc: "千禧年代经典神作回忆杀",
    sort: "heat",
    maxOffset: 200,
    filter: { type: [2], nsfw: false, air_date: [">=2000-01-01", "<=2009-12-31"], rank: [">=1", "<=3000"] },
  },
  retro90: {
    id: "retro90",
    label: "📺 1999 以前古早神作",
    desc: "EVA、星际牛仔、灌篮高手、数码宝贝等童年经典",
    sort: "heat",
    maxOffset: 120,
    filter: { type: [2], nsfw: false, air_date: ["<=1999-12-31"] },
  },
  movie: {
    id: "movie",
    label: "🎬 剧场版动画电影",
    desc: "你的名字、千与千寻、声之形等院线大作",
    sort: "heat",
    maxOffset: 160,
    filter: { type: [2], nsfw: false, meta_tags: ["剧场版"] },
  },
  original: {
    id: "original",
    label: "💡 原创动画专场",
    desc: "无原作束缚的高口碑原创番剧",
    sort: "heat",
    maxOffset: 160,
    filter: { type: [2], nsfw: false, meta_tags: ["原创"] },
  },
  donghua: {
    id: "donghua",
    label: "🐉 国创 / 国漫专场",
    desc: "中国大陆热门口碑国创动画",
    sort: "heat",
    maxOffset: 120,
    filter: { type: [2], nsfw: false, meta_tags: ["中国"] },
  },
  western: {
    id: "western",
    label: "🌍 欧美动画专场",
    desc: "双城之战、瑞克和莫蒂、猫和老鼠等欧美佳作",
    sort: "heat",
    maxOffset: 120,
    filter: { type: [2], nsfw: false, meta_tags: ["欧美"] },
  },
};

export const TAG_OPTIONS = [
  "科幻",
  "悬疑",
  "恋爱",
  "搞笑",
  "校园",
  "奇幻",
  "治愈",
  "战斗",
  "日常",
  "催泪",
  "青春",
  "热血",
  "异世界",
  "冒险",
  "推理",
  "音乐",
  "乐队",
  "偶像",
  "运动",
  "机战",
  "百合",
  "后宫",
  "纯爱",
  "美食",
  "职场",
  "历史",
  "黑暗",
  "猎奇",
  "赛博朋克",
  "萌",
  "泡面番",
];

export const ERA_OPTIONS = [
  { id: "", label: "不限年代" },
  { id: "2024+", label: "2024–2026 最新" },
  { id: "2020-2023", label: "2020–2023 近年" },
  { id: "2015-2019", label: "2015–2019 佳作" },
  { id: "2010-2014", label: "2010–2014 黄金" },
  { id: "2000-2009", label: "2000–2009 经典" },
  { id: "<=1999", label: "1999 以前古早" },
];

export const FORMAT_OPTIONS = [
  { id: "", label: "不限形式" },
  { id: "TV", label: "TV 番剧" },
  { id: "剧场版", label: "剧场版电影" },
  { id: "OVA", label: "OVA / OAD" },
  { id: "WEB", label: "WEB 网络动画" },
];

export const SOURCE_OPTIONS = [
  { id: "", label: "不限原作" },
  { id: "漫画改", label: "漫画改编" },
  { id: "小说改", label: "轻小说 / 小说改" },
  { id: "原创", label: "原创动画" },
  { id: "游戏改", label: "游戏改编" },
];

export const REGION_OPTIONS = [
  { id: "", label: "不限地区" },
  { id: "日本", label: "日本动画" },
  { id: "中国", label: "国创 / 国漫" },
  { id: "欧美", label: "欧美动画" },
];

export const STUDIO_OPTIONS = [
  { id: "", label: "不限制作公司" },
  { id: "京都动画", label: "京都动画（京阿尼）" },
  { id: "ufotable", label: "ufotable（飞碟社）" },
  { id: "MAPPA", label: "MAPPA" },
  { id: "WITSTUDIO", label: "WIT STUDIO（霸权社）" },
  { id: "CloverWorks", label: "CloverWorks" },
  { id: "A-1Pictures", label: "A-1 Pictures" },
  { id: "BONES", label: "BONES（骨头社）" },
  { id: "MADHOUSE", label: "MADHOUSE（疯房子）" },
  { id: "SHAFT", label: "SHAFT（新房）" },
  { id: "TRIGGER", label: "TRIGGER（扳机社）" },
  { id: "Production.I.G", label: "Production I.G" },
  { id: "SUNRISE", label: "SUNRISE（日升）" },
  { id: "动画工房", label: "动画工房" },
  { id: "P.A.WORKS", label: "P.A.WORKS" },
  { id: "J.C.STAFF", label: "J.C.STAFF（节操社）" },
  { id: "吉卜力", label: "吉卜力工作室" },
];

export const RATING_OPTIONS = [
  { id: "", label: "不限评分" },
  { id: "7.0", label: "★ 7.0+ 良作" },
  { id: "7.5", label: "★ 7.5+ 佳作" },
  { id: "8.0", label: "★ 8.0+ 神作" },
];

export const USER_COL_OPTIONS = [
  { id: "2", label: "看过" },
  { id: "3", label: "在看" },
  { id: "1", label: "想看" },
  { id: "all", label: "全部收藏" },
];

export function parseEraToAirDate(era) {
  const s = String(era || "").trim();
  if (!s) return null;
  if (s === "2024+") return [">=2024-01-01"];
  if (s === "<=1999") return ["<=1999-12-31"];
  const rangeMatch = s.match(/^(\d{4})\s*[-–~]\s*(\d{4})$/);
  if (rangeMatch) {
    const a = Number(rangeMatch[1]);
    const b = Number(rangeMatch[2]);
    if (a >= 1950 && b <= 2035 && a <= b) {
      return [`>=${a}-01-01`, `<=${b}-12-31`];
    }
  }
  const singleYear = s.match(/^(\d{4})$/);
  if (singleYear) {
    const y = Number(singleYear[1]);
    if (y >= 1950 && y <= 2035) {
      return [`>=${y}-01-01`, `<=${y}-12-31`];
    }
  }
  const gteMatch = s.match(/^>=(\d{4})$/);
  if (gteMatch) return [`>=${gteMatch[1]}-01-01`];
  const lteMatch = s.match(/^<=(\d{4})$/);
  if (lteMatch) return [`<=${lteMatch[1]}-12-31`];
  return null;
}

// 64 iconic Bangumi IDs verified in BOTH AnimeThemes & Hand-crafted Emoji Bank for reliable Daily Challenges
const DAILY_ICONIC_IDS = [
  400602, 328609, 329906, 386809, 245665, 294993, 321885, 248175,
  420628, 395378, 428735, 464376, 467461, 431767, 309311, 364450,
  302189, 277554, 240038, 325285, 207195, 333158, 315069, 240760,
  266301, 239816, 389756, 394623, 345251, 247990, 183878, 211567,
  214265, 203526, 326895, 389474, 395497, 349441, 292970, 331886,
  265, 10380, 1428, 9717, 876, 793, 253, 770,
  1773, 1424, 485, 1671, 909, 1851, 10440, 9912,
  10639, 27364, 247, 23686, 55770, 100444, 95225, 127563,
  140001, 160209, 79227, 37685, 54433, 135275, 84386, 158316,
  137722, 18635, 72941, 43558, 891, 3425, 975, 21032,
];

export function randInt(max) {
  if (max <= 1) return 0;
  const arr = new Uint32Array(1);
  crypto.getRandomValues(arr);
  return arr[0] % max;
}

export function shuffle(list) {
  const copy = [...list];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = randInt(i + 1);
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function makeSeededRng(seedStr) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < seedStr.length; i++) {
    h ^= seedStr.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  let state = h >>> 0;
  return function next() {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function seededShuffle(list, rng) {
  const copy = [...list];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function generateRoomCode(length = 6) {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const bytes = new Uint8Array(length);
  crypto.getRandomValues(bytes);
  let out = "";
  for (let i = 0; i < length; i++) {
    out += chars[bytes[i] % chars.length];
  }
  return out;
}

async function bgmFetch(path, options = {}, cacheTtlSec = 1800, timeoutMs = 9000) {
  const url = `${BGM_API_BASE}${path}`;
  const method = (options.method || "GET").toUpperCase();
  const bodyStr = options.body ? JSON.stringify(options.body) : "";

  let cacheKeyReq = null;
  if (cacheTtlSec > 0 && typeof caches !== "undefined" && caches.default) {
    const hashBuf = await crypto.subtle.digest(
      "SHA-256",
      new TextEncoder().encode(`${method}:${url}:${bodyStr}`)
    );
    const hashHex = Array.from(new Uint8Array(hashBuf))
      .map((b) => b.toString(16).padStart(2, "0"))
      .join("");
    cacheKeyReq = new Request(`https://cache.bgm-guess.internal/${hashHex}`, { method: "GET" });
    const cached = await caches.default.match(cacheKeyReq);
    if (cached) return cached.json();
  }

  const headers = {
    "User-Agent": BGM_USER_AGENT,
    Accept: "application/json",
  };
  if (bodyStr) headers["Content-Type"] = "application/json";

  const controller = new AbortController();
  const fetchTimer = setTimeout(() => controller.abort(), timeoutMs);
  let resp;
  try {
    resp = await fetch(url, { method, headers, body: bodyStr || undefined, signal: controller.signal });
  } finally {
    clearTimeout(fetchTimer);
  }
  if (!resp.ok) {
    const errText = await resp.text().catch(() => "");
    throw new Error(`Bangumi API ${resp.status}: ${errText.slice(0, 180)}`);
  }

  const data = await resp.json();
  if (cacheKeyReq && typeof caches !== "undefined" && caches.default) {
    await caches.default
      .put(
        cacheKeyReq,
        new Response(JSON.stringify(data), {
          headers: {
            "Content-Type": "application/json",
            "Cache-Control": `public, max-age=${cacheTtlSec}`,
          },
        })
      )
      .catch(() => {});
  }
  return data;
}

export async function getSubjectById(subjectId) {
  const id = Number(subjectId);
  if (!Number.isInteger(id) || id <= 0) throw new Error("无效的 Bangumi 条目 ID");
  return bgmFetch(`/v0/subjects/${id}`, { method: "GET" }, 86400);
}

export async function getSubjectCharacters(subjectId) {
  const id = Number(subjectId);
  if (!Number.isInteger(id) || id <= 0) return [];
  const data = await bgmFetch(`/v0/subjects/${id}/characters`, { method: "GET" }, 86400, 3200).catch(() => []);
  return Array.isArray(data) ? data : [];
}

export async function getSubjectRelations(subjectId) {
  const id = Number(subjectId);
  if (!Number.isInteger(id) || id <= 0) return [];
  const data = await bgmFetch(`/v0/subjects/${id}/subjects`, { method: "GET" }, 86400, 3200).catch(() => []);
  return Array.isArray(data) ? data : [];
}

export async function searchAnimeSubjects(keyword, limit = 8) {
  const q = String(keyword || "").trim();
  if (!q) return [];
  await ensureT2SDict();
  const data = await bgmFetch(
    `/v0/search/subjects?limit=${Math.min(limit, 15)}&offset=0`,
    {
      method: "POST",
      body: { keyword: q, sort: "match", filter: { type: [2], nsfw: false } },
    },
    1800
  );
  const items = Array.isArray(data?.data) ? data.data : [];
  return items.map((s) => ({
    id: s.id,
    name: s.name || "",
    name_cn: s.name_cn ? toSimplifiedSync(s.name_cn) : s.name || "",
    date: s.date || "",
    score: s.score ?? s.rating?.score ?? null,
    rank: s.rank ?? s.rating?.rank ?? null,
  }));
}

const EMERGENCY_SYNOPSIS_SUBJECTS = [
  { id: 328609, name: "ぼっち・ざ・ろっく！", name_cn: "孤独摇滚！", date: "2022-10-08", platform: "TV", rating: { score: 8.4, rank: 80 }, eps: 12, images: { large: "https://s4.anilist.co/file/anilistcdn/media/anime/cover/large/bx130003-HTDmeL4RGeG4.png" }, infobox: [{ key: "动画制作", value: "CloverWorks" }], tags: [{ name: "音乐" }, { name: "搞笑" }, { name: "日常" }], summary: "极度社恐的少女每天躲在壁橱里独自弹吉他，梦想有朝一日能在乐队里发光发亮。某天背着吉他走在公园里，她被正在寻找临时吉他手的鼓手拉去救场，从此开启了充满尖叫与成长的乐队日常。" },
  { id: 400602, name: "葬送のフリーレン", name_cn: "葬送的芙莉莲", date: "2023-09-29", platform: "TV", rating: { score: 8.6, rank: 30 }, eps: 28, images: { large: "https://s4.anilist.co/file/anilistcdn/media/anime/cover/large/bx154587-gQGtFNVvSfEY.jpg" }, infobox: [{ key: "动画制作", value: "MADHOUSE" }], tags: [{ name: "奇幻" }, { name: "治愈" }, { name: "冒险" }], summary: "打倒魔王凯旋后的勇者小队迎来了和平，寿命漫长的精灵魔法使在送别年迈离世的昔日同伴后，开始后悔当初没有多了解人类。于是她带着新收的弟子踏上前往灵魂安眠之地的漫长旅途。" },
  { id: 10380, name: "STEINS;GATE", name_cn: "命运石之门", date: "2011-04-05", platform: "TV", rating: { score: 8.8, rank: 10 }, eps: 24, images: { large: "https://s4.anilist.co/file/anilistcdn/media/anime/cover/large/bx9253-7pdcVzQSkPWt.jpg" }, infobox: [{ key: "动画制作", value: "WHITE FOX" }], tags: [{ name: "科幻" }, { name: "悬疑" }], summary: "自称疯狂科学家的中二大学生在秋叶原租下简陋社团，偶然发明出能向过去发送邮件的改装微波炉。随着他们不断改写历史，一个庞大的秘密组织盯上了实验室，伙伴接连陷入无法逃脱的悲剧循环。" },
  { id: 55770, name: "進撃の巨人", name_cn: "进击的巨人", date: "2013-04-06", platform: "TV", rating: { score: 8.2, rank: 120 }, eps: 25, images: { large: "https://s4.anilist.co/file/anilistcdn/media/anime/cover/large/bx16498-73IhOXpJZiMF.jpg" }, infobox: [{ key: "动画制作", value: "WIT STUDIO" }], tags: [{ name: "战斗" }, { name: "悬疑" }], summary: "人类为了躲避吞食人类的巨大怪物，建造了三重高达五十米的巨墙苟活百年。某天比城墙还要高大的怪物一脚踢破外门，失去家园与亲人的少年发誓要将这群怪物一个不留地驱逐出世界。" },
  { id: 1428, name: "鋼の錬金術師 FULLMETAL ALCHEMIST", name_cn: "钢之炼金术师 FULLMETAL ALCHEMIST", date: "2009-04-05", platform: "TV", rating: { score: 8.8, rank: 8 }, eps: 64, images: { large: "https://s4.anilist.co/file/anilistcdn/media/anime/cover/large/bx5114-KJTQz9AIm6Wk.jpg" }, infobox: [{ key: "动画制作", value: "BONES" }], tags: [{ name: "奇幻" }, { name: "战斗" }], summary: "年幼的兄弟因为过于思念去世的母亲而触犯禁忌秘术，哥哥失去左脚与右臂，弟弟失去整个身体被将灵魂固定在冰冷的铠甲之中。为了取回原本的身体，两人踏上了寻找传说秘宝的旅途。" },
  { id: 329906, name: "SPY×FAMILY", name_cn: "间谍过家家", date: "2022-04-09", platform: "TV", rating: { score: 7.7, rank: 400 }, eps: 12, images: { large: "https://s4.anilist.co/file/anilistcdn/media/anime/cover/large/bx140960-vN39AmOWrVB5.jpg" }, infobox: [{ key: "动画制作", value: "WIT STUDIO" }], tags: [{ name: "搞笑" }, { name: "日常" }], summary: "顶尖谍报员为潜入名门学园接近目标政要，奉命在一周内组建临时家庭。他领养的女孩竟能读懂他人心声，而假扮妻子的温柔白领暗地里却是冷酷杀手，三人互相隐瞒身份开启了爆笑同居生活。" },
  { id: 245665, name: "鬼滅の刃", name_cn: "鬼灭之刃", date: "2019-04-06", platform: "TV", rating: { score: 7.5, rank: 600 }, eps: 26, images: { large: "https://s4.anilist.co/file/anilistcdn/media/anime/cover/large/bx101922-PEn1CTc93blC.jpg" }, infobox: [{ key: "动画制作", value: "ufotable" }], tags: [{ name: "战斗" }, { name: "奇幻" }], summary: "靠卖炭维生的善良少年下山回家后，发现全家遭到食人恶鬼屠杀，唯一幸存的妹妹也异化为鬼。为了寻找让妹妹变回人类的方法并替家人复仇，他拜师习剑加入猎鬼组织踏上斩鬼之路。" },
  { id: 294993, name: "呪術廻戦", name_cn: "咒术回战", date: "2020-10-02", platform: "TV", rating: { score: 7.4, rank: 700 }, eps: 24, images: { large: "https://s4.anilist.co/file/anilistcdn/media/anime/cover/large/bx113415-bbBWj4pEFseh.jpg" }, infobox: [{ key: "动画制作", value: "MAPPA" }], tags: [{ name: "战斗" }, { name: "奇幻" }], summary: "拥有惊人身体素质的高中生为拯救陷入危机的社团前辈，情急之下吞下了封印着千年最强诅咒之王的手指。意外压制住邪恶灵魂的他被蒙眼白发教师带入神秘专门学校，开启了祓除诅咒的战斗。" },
  { id: 386809, name: "【推しの子】", name_cn: "我推的孩子", date: "2023-04-12", platform: "TV", rating: { score: 7.5, rank: 550 }, eps: 11, images: { large: "https://s4.anilist.co/file/anilistcdn/media/anime/cover/large/bx150672-2WWbh3WzeSUo.png" }, infobox: [{ key: "动画制作", value: "动画工房" }], tags: [{ name: "悬疑" }, { name: "剧情" }], summary: "乡下妇产科医生某天迎来自己狂热推崇的天才少女偶像秘密待产，却在分娩前夕遭人推下悬崖身亡。再次睁眼时，他竟转生成为了偶像生下的双胞胎之一，并在演艺圈光鲜亮丽的背后追查残酷真相。" },
  { id: 248175, name: "かぐや様は告らせたい", name_cn: "辉夜大小姐想让我告白", date: "2019-01-12", platform: "TV", rating: { score: 7.9, rank: 260 }, eps: 12, images: { large: "https://s4.anilist.co/file/anilistcdn/media/anime/cover/large/bx101921-VvdGQy1ZySYf.jpg" }, infobox: [{ key: "动画制作", value: "A-1 Pictures" }], tags: [{ name: "恋爱" }, { name: "搞笑" }, { name: "校园" }], summary: "在名门精英云集的学园学生会里，品学兼优的会长与财阀千金副会长明明彼此倾心，却都因为过高的自尊心坚信先告白就输了。两人每天围绕着如何逼迫对方主动表白，展开一场场荒诞又高能的恋爱头脑战。" },
  { id: 9717, name: "魔法少女まどか☆マギカ", name_cn: "魔法少女小圆", date: "2011-01-06", platform: "TV", rating: { score: 8.6, rank: 28 }, eps: 12, images: { large: "https://s4.anilist.co/file/anilistcdn/media/anime/cover/large/bx9756-dVgtq3F4wR4v.jpg" }, infobox: [{ key: "动画制作", value: "SHAFT" }], tags: [{ name: "奇幻" }, { name: "悬疑" }], summary: "平凡的初中女生在神秘白色生物的邀约下得知可以靠许下任何愿望来换取对抗魔女的力量，但冷峻的转校生却拼命阻止她签下契约。随着同伴接连遭遇绝望变故，甜美外表下令人战栗的契约真相逐渐浮出水面。" },
  { id: 183878, name: "ヴァイオレット・エヴァーガーデン", name_cn: "紫罗兰永恒花园", date: "2018-01-10", platform: "TV", rating: { score: 7.6, rank: 520 }, eps: 13, images: { large: "https://s4.anilist.co/file/anilistcdn/media/anime/cover/large/bx21827-ubqIWR2q2322.jpg" }, infobox: [{ key: "动画制作", value: "京都动画" }], tags: [{ name: "治愈" }, { name: "催泪" }], summary: "曾被当作战争兵器、失去双臂装上机械义手的少女在战后进入邮政公司成为代笔人偶。为了理解临别前最重要之人留下的那句遗言究竟意味着什么，她奔走各地为素不相识的人们代写书信，一点点学会人类的情感。" },
];

export async function fetchPoolCandidates({
  pool = "popular",
  tag = "",
  customTag = "",
  era = "",
  format = "",
  source = "",
  region = "",
  studio = "",
  minRating = "",
  username = "",
  userColType = "2",
  difficulty = "easy",
  count = 40,
  adminRuntime = null,
} = {}) {
  const diff = DIFFICULTY_PRESETS[difficulty] || DIFFICULTY_PRESETS.easy;
  const blacklistSet = new Set(
    Array.isArray(adminRuntime?.blacklistIds) ? adminRuntime.blacklistIds.map((x) => Number(x)) : []
  );
  const filterBlacklisted = (arr) => arr.filter((s) => s && s.id && !blacklistSet.has(Number(s.id)));

  if (pool === "curated") {
    const curatedIds = Array.isArray(adminRuntime?.curatedIds)
      ? adminRuntime.curatedIds.map((x) => Number(x)).filter((id) => Number.isInteger(id) && id > 0 && !blacklistSet.has(id))
      : [];
    if (curatedIds.length === 0) {
      throw new Error("管理员精选专场暂无题目，请管理员先到 /admin 添加精选番剧");
    }
    const pickedIds = shuffle(curatedIds).slice(0, Math.min(count, 24));
    const fetched = await Promise.all(pickedIds.map((id) => getSubjectById(id).catch(() => null)));
    const valid = filterBlacklisted(fetched);
    if (valid.length === 0) {
      throw new Error("管理员精选专场中的条目暂时无法加载，请稍后重试");
    }
    return valid;
  }

  const cleanUser = String(username || "").trim();
  if (cleanUser) {
    const colType = ["1", "2", "3"].includes(String(userColType)) ? String(userColType) : "";
    const typeQuery = colType ? `&type=${colType}` : "";
    const offset = randInt(3) * 30;
    let res = await bgmFetch(
      `/v0/users/${encodeURIComponent(cleanUser)}/collections?subject_type=2${typeQuery}&limit=50&offset=${offset}`,
      { method: "GET" },
      600
    ).catch(() => null);
    if (!res || !Array.isArray(res.data) || res.data.length < 6) {
      res = await bgmFetch(
        `/v0/users/${encodeURIComponent(cleanUser)}/collections?subject_type=2${typeQuery}&limit=50&offset=0`,
        { method: "GET" },
        600
      ).catch(() => null);
    }
    if ((!res || !Array.isArray(res.data) || res.data.length === 0) && colType) {
      res = await bgmFetch(
        `/v0/users/${encodeURIComponent(cleanUser)}/collections?subject_type=2&limit=50&offset=0`,
        { method: "GET" },
        600
      );
    }
    let items = filterBlacklisted(
      (res?.data || [])
        .map((entry) => entry?.subject)
        .filter((s) => s && s.id && (s.short_summary || s.summary || s.images))
    );
    if (items.length === 0) {
      throw new Error(`未找到用户「${cleanUser}」的公开动画收藏，请检查用户名`);
    }
    // Optional post-filter on user's collection if era or minRating specified
    const airRange = parseEraToAirDate(era);
    const minScoreNum = Number(minRating) || 0;
    if (airRange || minScoreNum > 0) {
      const filtered = items.filter((s) => {
        if (minScoreNum > 0 && Number(s.score || 0) < minScoreNum) return false;
        if (airRange && s.date) {
          for (const cond of airRange) {
            if (cond.startsWith(">=") && s.date < cond.slice(2)) return false;
            if (cond.startsWith("<=") && s.date > cond.slice(2)) return false;
          }
        }
        return true;
      });
      if (filtered.length >= 4) items = filtered;
    }
    const picked = shuffle(items).slice(0, Math.min(count, 24));
    const enriched = await Promise.all(picked.map((s) => getSubjectById(s.id).catch(() => s)));
    return filterBlacklisted(enriched);
  }

  const preset = POOL_PRESETS[pool] || POOL_PRESETS.popular;
  const cleanTag = String(tag || "").trim();
  const cleanStudio = String(studio || "").trim();
  const cleanFormat = String(format || "").trim();
  const cleanSource = String(source || "").trim();
  const cleanRegion = String(region || "").trim();
  const cleanRating = ["7.0", "7.5", "8.0"].includes(String(minRating)) ? String(minRating) : "";
  const extraCustomTags = String(customTag || "")
    .split(/[,，、\s]+/)
    .map((s) => s.trim())
    .filter((s) => s.length >= 1 && s.length <= 20)
    .slice(0, 3);
  const eraDates = parseEraToAirDate(era);

  const filter = { type: [2], nsfw: false };
  if (preset.filter.air_date) filter.air_date = [...preset.filter.air_date];
  if (preset.filter.rank) filter.rank = [...preset.filter.rank];
  const metaTags = [...(preset.filter.meta_tags || [])];
  if (cleanFormat && !metaTags.includes(cleanFormat)) metaTags.push(cleanFormat);
  if (cleanSource && !metaTags.includes(cleanSource)) metaTags.push(cleanSource);
  if (cleanRegion && !metaTags.includes(cleanRegion)) metaTags.push(cleanRegion);
  if (metaTags.length > 0) filter.meta_tags = metaTags;

  const tags = [...(preset.filter.tag || [])];
  if (cleanTag && !tags.includes(cleanTag)) tags.push(cleanTag);
  if (cleanStudio && !tags.includes(cleanStudio)) tags.push(cleanStudio);
  for (const ct of extraCustomTags) {
    if (!tags.includes(ct)) tags.push(ct);
  }
  if (tags.length > 0) filter.tag = tags.slice(0, 5);

  if (eraDates) filter.air_date = eraDates;
  if (cleanRating) filter.rating = [`>=${cleanRating}`];

  const hasNarrowFilter = Boolean(
    cleanTag || cleanStudio || extraCustomTags.length > 0 || cleanFormat || cleanSource || cleanRegion || eraDates || cleanRating || pool === "donghua" || pool === "western" || pool === "retro90" || pool === "movie" || pool === "original" || pool === "new2024"
  );

  if (hasNarrowFilter && pool !== "top") {
    delete filter.rank;
  } else if (pool === "popular") {
    filter.rank = [">=1", `<=${diff.rankMax}`];
  }

  let minOff = 0;
  let maxOff = preset.maxOffset;
  const filterDimensions = (cleanTag ? 1 : 0) + (cleanStudio ? 1 : 0) + (extraCustomTags.length > 0 ? 1 : 0) + (cleanFormat ? 1 : 0) + (cleanSource ? 1 : 0) + (cleanRegion ? 1 : 0) + (eraDates ? 1 : 0) + (cleanRating ? 1 : 0);
  if (filterDimensions >= 2 || cleanStudio || extraCustomTags.length > 0) {
    minOff = 0;
    maxOff = difficulty === "hard" ? 40 : 0;
  } else if (hasNarrowFilter) {
    minOff = difficulty === "hard" ? 40 : difficulty === "normal" ? 20 : 0;
    maxOff = difficulty === "hard" ? 120 : difficulty === "normal" ? 60 : 40;
  } else if (pool === "popular") {
    minOff = diff.offsetMin;
    maxOff = diff.offsetMax;
  } else {
    minOff = difficulty === "hard" ? Math.floor(preset.maxOffset * 0.45) : difficulty === "normal" ? Math.floor(preset.maxOffset * 0.15) : 0;
    maxOff = difficulty === "easy" ? Math.max(60, Math.floor(preset.maxOffset * 0.5)) : preset.maxOffset;
  }

  const pageLimit = 40;
  const steps = Math.max(1, Math.floor((maxOff - minOff) / 40) + 1);
  const stepIdx1 = randInt(steps);
  const offset1 = Math.floor((minOff + stepIdx1 * 40) / 40) * 40;

  // Fetch 2 distinct random pages in parallel whenever range allows, giving 60–80 unique franchises!
  let offset2 = -1;
  if (steps >= 2 && (count >= 24 || maxOff >= 80)) {
    const stepIdx2 = (stepIdx1 + 1 + randInt(steps - 1)) % steps;
    offset2 = Math.floor((minOff + stepIdx2 * 40) / 40) * 40;
    if (offset2 === offset1) offset2 = -1;
  }

  const pageReqs = [
    bgmFetch(
      `/v0/search/subjects?limit=${pageLimit}&offset=${offset1}`,
      { method: "POST", body: { keyword: "", sort: preset.sort, filter } },
      604800,
      6500
    ).catch(() => null),
  ];
  if (offset2 >= 0) {
    pageReqs.push(
      bgmFetch(
        `/v0/search/subjects?limit=${pageLimit}&offset=${offset2}`,
        { method: "POST", body: { keyword: "", sort: preset.sort, filter } },
        604800,
        6500
      ).catch(() => null)
    );
  }
  const pageResults = await Promise.all(pageReqs);
  let items = pageResults.flatMap((d) => (Array.isArray(d?.data) ? d.data : []));
  if (items.length < 16 && offset1 > 0 && offset2 !== 0) {
    const firstPage = await bgmFetch(
      `/v0/search/subjects?limit=${pageLimit}&offset=0`,
      { method: "POST", body: { keyword: "", sort: preset.sort, filter } },
      21600,
      7000
    ).catch(() => null);
    items = [...items, ...(Array.isArray(firstPage?.data) ? firstPage.data : [])];
  }

  // If narrow filter returned nothing because of rank restriction (e.g., Top 300 + niche tag), relax rank once
  if (items.length === 0 && filter.rank && hasNarrowFilter) {
    const relaxedFilter = { ...filter };
    delete relaxedFilter.rank;
    const relaxed = await bgmFetch(
      `/v0/search/subjects?limit=${pageLimit}&offset=0`,
      { method: "POST", body: { keyword: "", sort: "heat", filter: relaxedFilter } },
      21600,
      7000
    ).catch(() => null);
    items = Array.isArray(relaxed?.data) ? relaxed.data : [];
  }

  if (items.length === 0) {
    if (hasNarrowFilter) {
      throw new Error("当前筛选组合下暂无匹配动画，请放宽部分筛选条件（如年代、制作公司或标签）再试");
    }
    return filterBlacklisted(EMERGENCY_SYNOPSIS_SUBJECTS);
  }

  const seen = new Set();
  return filterBlacklisted(
    items.filter((s) => {
      if (!s || !s.id || seen.has(s.id)) return false;
      seen.add(s.id);
      return true;
    })
  );
}

// --- Text Normalization & Title/Franchise Helpers ---

export function normalizeTitle(str) {
  return String(str || "")
    .toLowerCase()
    .replace(/[\uFF01-\uFF5E]/g, (ch) => String.fromCharCode(ch.charCodeAt(0) - 0xfee0))
    .replace(/[\s\-_—–·・.,，。!！?？:：;；'"“”‘’《》〈〉「」『』()（）【】[\]~～+＋/\\!?☆★♪♥♡]/g, "");
}

export function extractFranchiseKey(title) {
  let s = String(title || "").trim();
  s = s
    .replace(/^(?:剧场版|电影版|电影|动画版|动画电影|TV动画|新剧场版)\s*/i, "")
    .replace(/[\s　]*[（(][^）)]*[）)]$/g, "")
    .replace(/[\s　]*[～~][^～~]{2,30}[～~]$/g, "")
    .replace(/[\s　]*第[一二三四五六七八九十\d]+[季期部章篇话].*$/i, "")
    .replace(/[\s　]*(?:最终季|终章|完结篇|总集篇|续篇|前篇|后篇|外传|特别篇|新编集版|重制版|剧场版|电影版|The\s*Final|Final\s*Season|The\s*Movie|Season\s*\d+|Part\s*\d+|Cour\s*\d+|Vol\.?\s*\d+|OVA|OAD|SP|Special).*$/i, "")
    .replace(/[\s　]+[^\s　]{1,10}[篇编章]$/g, "")
    .replace(/[\s　]*[。．.]\s*(?:续|完|新|零)$/g, "")
    .replace(/[\s　]*(?:II|III|IV|V|2nd|3rd|4th|R2|'\s*|\d+)$/i, "");
  // Strip trailing subtitle after "-...-" or " - ..." when main title prefix has >= 4 chars
  const dashSub = s.match(/^(.{4,}?)\s*[-—–]\s*.+$/);
  if (dashSub) s = dashSub[1];
  // Strip single trailing sequel letter like 超电磁炮S / 超电磁炮T (preceded by CJK char)
  s = s.replace(/([\u4e00-\u9fa5\u3040-\u30ff])[RSTX'’!！?？]+$/i, "$1");
  return normalizeTitle(s) || normalizeTitle(title);
}

function parseInfoboxValue(infobox, keys) {
  if (!Array.isArray(infobox)) return [];
  const results = [];
  for (const item of infobox) {
    if (!item || !keys.includes(item.key)) continue;
    if (typeof item.value === "string") results.push(item.value.trim());
    else if (Array.isArray(item.value)) {
      for (const entry of item.value) {
        if (typeof entry === "string") results.push(entry.trim());
        else if (entry && typeof entry.v === "string") results.push(entry.v.trim());
      }
    }
  }
  return results.filter(Boolean);
}

function escapeRegex(str) {
  return str.replace(/[.*+?^$()|[\]\\{}]/g, "\\$&");
}

const SAFE_GENERIC_WORDS = new Set([
  "动画", "漫画", "小说", "故事", "世界", "少女", "少年", "魔法", "青春", "校园", "学园", "学院",
  "游戏", "人生", "人类", "日常", "恋爱", "生活", "异世界", "勇者", "魔王", "战士", "传说", "时间",
  "未来", "梦想", "回忆", "秘密", "天使", "恶魔", "骑士", "侦探", "英雄", "老师", "同学", "朋友",
  "妹妹", "姐姐", "哥哥", "弟弟", "女儿", "儿子", "父亲", "母亲", "主角", "物语", "日记", "战记",
  "编年史", "剧场版", "第一季", "第二季", "第三季", "最终季", "完结篇", "高中", "中学", "小学",
  "都市", "王国", "帝国", "宇宙", "地球", "星球", "天空", "海洋", "森林", "夏天", "冬天", "春天",
  "秋天", "音乐", "乐队", "运动", "篮球", "足球", "排球", "网球", "棒球", "料理", "美食", "咖啡",
  "妖怪", "鬼怪", "吸血鬼", "机器人", "机甲", "冒险", "幻想", "战斗", "悬疑", "推理", "恐怖", "治愈",
  "搞笑", "奇迹", "命运", "灵魂", "力量", "能力", "超能力", "家族", "家庭", "兄妹", "姐弟", "青梅竹马",
  "大小姐", "王子", "公主", "国王", "女王", "皇帝", "将军", "医生", "警察", "小偷", "杀手", "忍者",
  "武士", "海盗", "剑士", "法师", "刺客", "骑士团", "自己", "我们", "他们", "大家", "什么", "这个",
  "那个", "成为", "开始", "之后", "但是", "因为", "所以", "如果", "虽然", "然而", "不过", "已经",
  "曾经", "现在", "终于", "永远", "绝对", "完全", "真正", "唯一", "神秘", "不可思议", "大作战",
]);

function buildSpoilerMaskTerms(titles, characterNames = [], studio = "") {
  const terms = new Set();

  for (const t of titles) {
    if (!t) continue;
    const clean = String(t).trim();
    if (clean.length >= 2 && !SAFE_GENERIC_WORDS.has(clean)) terms.add(clean);

    const parts = clean.split(/[的之与和：:　\s\-—·・！!？?～~「」『』《》()（）/]+/);
    for (const p of parts) {
      const part = p.trim();
      if (part.length >= 2 && !SAFE_GENERIC_WORDS.has(part) && !/^\d+$/.test(part)) {
        if (/[\u4e00-\u9fa5\u3040-\u30ff]/.test(part) || part.length >= 4) {
          terms.add(part);
        }
      }
    }
  }

  for (const cname of characterNames) {
    const clean = toSimplifiedSync(String(cname || "").trim());
    if (!clean) continue;
    if (clean.length >= 2 && !SAFE_GENERIC_WORDS.has(clean)) terms.add(clean);
    const nameParts = clean.split(/[·・\s　\-]+/);
    for (const np of nameParts) {
      if (np.length >= 2 && !SAFE_GENERIC_WORDS.has(np) && (/[\u4e00-\u9fa5]/.test(np) || np.length >= 4)) {
        terms.add(np);
      }
    }
  }

  if (studio && studio.length >= 2 && !SAFE_GENERIC_WORDS.has(studio)) {
    terms.add(studio);
  }

  return Array.from(terms).sort((a, b) => b.length - a.length);
}

function maskSpoilersInText(text, maskTerms) {
  let masked = text;
  masked = masked.replace(/[（(][^）)]*(?:CV|声优|配音|声[：:]|主演|饰)[^）)]*[）)]/gi, "");
  masked = masked.replace(/《[^》]{1,40}》/g, "『███』");

  for (const term of maskTerms) {
    if (!term || term.length < 2) continue;
    const re = new RegExp(`《?${escapeRegex(term)}》?`, "gi");
    masked = masked.replace(re, "『███』");
  }
  masked = masked.replace(/(?:『███』[\s·・:：\-—]*){2,}/g, "『███』");
  return masked.replace(/\s{2,}/g, " ").trim();
}

const META_SENTENCE_RE =
  /(?:电视动画|TV动画|剧场版|动画电影|网络动画|原创动画|漫画改编|轻小说改编|小说改编|游戏改编|改编自|原作(?:为|是|由|漫画|小说)|原著|负责(?:动画)?制作|动画制作|制作公司|制作委员会|担任(?:监督|导演|系列构成|脚本|角色设计|人设|音乐)|执导|于\d{4}年\d{1,2}月|将于\d{4}年|\d{4}年\d{1,2}月.{0,12}(?:播出|放送|上映|开播|发售|公映|连载)|全\d+话|共\d+话|第[一二三四五六七八九十\d]+[季期部弹]|开始连载|同名(?:漫画|轻小说|小说|游戏)|动画化(?:企划|决定)|声优|配音|主题曲|片头曲|片尾曲|插入歌|发行量|销量突破|荣获.{0,16}奖|官网|官方网站|本作(?:是|为|由|将于|以)|该作(?:是|为|由)|本片(?:是|为|由)|此作(?:是|为|由))/;

function trimToCleanClue(sentence, maxLen = 88) {
  const s = sentence.trim().replace(/\s+/g, " ");
  if (s.length <= maxLen) return s;
  const slice = s.slice(0, maxLen);
  const lastBreak = Math.max(
    slice.lastIndexOf("。"),
    slice.lastIndexOf("！"),
    slice.lastIndexOf("？"),
    slice.lastIndexOf("，"),
    slice.lastIndexOf("；"),
    slice.lastIndexOf("、"),
    slice.lastIndexOf("——"),
    slice.lastIndexOf(",")
  );
  if (lastBreak >= Math.min(38, Math.floor(maxLen * 0.5))) {
    const ch = slice[lastBreak];
    if (ch === "。" || ch === "！" || ch === "？") return slice.slice(0, lastBreak + 1);
    return `${slice.slice(0, lastBreak)}……`;
  }
  return `${slice.slice(0, maxLen - 2)}……`;
}

export function extractShortClue(subject, difficulty = "easy", characterNames = []) {
  const diff = DIFFICULTY_PRESETS[difficulty] || DIFFICULTY_PRESETS.easy;
  const rawSummaryOrig = String(subject.summary || subject.short_summary || "")
    .replace(/\r\n/g, "\n")
    .replace(/\u3000/g, " ")
    .trim();

  if (!rawSummaryOrig || rawSummaryOrig.length < 16) return null;

  const rawSummary = toSimplifiedSync(rawSummaryOrig);
  const aliases = parseInfoboxValue(subject.infobox, ["别名"]);
  const studios = parseInfoboxValue(subject.infobox, ["动画制作", "制作"]);
  const studio = studios[0] ? toSimplifiedSync(studios[0]) : "";
  const rawTitles = [subject.name_cn, subject.name, ...aliases].filter(Boolean);
  const allTitles = [...new Set([...rawTitles, ...rawTitles.map((t) => toSimplifiedSync(t))])];
  const maskTerms = buildSpoilerMaskTerms(allTitles, characterNames, studio);

  const rawSentences = rawSummary
    .split(/(?<=[。！？!?])\s*|\n+/)
    .map((s) => s.trim())
    .filter((s) => s.length >= 8);

  const storySentences = [];
  for (const sent of rawSentences) {
    if (/^[※★☆◆●■【\[]/.test(sent)) continue;
    let cleaned = sent.replace(/^(?:剧情简介|故事简介|简介|内容简介|故事大纲|剧情介绍|注|提示)[：:]\s*/, "").trim();
    if (!cleaned || cleaned.length < 8) continue;
    if (META_SENTENCE_RE.test(cleaned)) {
      const storyTail = cleaned.match(/(?:讲述了|描写了|描绘了|围绕着|故事以)(.+)$/);
      if (storyTail && storyTail[1].length >= 18 && !META_SENTENCE_RE.test(storyTail[1])) {
        cleaned = storyTail[0];
      } else {
        continue;
      }
    }
    const masked = maskSpoilersInText(cleaned, maskTerms);
    const unmaskedLen = masked.replace(/『███』/g, "").replace(/[^\u4e00-\u9fa5a-zA-Z0-9]/g, "").length;
    if (unmaskedLen >= 10) {
      storySentences.push(masked);
    }
  }

  if (storySentences.length === 0) return null;

  let shortClue = storySentences[0];
  let nextIdx = 1;
  while (
    nextIdx < storySentences.length &&
    (nextIdx < diff.maxSentences || shortClue.length < diff.minLen)
  ) {
    const candidate = `${shortClue} ${storySentences[nextIdx]}`;
    if (nextIdx >= diff.maxSentences && candidate.length > diff.maxLen) break;
    shortClue = candidate;
    nextIdx += 1;
    if (shortClue.length >= diff.maxLen - 15) break;
  }
  shortClue = trimToCleanClue(shortClue, diff.maxLen);

  const extraClue = storySentences[nextIdx]
    ? trimToCleanClue(storySentences[nextIdx], diff.extraMaxLen)
    : "";

  return {
    shortClue,
    extraClue,
    fullSummary: rawSummary.slice(0, 480),
  };
}

const BORING_TAG_RE =
  /^(?:\d{4}年?(?:\d{1,2}月)?|TV|OVA|OAD|WEB|BD|剧场版|动画|日本|日本动画|新番|漫改|漫画改|轻改|轻小说改|小说改|游戏改|未确定|完结|补番|神作|经典|童年|国漫|泡面番)$/i;

function extractCleanTags(subject, studio, titleList) {
  const rawTags = Array.isArray(subject.tags) ? subject.tags : [];
  const normStudio = normalizeTitle(studio);
  const normTitles = titleList.map(normalizeTitle).filter(Boolean);
  const out = [];
  for (const t of rawTags) {
    const name = typeof t === "string" ? t : t?.name;
    if (!name) continue;
    const simpName = toSimplifiedSync(name.trim());
    if (BORING_TAG_RE.test(simpName)) continue;
    const nt = normalizeTitle(simpName);
    if (!nt || nt.length > 8) continue;
    if (normStudio && (nt.includes(normStudio) || normStudio.includes(nt))) continue;
    if (normTitles.some((x) => x.length >= 2 && (nt.includes(x) || x.includes(nt)))) continue;
    if (!out.includes(simpName)) out.push(simpName);
    if (out.length >= 4) break;
  }
  return out;
}

function buildMaskedTitleHint(title) {
  const s = String(title || "").trim();
  if (!s) return "";
  const chars = Array.from(s);
  const visibleCount = chars.length <= 2 ? 1 : chars.length >= 8 ? 2 : 1;
  const masked = chars
    .map((ch, idx) => {
      if (idx < visibleCount) return ch;
      if (/[\s：:·・\-—!?！？，。]/.test(ch)) return ch;
      return "＿";
    })
    .join(" ");
  const len = chars.filter((c) => !/\s/.test(c)).length;
  return `${masked}（共 ${len} 字）`;
}

function getCoverImage(subject) {
  const raw =
    subject?.images?.large ||
    subject?.images?.common ||
    subject?.images?.medium ||
    subject?.image ||
    "";
  if (!raw) return "";
  if (raw.startsWith("http://")) return `https://${raw.slice(7)}`;
  return raw;
}

export function buildQuestionFromSubject(
  subject,
  difficulty = "easy",
  { characterNames = [], kind = "synopsis", audio = null, emoji = null, override = null } = {}
) {
  const diff = DIFFICULTY_PRESETS[difficulty] || DIFFICULTY_PRESETS.easy;
  const clueObj = extractShortClue(subject, diff.id, characterNames);
  const customClue = override?.customSynopsis ? toSimplifiedSync(String(override.customSynopsis).trim()) : "";
  const coverUrl = getCoverImage(subject);

  if (kind === "synopsis" && !clueObj && !customClue) return null;
  if (kind === "cover" && !coverUrl) return null;

  const displayTitle = subject.name_cn
    ? toSimplifiedSync(subject.name_cn.trim())
    : String(subject.name || "").trim();
  if (!displayTitle) return null;

  const rawAliases = parseInfoboxValue(subject.infobox, ["别名"]);
  const aliases = [...new Set(rawAliases.map((a) => toSimplifiedSync(a)))];
  const studios = parseInfoboxValue(subject.infobox, ["动画制作", "制作"]);
  const studio = studios[0] ? toSimplifiedSync(studios[0]) : "";
  const sourceHint = Array.isArray(subject.meta_tags)
    ? subject.meta_tags.find((m) => ["漫改", "轻改", "原创", "游戏改", "小说改"].includes(m)) || ""
    : "";

  const titleList = [...new Set([displayTitle, subject.name_cn, subject.name, ...rawAliases, ...aliases].filter(Boolean))];
  const year = subject.date ? String(subject.date).slice(0, 4) : "未知";
  const score = subject.rating?.score ?? subject.score ?? null;
  const rank = subject.rating?.rank ?? subject.rank ?? null;
  const eps = subject.total_episodes || subject.eps || null;
  const platform = subject.platform ? toSimplifiedSync(subject.platform) : "动画";
  const tags = extractCleanTags(subject, studio, titleList);

  const acceptedNormalized = new Set();
  for (const t of titleList) {
    const n = normalizeTitle(t);
    if (n) acceptedNormalized.add(n);
    const ns = normalizeTitle(toSimplifiedSync(t));
    if (ns) acceptedNormalized.add(ns);
    const fk = extractFranchiseKey(toSimplifiedSync(t));
    if (fk && fk.length >= 2) acceptedNormalized.add(fk);
  }

  let safeSongHint = "";
  if (audio?.songTitle) {
    const maskTerms = buildSpoilerMaskTerms(titleList, [], studio);
    safeSongHint = maskSpoilersInText(audio.songTitle, maskTerms);
  }

  // Deterministic cover crop focal point per subject so multiplayer players share the exact same crop
  const idNum = Number(subject.id) || 1;
  const focalX = 0.28 + ((idNum * 37) % 45) / 100;
  const focalY = 0.22 + ((idNum * 53) % 40) / 100;

  return {
    id: subject.id,
    kind,
    difficulty: diff.id,
    scoreMultiplier: diff.scoreMultiplier,
    displayTitle,
    originalTitle: subject.name || displayTitle,
    franchiseKey: extractFranchiseKey(displayTitle) || extractFranchiseKey(subject.name),
    shortClue: customClue || clueObj?.shortClue || "",
    extraClue: clueObj?.extraClue || "",
    fullSummary: clueObj?.fullSummary || toSimplifiedSync(String(subject.summary || "").slice(0, 480)),
    year,
    platform,
    score: typeof score === "number" && score > 0 ? Number(score.toFixed(1)) : null,
    rank: typeof rank === "number" && rank > 0 ? rank : null,
    eps,
    studio,
    sourceHint,
    tags,
    coverUrl,
    coverMeta:
      kind === "cover"
        ? {
            pixelBlock: diff.coverBlock || 14,
            zoom: diff.coverZoom || 1.15,
            focalX: Number(focalX.toFixed(2)),
            focalY: Number(focalY.toFixed(2)),
          }
        : null,
    maskedTitle: buildMaskedTitleHint(displayTitle),
    bgmUrl: subject._anilistId ? `https://anilist.co/anime/${subject._anilistId}` : `https://bgm.tv/subject/${subject.id}`,
    aliases: aliases.slice(0, 12),
    acceptedNormalized: Array.from(acceptedNormalized),
    audio: audio
      ? {
          videoIds: Array.isArray(audio.videoIds) ? audio.videoIds : [],
          previewUrls: Array.isArray(audio.previewUrls) ? audio.previewUrls : [],
          m4aHints: Array.isArray(audio.m4aHints) ? audio.m4aHints : [],
          relationLabel: audio.relationLabel,
          songTitle: audio.songTitle,
          safeSongHint,
          artist: audio.artist,
          startSec: audio.startSec,
          clipSeconds: audio.clipSeconds,
          ytMusicUrl: audio.ytMusicUrl,
          source: audio.source,
        }
      : null,
    emoji: emoji
      ? {
          icons: Array.isArray(emoji.icons) ? emoji.icons : [],
          bonusIcon: emoji.bonusIcon || "",
          explain: emoji.explain || "",
          isCurated: Boolean(emoji.isCurated),
        }
      : null,
  };
}

export async function enrichQuestion(subject, difficulty = "easy", kind = "synopsis", adminRuntime = null) {
  await ensureT2SDict();
  const override = adminRuntime?.overrides?.[subject.id] || adminRuntime?.overrides?.[String(subject.id)] || null;

  if (kind === "emoji") {
    const emoji = resolveAnimeEmoji(subject, difficulty, override);
    if (!emoji || !Array.isArray(emoji.icons) || emoji.icons.length === 0) return null;
    return buildQuestionFromSubject(subject, difficulty, {
      characterNames: [],
      kind: "emoji",
      emoji,
      override,
    });
  }

  if (kind === "cover") {
    if (!getCoverImage(subject)) return null;
    return buildQuestionFromSubject(subject, difficulty, {
      characterNames: [],
      kind: "cover",
      override,
    });
  }

  if (kind === "bgm") {
    let audio = null;
    if (override?.customVideoId) {
      audio = {
        videoIds: [override.customVideoId],
        previewUrls: [],
        m4aHints: [],
        relationLabel: toSimplifiedSync(override.customRelation || "精选曲目"),
        songTitle: toSimplifiedSync(override.customSongTitle || "管理员精选曲目"),
        artist: "",
        startSec: Number.isFinite(Number(override.customStartSec)) ? Number(override.customStartSec) : 20,
        clipSeconds: BGM_CLIP_SECONDS[difficulty] || 30,
        ytMusicUrl: "https://music.youtube.com/watch?v=" + override.customVideoId,
        source: "管理员自定义音频",
      };
    } else {
      audio = await resolveAnimeAudio(subject, [], difficulty);
    }
    if (!audio || ((audio.videoIds?.length || 0) === 0 && (audio.previewUrls?.length || 0) === 0)) return null;

    return buildQuestionFromSubject(subject, difficulty, {
      characterNames: [],
      kind: "bgm",
      audio,
      override,
    });
  }

  const chars = await getSubjectCharacters(subject.id);
  const mainChars = chars
    .filter((c) => c?.relation === "主角")
    .slice(0, 4)
    .map((c) => c.name || "");
  return buildQuestionFromSubject(subject, difficulty, {
    characterNames: mainChars,
    kind: "synopsis",
    override,
  });
}

export async function previewSubjectForAdmin(subjectId) {
  await ensureT2SDict();
  const subject = await getSubjectById(subjectId);
  const [chars, relations] = await Promise.all([
    getSubjectCharacters(subject.id),
    getSubjectRelations(subject.id),
  ]);
  const mainChars = chars
    .filter((c) => c?.relation === "主角")
    .slice(0, 4)
    .map((c) => c.name || "");
  const easy = extractShortClue(subject, "easy", mainChars);
  const normal = extractShortClue(subject, "normal", mainChars);
  const hard = extractShortClue(subject, "hard", mainChars);
  const audio = await resolveAnimeAudio(subject, relations, "easy").catch(() => null);
  const emojiEasy = resolveAnimeEmoji(subject, "easy");
  const emojiHard = resolveAnimeEmoji(subject, "hard");
  const coverUrl = getCoverImage(subject);
  const displayTitle = subject.name_cn
    ? toSimplifiedSync(subject.name_cn.trim())
    : String(subject.name || "").trim();
  return {
    id: subject.id,
    displayTitle,
    originalTitle: subject.name || displayTitle,
    coverProxyUrl: coverUrl ? `/api/img?url=${encodeURIComponent(coverUrl)}` : "",
    easyClue: easy?.shortClue || "",
    normalClue: normal?.shortClue || "",
    hardClue: hard?.shortClue || "",
    audio,
    emoji: {
      easy: emojiEasy.icons,
      hard: emojiHard.icons,
      explain: emojiEasy.explain,
      isCurated: emojiEasy.isCurated,
    },
  };
}

// V2 Smart Era-Aware & Anti-Repetition Distractor Selector
export function attachChoices(
  question,
  allQuestions,
  rng = null,
  { usedCounts = null, avoidAnswerKeys = null, softAvoidKeys = null } = {}
) {
  const qYear = Number(question.year) || 0;
  const seenKeys = new Set([question.franchiseKey]);
  const pool = rng ? seededShuffle(allQuestions, rng) : shuffle(allQuestions);
  const scored = [];
  for (const cand of pool) {
    if (cand.id === question.id) continue;
    const fk = cand.franchiseKey || extractFranchiseKey(cand.displayTitle || cand.title || "");
    if (!fk || seenKeys.has(fk)) continue;
    seenKeys.add(fk);
    const cYear = Number(cand.year) || 0;
    const yearProx = qYear && cYear ? Math.max(0, 10 - Math.abs(qYear - cYear)) : 3;
    const randBoost = rng ? rng() * 26 : randInt(26);
    const usedPenalty = usedCounts ? (usedCounts.get(fk) || 0) * 65 : 0;
    const answerPenalty = avoidAnswerKeys && avoidAnswerKeys.has(fk) ? 140 : 0;
    const softPenalty = softAvoidKeys && softAvoidKeys.has(fk) ? 48 : 0;
    scored.push({ cand, fk, weight: yearProx + randBoost - usedPenalty - answerPenalty - softPenalty });
  }
  scored.sort((a, b) => b.weight - a.weight);
  const picked = scored.slice(0, 3);
  if (usedCounts) {
    for (const item of picked) {
      usedCounts.set(item.fk, (usedCounts.get(item.fk) || 0) + 1);
    }
  }
  const distractors = picked.map(({ cand }) => ({
    id: cand.id,
    title: cand.displayTitle,
    originalTitle: cand.originalTitle,
    year: cand.year,
  }));

  const rawChoices = [
    {
      id: question.id,
      title: question.displayTitle,
      originalTitle: question.originalTitle,
      year: question.year,
    },
    ...distractors,
  ];
  const choices = rng ? seededShuffle(rawChoices, rng) : shuffle(rawChoices);
  return { ...question, choices };
}

export async function generateQuestionBatch({
  pool = "popular",
  tag = "",
  customTag = "",
  era = "",
  format = "",
  source = "",
  region = "",
  studio = "",
  minRating = "",
  username = "",
  userColType = "2",
  difficulty = "easy",
  gameType = "synopsis", // synopsis | bgm | emoji | cover | mixed
  count = 8,
  excludeIds = [],
  excludeFranchises = [],
  avoidChoiceTitles = [],
  includeChoices = true,
  adminRuntime = null,
} = {}) {
  await ensureT2SDict();
  const diff = DIFFICULTY_PRESETS[difficulty] || DIFFICULTY_PRESETS.easy;
  const validType = GAME_TYPES[gameType] ? gameType : "synopsis";

  const candidates = await fetchPoolCandidates({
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
    difficulty: diff.id,
    count: Math.max(count * 3, 28),
    adminRuntime,
    gameType: validType,
  });
  const blacklistIds = Array.isArray(adminRuntime?.blacklistIds) ? adminRuntime.blacklistIds : [];
  const excludeSet = new Set([...excludeIds, ...blacklistIds].map((x) => Number(x)));
  const excludeFranchiseSet = new Set(
    (Array.isArray(excludeFranchises) ? excludeFranchises : [])
      .map((s) => extractFranchiseKey(toSimplifiedSync(String(s || ""))))
      .filter(Boolean)
  );
  const overrides = adminRuntime?.overrides || {};

  const distractorPool = [];
  const seenDistKeys = new Set();
  const rawEligible = [];
  const seenRawKeys = new Set();

  for (const raw of shuffle(candidates)) {
    const title = raw.name_cn ? toSimplifiedSync(raw.name_cn.trim()) : String(raw.name || "").trim();
    if (!title) continue;
    const fk = extractFranchiseKey(title) || extractFranchiseKey(raw.name);
    if (!seenDistKeys.has(fk)) {
      seenDistKeys.add(fk);
      distractorPool.push({
        id: raw.id,
        displayTitle: title,
        originalTitle: raw.name || title,
        year: raw.date ? String(raw.date).slice(0, 4) : "未知",
        franchiseKey: fk,
      });
    }
    if (excludeSet.has(raw.id) || excludeFranchiseSet.has(fk) || seenRawKeys.has(fk)) continue;
    const hasOverrideSyn = Boolean(overrides[raw.id]?.customSynopsis || overrides[String(raw.id)]?.customSynopsis);
    if (validType === "synopsis" && !hasOverrideSyn && !(raw.summary || raw.short_summary)) continue;
    if (validType === "cover" && !getCoverImage(raw)) continue;
    seenRawKeys.add(fk);
    rawEligible.push(raw);
  }

  // Graceful fallback if a small filtered pool exhausted recent exclusions: allow older seen items EXCEPT the most recent 2 IDs/franchises!
  if (rawEligible.length < count && candidates.length > 0) {
    const blOnly = new Set(blacklistIds.map((x) => Number(x)));
    const immediateIds = new Set(excludeIds.slice(-2).map((x) => Number(x)));
    const immediateFks = new Set(
      (Array.isArray(excludeFranchises) ? excludeFranchises : [])
        .slice(-2)
        .map((s) => extractFranchiseKey(toSimplifiedSync(String(s || ""))))
        .filter(Boolean)
    );
    for (const raw of shuffle(candidates)) {
      if (blOnly.has(raw.id) || immediateIds.has(raw.id)) continue;
      const title = raw.name_cn ? toSimplifiedSync(raw.name_cn.trim()) : String(raw.name || "").trim();
      if (!title) continue;
      const fk = extractFranchiseKey(title) || extractFranchiseKey(raw.name);
      if (seenRawKeys.has(fk) || immediateFks.has(fk)) continue;
      seenRawKeys.add(fk);
      rawEligible.push(raw);
    }
  }

  const minDistractors = Math.max(count * 4, 24);
  if (includeChoices && distractorPool.length < minDistractors) {
    const fallbackCands = await fetchPoolCandidates({
      pool: "popular",
      difficulty: diff.id,
      count: Math.max(32, minDistractors),
      adminRuntime,
    }).catch(() => []);
    for (const raw of shuffle(fallbackCands)) {
      const title = raw.name_cn ? toSimplifiedSync(raw.name_cn.trim()) : String(raw.name || "").trim();
      if (!title) continue;
      const fk = extractFranchiseKey(title) || extractFranchiseKey(raw.name);
      if (!seenDistKeys.has(fk)) {
        seenDistKeys.add(fk);
        distractorPool.push({
          id: raw.id,
          displayTitle: title,
          originalTitle: raw.name || title,
          year: raw.date ? String(raw.date).slice(0, 4) : "未知",
          franchiseKey: fk,
        });
      }
      if (distractorPool.length >= Math.max(minDistractors + 8, 40)) break;
    }
  }

  const kinds = [];
  const mixedCycle = ["synopsis", "bgm", "emoji", "cover"];
  for (let i = 0; i < count; i++) {
    if (validType === "mixed") kinds.push(mixedCycle[i % mixedCycle.length]);
    else kinds.push(validType);
  }
  if (validType === "mixed" && count === 1) {
    kinds[0] = mixedCycle[randInt(mixedCycle.length)];
  }

  let orderedEligible = rawEligible;
  if (validType === "bgm") {
    const knownList = rawEligible.filter((r) => hasKnownTheme(r.id) || overrides[r.id]?.customVideoId || overrides[String(r.id)]?.customVideoId);
    const otherList = rawEligible.filter((r) => !(hasKnownTheme(r.id) || overrides[r.id]?.customVideoId || overrides[String(r.id)]?.customVideoId));
    const interleaved = [];
    let ki = 0;
    let oi = 0;
    while (ki < knownList.length || oi < otherList.length) {
      const startWithOther = oi < otherList.length && (ki >= knownList.length || randInt(2) === 0);
      if (startWithOther) interleaved.push(otherList[oi++]);
      if (ki < knownList.length) interleaved.push(knownList[ki++]);
      if (!startWithOther && oi < otherList.length) interleaved.push(otherList[oi++]);
    }
    orderedEligible = interleaved;
  } else if (validType === "emoji") {
    const curatedEmoji = rawEligible.filter((r) => hasCuratedEmoji(r.id) || overrides[r.id]?.customEmojis || overrides[String(r.id)]?.customEmojis);
    const autoEmoji = rawEligible.filter((r) => !(hasCuratedEmoji(r.id) || overrides[r.id]?.customEmojis || overrides[String(r.id)]?.customEmojis));
    orderedEligible = [...curatedEmoji, ...autoEmoji];
  }

  // V2 TURBO: Pre-warm up to 5 known BGM tracks in ONE single GraphQL HTTP call!
  if ((validType === "bgm" || validType === "mixed") && count > 1) {
    await prewarmKnownThemesBatch(orderedEligible.slice(0, Math.min(count + 4, 10)), diff.id).catch(() => {});
  }

  const built = [];
  let cursor = 0;
  const maxCursor = validType === "bgm" ? count + 14 : count + 12;
  while (built.length < count && cursor < orderedEligible.length && cursor < maxCursor) {
    const needed = count - built.length;
    const batchSize = validType === "bgm" ? Math.min(needed + 2, 5) : Math.min(needed + 2, 6);
    const slice = orderedEligible.slice(cursor, cursor + batchSize);
    cursor += slice.length;
    const enriched = await Promise.all(
      slice.map(async (raw, idx) => {
        const targetKind = kinds[Math.min(built.length + idx, kinds.length - 1)];
        const q = await enrichQuestion(raw, diff.id, targetKind, adminRuntime).catch(() => null);
        if (!q && validType === "mixed" && targetKind === "bgm") {
          return enrichQuestion(raw, diff.id, "cover", adminRuntime).catch(() =>
            enrichQuestion(raw, diff.id, "synopsis", adminRuntime).catch(() => null)
          );
        }
        return q;
      })
    );
    for (const q of enriched) {
      if (!q) continue;
      built.push(q);
      if (built.length >= count) break;
    }
  }

  const hasCustomFilter = Boolean(
    tag || customTag || era || format || source || region || studio || minRating || String(username || "").trim() || pool === "curated" || pool === "donghua" || pool === "western"
  );
  if (built.length === 0 && (validType === "bgm" || validType === "cover") && !hasCustomFilter) {
    const safetyCandidates = shuffle(EMERGENCY_SYNOPSIS_SUBJECTS)
      .filter((s) => !excludeSet.has(s.id))
      .slice(0, Math.min(count + 2, 4));
    const safetyEnriched = await Promise.all(
      safetyCandidates.map((raw) => enrichQuestion(raw, diff.id, validType, adminRuntime).catch(() => null))
    );
    for (const q of safetyEnriched) {
      if (!q) continue;
      built.push(q);
      if (built.length >= count) break;
    }
  }

  if (built.length === 0) {
    throw new Error(
      validType === "bgm"
        ? "当前随机抽到的冷门条目暂无可用音轨，请点击重试或切换题库"
        : "当前筛选条件下没有找到合适的动画题目，请换一个题库或难度重试"
    );
  }

  const finalQuestions = built.slice(0, count);
  if (!includeChoices) return finalQuestions;

  const usedCounts = new Map();
  const avoidAnswerKeys = new Set(finalQuestions.map((q) => q.franchiseKey).filter(Boolean));
  const softAvoidKeys = new Set(
    (Array.isArray(avoidChoiceTitles) ? avoidChoiceTitles : [])
      .map((t) => extractFranchiseKey(toSimplifiedSync(String(t || ""))))
      .filter(Boolean)
  );
  return finalQuestions.map((q) =>
    attachChoices(q, distractorPool, null, { usedCounts, avoidAnswerKeys, softAvoidKeys })
  );
}

// V2 GLOBAL DAILY CHALLENGE (5 deterministic rounds per Asia/Shanghai calendar day, cached 24h)
export function getTodayShanghaiInfo() {
  const nowUtc8 = new Date(Date.now() + 8 * 60 * 60 * 1000);
  const y = nowUtc8.getUTCFullYear();
  const m = String(nowUtc8.getUTCMonth() + 1).padStart(2, "0");
  const d = String(nowUtc8.getUTCDate()).padStart(2, "0");
  const dateKey = `${y}-${m}-${d}`;
  const epoch = Date.UTC(2026, 0, 1);
  const todayUtc = Date.UTC(y, nowUtc8.getUTCMonth(), nowUtc8.getUTCDate());
  const dayNumber = Math.max(1, Math.floor((todayUtc - epoch) / 86400000) + 1);
  return { dateKey, dayNumber };
}

export async function generateDailyChallenge(adminRuntime = null) {
  await ensureT2SDict();
  const { dateKey, dayNumber } = getTodayShanghaiInfo();
  const cacheUrl = `https://cache.bgm-guess.internal/daily-challenge/v4/${dateKey}`;
  let cacheReq = null;
  if (typeof caches !== "undefined" && caches.default) {
    cacheReq = new Request(cacheUrl, { method: "GET" });
    const cached = await caches.default.match(cacheReq);
    if (cached) return cached.json();
  }

  const rng = makeSeededRng(`bgm-daily-v2:${dateKey}`);
  const pickedIds = seededShuffle(DAILY_ICONIC_IDS, rng).slice(0, 26);
  const subjectsRaw = await Promise.all(pickedIds.map((id) => getSubjectById(id).catch(() => null)));
  const subjects = subjectsRaw.filter((s) => s && s.type === 2);
  const fallbackPool = subjects.length >= 12 ? subjects : EMERGENCY_SYNOPSIS_SUBJECTS;

  const distractorPool = fallbackPool.map((raw) => {
    const title = raw.name_cn ? toSimplifiedSync(raw.name_cn.trim()) : String(raw.name || "").trim();
    return {
      id: raw.id,
      displayTitle: title,
      originalTitle: raw.name || title,
      year: raw.date ? String(raw.date).slice(0, 4) : "未知",
      franchiseKey: extractFranchiseKey(title) || extractFranchiseKey(raw.name),
    };
  });

  const finaleModes = ["bgm", "emoji", "cover", "synopsis"];
  const plan = [
    { kind: "synopsis", difficulty: "easy" },
    { kind: "bgm", difficulty: "normal" },
    { kind: "emoji", difficulty: "normal" },
    { kind: "cover", difficulty: "normal" },
    { kind: finaleModes[dayNumber % finaleModes.length], difficulty: "hard" },
  ];

  await prewarmKnownThemesBatch(fallbackPool.slice(0, 6), "normal").catch(() => {});

  const usedFranchises = new Set();
  const rawDailyQuestions = [];
  let ptr = 0;

  for (const step of plan) {
    let q = null;
    let tries = 0;
    while (!q && ptr < fallbackPool.length && tries < 4) {
      const subj = fallbackPool[ptr++];
      const title = subj.name_cn ? toSimplifiedSync(subj.name_cn.trim()) : String(subj.name || "").trim();
      const fk = extractFranchiseKey(title) || extractFranchiseKey(subj.name);
      if (usedFranchises.has(fk)) continue;
      tries += 1;
      const cand = await enrichQuestion(subj, step.difficulty, step.kind, adminRuntime).catch(() => null);
      if (cand) {
        usedFranchises.add(fk);
        q = cand;
      }
    }
    if (!q && fallbackPool.length > 0) {
      const alt = fallbackPool.find((s) => !usedFranchises.has(extractFranchiseKey(s.name_cn || s.name))) || fallbackPool[0];
      const fallbackKind = step.kind === "bgm" ? "emoji" : "synopsis";
      const cand = await enrichQuestion(alt, step.difficulty, fallbackKind, adminRuntime).catch(() => null);
      if (cand) {
        usedFranchises.add(cand.franchiseKey);
        q = cand;
      }
    }
    if (q) rawDailyQuestions.push(q);
  }

  const dailyUsedCounts = new Map();
  const dailyAnswerKeys = new Set(rawDailyQuestions.map((q) => q.franchiseKey).filter(Boolean));
  const dailyQuestions = rawDailyQuestions.map((q) =>
    attachChoices(q, distractorPool, rng, { usedCounts: dailyUsedCounts, avoidAnswerKeys: dailyAnswerKeys })
  );

  const bundle = { dateKey, dayNumber, questions: dailyQuestions };
  if (cacheReq && dailyQuestions.length >= 5 && typeof caches !== "undefined" && caches.default) {
    await caches.default
      .put(
        cacheReq,
        new Response(JSON.stringify(bundle), {
          headers: { "Content-Type": "application/json", "Cache-Control": "public, max-age=86400" },
        })
      )
      .catch(() => {});
  }
  return bundle;
}

export function checkGuess(question, { guessText = "", guessSubjectId = null, guessTitle = "" } = {}) {
  if (guessSubjectId && Number(guessSubjectId) === Number(question.id)) return true;

  const accepted = new Set(question.acceptedNormalized || []);
  if (question.franchiseKey) accepted.add(question.franchiseKey);

  const candidates = [guessText, guessTitle]
    .filter(Boolean)
    .flatMap((x) => [x, toSimplifiedSync(x)]);
  for (const raw of candidates) {
    const norm = normalizeTitle(raw);
    if (!norm) continue;
    if (accepted.has(norm)) return true;

    const guessFk = extractFranchiseKey(raw);
    if (guessFk && guessFk.length >= 2 && accepted.has(guessFk)) return true;

    for (const acc of accepted) {
      if (acc.length >= 4 && norm.length >= 4) {
        if (acc.includes(norm) && norm.length / acc.length >= 0.65) return true;
        if (norm.includes(acc) && acc.length / norm.length >= 0.6) return true;
      }
    }
  }
  return false;
}

export function serializePublicQuestion(question, hintLevel = 0, includeChoices = false) {
  const isCover = question.kind === "cover";
  const coverProxy = question.coverUrl ? `/api/img?url=${encodeURIComponent(question.coverUrl)}` : "";

  const payload = {
    id: question.id,
    kind: question.kind || "synopsis",
    difficulty: question.difficulty || "easy",
    scoreMultiplier: question.scoreMultiplier || 1,
    shortClue: question.kind === "synopsis" ? question.shortClue : "",
    audio:
      question.kind === "bgm" && question.audio
        ? {
            videoIds: question.audio.videoIds || [],
            previewUrls: question.audio.previewUrls || [],
            m4aHints: question.audio.m4aHints || [],
            relationLabel: question.audio.relationLabel,
            startSec: question.audio.startSec,
            clipSeconds: question.audio.clipSeconds,
            source: question.audio.source,
          }
        : null,
    emoji:
      question.kind === "emoji" && question.emoji
        ? {
            icons: question.emoji.icons || [],
            isCurated: Boolean(question.emoji.isCurated),
          }
        : null,
    cover:
      isCover && coverProxy
        ? {
            imageUrl: coverProxy,
            pixelBlock: question.coverMeta?.pixelBlock || 16,
            zoom: question.coverMeta?.zoom || 1.2,
            focalX: question.coverMeta?.focalX || 0.5,
            focalY: question.coverMeta?.focalY || 0.4,
            revealStep: hintLevel,
          }
        : null,
    hintLevel,
    choices: includeChoices ? question.choices || [] : undefined,
    hints: {},
  };

  if (hintLevel >= 1) {
    payload.hints.year = question.year;
    payload.hints.platform = question.platform;
    payload.hints.score = question.score;
    payload.hints.tags = question.tags;
    if (question.kind === "bgm" && question.audio) {
      payload.hints.relationLabel = question.audio.relationLabel;
    }
    if (question.kind === "emoji" && question.emoji?.bonusIcon) {
      payload.hints.bonusEmoji = question.emoji.bonusIcon;
    }
  }
  if (hintLevel >= 2) {
    payload.hints.studio = question.studio;
    payload.hints.sourceHint = question.sourceHint;
    payload.hints.eps = question.eps;
    if (question.kind === "bgm") {
      payload.hints.songHint = question.audio?.safeSongHint || "";
      payload.hints.extraClue = question.shortClue || "";
    } else if (question.kind === "emoji" || question.kind === "cover") {
      payload.hints.extraClue = question.shortClue || "";
    } else {
      payload.hints.extraClue = question.extraClue;
    }
    if (!isCover) {
      payload.hints.coverProxyUrl = coverProxy;
    }
  }
  if (hintLevel >= 3) {
    payload.hints.maskedTitle = question.maskedTitle;
  }

  return payload;
}

export function serializeRevealQuestion(question) {
  return {
    id: question.id,
    kind: question.kind || "synopsis",
    displayTitle: question.displayTitle,
    originalTitle: question.originalTitle,
    shortClue: question.shortClue,
    fullSummary: question.fullSummary,
    year: question.year,
    platform: question.platform,
    score: question.score,
    rank: question.rank,
    eps: question.eps,
    studio: question.studio,
    tags: question.tags,
    aliases: question.aliases,
    coverProxyUrl: question.coverUrl
      ? `/api/img?url=${encodeURIComponent(question.coverUrl)}`
      : "",
    bgmUrl: question.bgmUrl,
    audioReveal: question.audio
      ? {
          relationLabel: question.audio.relationLabel,
          songTitle: question.audio.songTitle,
          artist: question.audio.artist,
          ytMusicUrl: question.audio.ytMusicUrl,
          source: question.audio.source,
        }
      : null,
    emojiReveal: question.emoji
      ? {
          icons: question.emoji.icons || [],
          bonusIcon: question.emoji.bonusIcon || "",
          explain: question.emoji.explain || "",
          isCurated: Boolean(question.emoji.isCurated),
        }
      : null,
  };
}
