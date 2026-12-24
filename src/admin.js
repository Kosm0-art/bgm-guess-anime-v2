// V2 Admin Pro: Web Crypto HMAC Auth, SQLite Store, 4-Mode Preview (Synopsis/BGM/Emoji/Cover),
// Custom Emoji Overrides, JSON Pack Export/Import, and Dark-Mode Dashboard UI

const COOKIE_NAME = "bgm_admin_v2_sess";
const SESSION_TTL_MS = 24 * 60 * 60 * 1000;

export const DEFAULT_ADMIN_CONFIG = {
  siteTitle: "一句话猜番 Pro",
  announcement: "",
  allowRoomCreate: true,
  defaultGameType: "synopsis",
  defaultDifficulty: "easy",
  defaultAnswerMode: "choice",
};

function toHex(buf) {
  return Array.from(new Uint8Array(buf))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

function timingSafeEqualStr(a, b) {
  const enc = new TextEncoder();
  const ab = enc.encode(String(a || ""));
  const bb = enc.encode(String(b || ""));
  if (ab.length !== bb.length) return false;
  if (typeof crypto.subtle.timingSafeEqual === "function") {
    return crypto.subtle.timingSafeEqual(ab, bb);
  }
  let diff = 0;
  for (let i = 0; i < ab.length; i++) diff |= ab[i] ^ bb[i];
  return diff === 0;
}

async function sha256Hex(str) {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(str));
  return toHex(buf);
}

async function hmacSignHex(secret, message) {
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const sig = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(message));
  return toHex(sig);
}

export async function hashPassword(password, salt = "", iterations = 10000) {
  const useSalt = salt || toHex(crypto.getRandomValues(new Uint8Array(16)));
  const useIter = Number.isInteger(iterations) && iterations >= 1000 && iterations <= 100000 ? iterations : 10000;
  const keyMaterial = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(String(password)),
    { name: "PBKDF2" },
    false,
    ["deriveBits"]
  );
  const bits = await crypto.subtle.deriveBits(
    { name: "PBKDF2", salt: new TextEncoder().encode(useSalt), iterations: useIter, hash: "SHA-256" },
    keyMaterial,
    256
  );
  return { salt: useSalt, hash: toHex(bits), iterations: useIter };
}

export async function verifyPassword(inputPassword, storedAuth, envFallbackSecret) {
  const pwd = String(inputPassword || "");
  if (!pwd) return false;
  if (storedAuth && storedAuth.salt && storedAuth.hash) {
    const derived = await hashPassword(pwd, storedAuth.salt, storedAuth.iterations || 10000);
    return timingSafeEqualStr(derived.hash, storedAuth.hash);
  }
  if (envFallbackSecret) {
    const a = await sha256Hex(pwd);
    const b = await sha256Hex(String(envFallbackSecret));
    return timingSafeEqualStr(a, b);
  }
  return false;
}

export async function createSessionCookie(sessionSecret) {
  const exp = Date.now() + SESSION_TTL_MS;
  const nonce = toHex(crypto.getRandomValues(new Uint8Array(12)));
  const payload = `${exp}.${nonce}`;
  const sig = await hmacSignHex(sessionSecret, payload);
  const token = `${payload}.${sig}`;
  return `${COOKIE_NAME}=${token}; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=${Math.floor(SESSION_TTL_MS / 1000)}`;
}

export function clearSessionCookie() {
  return `${COOKIE_NAME}=; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=0`;
}

export async function verifySessionRequest(request, sessionSecret) {
  if (!sessionSecret) return false;
  const cookieHeader = request.headers.get("Cookie") || "";
  const match = cookieHeader.match(new RegExp(`(?:^|;\\s*)${COOKIE_NAME}=([^;]+)`));
  if (!match) return false;
  const parts = match[1].split(".");
  if (parts.length !== 3) return false;
  const [expStr, nonce, sig] = parts;
  const exp = Number(expStr);
  if (!Number.isFinite(exp) || Date.now() > exp) return false;
  const expectedSig = await hmacSignHex(sessionSecret, `${expStr}.${nonce}`);
  return timingSafeEqualStr(sig, expectedSig);
}

export function extractYoutubeVideoId(input) {
  const s = String(input || "").trim();
  if (!s) return "";
  if (/^[A-Za-z0-9_-]{11}$/.test(s)) return s;
  try {
    const u = new URL(s);
    if (u.hostname.includes("youtu.be")) {
      const seg = u.pathname.replace(/^\//, "").slice(0, 11);
      return /^[A-Za-z0-9_-]{11}$/.test(seg) ? seg : "";
    }
    const v = u.searchParams.get("v");
    if (v && /^[A-Za-z0-9_-]{11}$/.test(v)) return v;
    const m = u.pathname.match(/\/(?:embed|shorts|live)\/([A-Za-z0-9_-]{11})/);
    if (m) return m[1];
  } catch {}
  return "";
}

function loadAdminData(sql) {
  const rows = sql.exec("SELECT v FROM room_kv WHERE k = 'admin_data'").toArray();
  const base = {
    config: { ...DEFAULT_ADMIN_CONFIG },
    auth: null,
    blacklist: [],
    curated: [],
    rooms: {},
    stats: { soloQuestions: 0, roomsCreated: 0, startedAt: Date.now() },
  };
  if (rows.length === 0) return base;
  try {
    const parsed = JSON.parse(rows[0].v);
    return {
      ...base,
      ...parsed,
      config: { ...DEFAULT_ADMIN_CONFIG, ...(parsed.config || {}) },
      stats: { ...base.stats, ...(parsed.stats || {}) },
      rooms: parsed.rooms || {},
      blacklist: Array.isArray(parsed.blacklist) ? parsed.blacklist : [],
      curated: Array.isArray(parsed.curated) ? parsed.curated : [],
    };
  } catch {
    return base;
  }
}

function saveAdminData(sql, data) {
  sql.exec("INSERT OR REPLACE INTO room_kv (k, v) VALUES ('admin_data', ?)", JSON.stringify(data));
}

function pruneStaleRooms(data) {
  const cutoff = Date.now() - 4 * 60 * 60 * 1000;
  for (const [code, r] of Object.entries(data.rooms)) {
    if (!r || (r.updatedAt || 0) < cutoff) delete data.rooms[code];
  }
}

function sanitizeCuratedItem(body) {
  const id = Number(body?.id);
  if (!Number.isInteger(id) || id <= 0) return null;
  const vid = extractYoutubeVideoId(body.customVideoId || "");
  return {
    id,
    title: String(body.title || `条目 #${id}`).slice(0, 80),
    customSynopsis: String(body.customSynopsis || "").trim().slice(0, 260),
    customEmojis: String(body.customEmojis || "").trim().slice(0, 48),
    customEmojiExplain: String(body.customEmojiExplain || "").trim().slice(0, 140),
    customVideoId: vid,
    customStartSec: Math.max(0, Math.min(600, Number(body.customStartSec) || 0)),
    customSongTitle: String(body.customSongTitle || "").trim().slice(0, 80),
    customRelation: String(body.customRelation || "").trim().slice(0, 20),
    addedAt: Date.now(),
  };
}

export async function handleAdminStoreRequest(sql, request) {
  const url = new URL(request.url);
  const p = url.pathname;
  const data = loadAdminData(sql);

  if (request.method === "GET" && p === "/__admin/runtime") {
    const overrides = {};
    const curatedIds = [];
    for (const item of data.curated) {
      curatedIds.push(item.id);
      overrides[item.id] = item;
    }
    return Response.json({
      config: data.config,
      blacklistIds: data.blacklist.map((b) => b.id),
      curatedIds,
      overrides,
    });
  }

  if (request.method === "GET" && p === "/__admin/full") {
    pruneStaleRooms(data);
    saveAdminData(sql, data);
    const roomsList = Object.values(data.rooms).sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
    return Response.json({
      config: data.config,
      hasCustomPassword: Boolean(data.auth && data.auth.hash),
      auth: data.auth,
      blacklist: data.blacklist,
      curated: data.curated,
      rooms: roomsList,
      stats: data.stats,
    });
  }

  if (request.method === "POST" && p === "/__admin/room-event") {
    const body = await request.json().catch(() => ({}));
    if (body.action === "remove" && body.code) {
      delete data.rooms[body.code];
    } else if (body.code) {
      if (body.isNew) data.stats.roomsCreated = (data.stats.roomsCreated || 0) + 1;
      data.rooms[body.code] = {
        code: body.code,
        phase: body.phase || "lobby",
        onlineCount: Number(body.onlineCount || 0),
        totalPlayers: Number(body.totalPlayers || 0),
        hostName: String(body.hostName || ""),
        gameType: body.gameType || "mixed",
        difficulty: body.difficulty || "easy",
        updatedAt: Date.now(),
      };
    }
    pruneStaleRooms(data);
    saveAdminData(sql, data);
    return Response.json({ ok: true });
  }

  if (request.method === "POST" && p === "/__admin/stat-solo") {
    data.stats.soloQuestions = (data.stats.soloQuestions || 0) + 1;
    saveAdminData(sql, data);
    return Response.json({ ok: true });
  }

  if (request.method === "POST" && p === "/__admin/config") {
    const body = await request.json().catch(() => ({}));
    data.config = {
      siteTitle: String(body.siteTitle || "一句话猜番 Pro").trim().slice(0, 24) || "一句话猜番 Pro",
      announcement: String(body.announcement || "").trim().slice(0, 200),
      allowRoomCreate: body.allowRoomCreate !== false,
      defaultGameType: ["synopsis", "bgm", "emoji", "cover", "mixed"].includes(body.defaultGameType) ? body.defaultGameType : "synopsis",
      defaultDifficulty: ["easy", "normal", "hard"].includes(body.defaultDifficulty) ? body.defaultDifficulty : "easy",
      defaultAnswerMode: body.defaultAnswerMode === "input" ? "input" : "choice",
    };
    saveAdminData(sql, data);
    return Response.json({ ok: true, config: data.config });
  }

  if (request.method === "POST" && p === "/__admin/password") {
    const body = await request.json().catch(() => ({}));
    if (!body.salt || !body.hash) return Response.json({ error: "Invalid hash" }, { status: 400 });
    data.auth = {
      salt: body.salt,
      hash: body.hash,
      iterations: Number(body.iterations) || 10000,
      updatedAt: Date.now(),
    };
    saveAdminData(sql, data);
    return Response.json({ ok: true });
  }

  if (request.method === "POST" && p === "/__admin/blacklist") {
    const body = await request.json().catch(() => ({}));
    const id = Number(body.id);
    if (!Number.isInteger(id) || id <= 0) return Response.json({ error: "无效条目 ID" }, { status: 400 });
    data.blacklist = data.blacklist.filter((b) => b.id !== id);
    data.blacklist.unshift({
      id,
      title: String(body.title || `条目 #${id}`).slice(0, 60),
      reason: String(body.reason || "").slice(0, 80),
      addedAt: Date.now(),
    });
    saveAdminData(sql, data);
    return Response.json({ ok: true, blacklist: data.blacklist });
  }

  if (request.method === "DELETE" && p.startsWith("/__admin/blacklist/")) {
    const id = Number(p.split("/").pop());
    data.blacklist = data.blacklist.filter((b) => b.id !== id);
    saveAdminData(sql, data);
    return Response.json({ ok: true, blacklist: data.blacklist });
  }

  if (request.method === "POST" && p === "/__admin/curated") {
    const body = await request.json().catch(() => ({}));
    const item = sanitizeCuratedItem(body);
    if (!item) return Response.json({ error: "无效条目 ID" }, { status: 400 });
    data.curated = data.curated.filter((c) => c.id !== item.id);
    data.curated.unshift(item);
    saveAdminData(sql, data);
    return Response.json({ ok: true, curated: data.curated });
  }

  if (request.method === "POST" && p === "/__admin/curated/import") {
    const body = await request.json().catch(() => ({}));
    const items = Array.isArray(body.items) ? body.items : Array.isArray(body) ? body : [];
    let added = 0;
    for (const raw of items.slice(0, 120)) {
      const item = sanitizeCuratedItem(raw);
      if (!item) continue;
      data.curated = data.curated.filter((c) => c.id !== item.id);
      data.curated.unshift(item);
      added += 1;
    }
    saveAdminData(sql, data);
    return Response.json({ ok: true, added, total: data.curated.length, curated: data.curated });
  }

  if (request.method === "DELETE" && p.startsWith("/__admin/curated/")) {
    const id = Number(p.split("/").pop());
    data.curated = data.curated.filter((c) => c.id !== id);
    saveAdminData(sql, data);
    return Response.json({ ok: true, curated: data.curated });
  }

  return new Response("Not Found", { status: 404 });
}

const ADMIN_TEMPLATE = `<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>管理后台 Pro · 一句话猜番</title>
  <style>
    :root {
      --bg: #FFF9F2; --dot: #E8D6C3; --paper: #FFFFFF; --paper-soft: #FFF2E6;
      --ink: #1C1924; --ink-muted: #5A5568; --line: #EFE7DE;
      --pink: #F06478; --pink-dark: #D9485E; --pink-soft: #FFE4E8;
      --blue: #2563EB; --blue-soft: #DBEAFE;
      --purple: #7C3AED; --purple-soft: #EDE9FE;
      --gold: #F59E0B; --gold-soft: #FEF3C7;
      --green: #10B981; --green-soft: #D1FAE5;
      --red: #EF4444; --red-soft: #FEE2E2;
      --border: 2.5px solid #1C1924;
      --shadow: 4px 4px 0 #1C1924;
      --shadow-sm: 2.5px 2.5px 0 #1C1924;
      --radius: 16px;
    }
    html[data-theme="dark"] {
      --bg: #12101A; --dot: #26213A; --paper: #1B1828; --paper-soft: #252038;
      --ink: #F5F2FF; --ink-muted: #ABA4C4; --line: #302A47;
      --pink-soft: #431B29; --blue-soft: #1B2B4B; --purple-soft: #2D1F4F;
      --gold-soft: #3D2E12; --green-soft: #113529; --red-soft: #42191E;
      --border: 2.5px solid #3B3457;
      --shadow: 4px 4px 0 #090710;
      --shadow-sm: 2.5px 2.5px 0 #090710;
    }
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      font-family: "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", "Noto Sans SC", -apple-system, sans-serif;
      background-color: var(--bg);
      background-image: radial-gradient(var(--dot) 1.25px, transparent 1.25px);
      background-size: 20px 20px;
      color: var(--ink);
      min-height: 100vh;
      line-height: 1.55;
    }
    .shell { max-width: 1140px; margin: 0 auto; padding: 18px 16px 60px; }
    .topbar {
      display: flex; align-items: center; justify-content: space-between; gap: 12px; flex-wrap: wrap;
      background: var(--paper); border: var(--border); border-radius: var(--radius);
      box-shadow: var(--shadow); padding: 12px 18px; margin-bottom: 20px;
    }
    .brand { display: flex; align-items: center; gap: 10px; font-size: 19px; font-weight: 900; }
    .badge { background: var(--pink); color: #fff; font-size: 12px; font-weight: 900; padding: 4px 9px; border-radius: 8px; border: 2px solid var(--ink); }
    .btn {
      display: inline-flex; align-items: center; justify-content: center; gap: 6px;
      font-family: inherit; font-weight: 800; font-size: 13px; padding: 9px 14px;
      border-radius: 11px; border: var(--border); box-shadow: var(--shadow-sm);
      background: var(--paper); color: var(--ink); cursor: pointer; text-decoration: none; white-space: nowrap;
    }
    .btn:hover:not(:disabled) { transform: translate(-1px, -1px); box-shadow: 4px 4px 0 var(--ink); }
    .btn:disabled { opacity: 0.55; cursor: not-allowed; }
    .btn-primary { background: var(--pink); color: #fff; }
    .btn-blue { background: var(--blue); color: #fff; }
    .btn-purple { background: var(--purple); color: #fff; }
    .btn-green { background: var(--green); color: #fff; }
    .btn-red { background: var(--red); color: #fff; }
    .btn-gold { background: var(--gold); color: #1C1924; }
    .btn-soft { background: var(--paper-soft); }
    .btn-sm { padding: 6px 10px; font-size: 12px; border-radius: 9px; }
    .card { background: var(--paper); border: var(--border); border-radius: var(--radius); box-shadow: var(--shadow); padding: 20px; margin-bottom: 18px; }
    .card h2 { font-size: 18px; font-weight: 900; margin-bottom: 12px; display: flex; align-items: center; gap: 8px; }
    .muted { color: var(--ink-muted); font-size: 13px; }
    .stats-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(170px, 1fr)); gap: 12px; margin-bottom: 18px; }
    .stat-card { background: var(--paper); border: var(--border); border-radius: 14px; box-shadow: var(--shadow-sm); padding: 14px 16px; }
    .stat-card .num { font-size: 26px; font-weight: 900; color: var(--pink); margin-top: 2px; font-variant-numeric: tabular-nums; }
    .tabs { display: flex; gap: 8px; flex-wrap: wrap; margin-bottom: 16px; }
    .tab-btn.active { background: var(--pink); color: #fff; }
    .grid-2 { display: grid; grid-template-columns: repeat(auto-fit, minmax(260px, 1fr)); gap: 14px; }
    .field { display: flex; flex-direction: column; gap: 5px; margin-bottom: 12px; }
    .field label { font-size: 12px; font-weight: 800; color: var(--ink-muted); }
    .input, .select, .textarea {
      width: 100%; font-family: inherit; font-size: 14px; font-weight: 600;
      padding: 9px 12px; border-radius: 11px; border: var(--border); background: var(--paper); color: var(--ink); outline: none;
    }
    .textarea { min-height: 76px; resize: vertical; }
    .input:focus, .select:focus, .textarea:focus { border-color: var(--pink); box-shadow: 0 0 0 3px var(--pink-soft); }
    table { width: 100%; border-collapse: collapse; font-size: 13px; }
    th, td { text-align: left; padding: 10px 8px; border-bottom: 1.5px solid var(--line); vertical-align: middle; }
    th { font-size: 12px; color: var(--ink-muted); font-weight: 800; }
    .pill { display: inline-block; padding: 2px 8px; border-radius: 7px; border: 1.5px solid var(--ink); font-size: 11px; font-weight: 800; background: var(--paper-soft); }
    .pill-green { background: var(--green-soft); }
    .pill-gold { background: var(--gold-soft); }
    .pill-purple { background: var(--purple-soft); }
    .preview-box { background: var(--paper-soft); border: 2px dashed var(--ink); border-radius: 14px; padding: 14px; margin-top: 12px; font-size: 13px; display: grid; grid-template-columns: 92px 1fr; gap: 14px; }
    .preview-cover { width: 92px; height: 128px; object-fit: cover; border-radius: 10px; border: 2px solid var(--ink); background: #222; }
    .suggest-list { border: var(--border); border-radius: 12px; background: var(--paper); margin-top: 6px; max-height: 220px; overflow-y: auto; }
    .suggest-row { padding: 8px 12px; border-bottom: 1px solid var(--line); cursor: pointer; display: flex; justify-content: space-between; gap: 8px; }
    .suggest-row:hover { background: var(--pink-soft); }
    .row-actions { display: flex; gap: 6px; flex-wrap: wrap; align-items: center; }
    .toast-wrap { position: fixed; bottom: 20px; left: 50%; transform: translateX(-50%); z-index: 999; }
    .toast { background: #1C1924; color: #fff; padding: 10px 18px; border-radius: 12px; font-size: 14px; font-weight: 700; margin-top: 6px; border: 2px solid #F06478; }
    .login-box { max-width: 420px; margin: 48px auto; }
    .hidden { display: none !important; }
    @media (max-width: 640px) { .preview-box { grid-template-columns: 1fr; } }
  </style>
</head>
<body>
  <div class="shell">
    <header class="topbar">
      <div class="brand">
        <span class="badge">ADMIN PRO</span>
        <span>一句话猜番 Pro · 管理员后台</span>
      </div>
      <div class="row-actions">
        <button class="btn btn-sm" id="themeBtn">🌙 暗夜</button>
        <a class="btn btn-soft" href="/">← 返回游戏首页</a>
        <button class="btn btn-sm hidden" id="refreshBtn">🔄 刷新</button>
        <button class="btn btn-sm btn-red hidden" id="logoutBtn">退出</button>
      </div>
    </header>
    <main id="adminRoot"></main>
  </div>
  <div class="toast-wrap" id="toastWrap"></div>

  <script>
    const INITIAL_AUTH = __IS_AUTH__;
    const state = { authed: INITIAL_AUTH, tab: "rooms", data: null, preview: null, searchItems: [] };
    const root = document.getElementById("adminRoot");

    function applyTheme(t) {
      document.documentElement.dataset.theme = t;
      localStorage.setItem("bgm_v2_theme", t);
      document.getElementById("themeBtn").textContent = t === "dark" ? "☀️ 日间" : "🌙 暗夜";
    }
    applyTheme(localStorage.getItem("bgm_v2_theme") || "light");
    document.getElementById("themeBtn").onclick = function() {
      applyTheme(document.documentElement.dataset.theme === "dark" ? "light" : "dark");
    };

    function esc(s) {
      return String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
    }
    function toast(msg) {
      const w = document.getElementById("toastWrap");
      const el = document.createElement("div");
      el.className = "toast"; el.textContent = msg; w.appendChild(el);
      setTimeout(function() { el.remove(); }, 2600);
    }
    function fmtTime(ts) {
      if (!ts) return "-";
      const d = new Date(ts);
      return String(d.getHours()).padStart(2, "0") + ":" + String(d.getMinutes()).padStart(2, "0") + ":" + String(d.getSeconds()).padStart(2, "0");
    }

    document.getElementById("refreshBtn").onclick = function() { loadOverview(); };
    document.getElementById("logoutBtn").onclick = async function() {
      await fetch("/api/admin/logout", { method: "POST" });
      state.authed = false; state.data = null; render();
    };

    async function loadOverview() {
      const resp = await fetch("/api/admin/overview");
      if (resp.status === 401) { state.authed = false; render(); return; }
      const json = await resp.json();
      if (!resp.ok) { toast(json.error || "加载失败"); return; }
      state.data = json;
      state.authed = true;
      render();
    }

    function renderLogin() {
      document.getElementById("refreshBtn").classList.add("hidden");
      document.getElementById("logoutBtn").classList.add("hidden");
      root.innerHTML =
        '<section class="card login-box">' +
          '<h2>🔐 管理员登录</h2>' +
          '<p class="muted" style="margin-bottom:14px;">管理实时联机房间、自定义团建专场（简介/BGM/Emoji 覆写与 JSON 导入导出）、黑名单与站点公告。</p>' +
          '<div class="field"><label>管理员密码</label><input class="input" type="password" id="pwdInput" placeholder="输入管理员密码" /></div>' +
          '<button class="btn btn-primary" style="width:100%;" id="loginSubmitBtn">登录管理后台</button>' +
        '</section>';
      const inp = document.getElementById("pwdInput");
      async function doLogin() {
        const pwd = inp.value.trim(); if (!pwd) return;
        const resp = await fetch("/api/admin/login", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ password: pwd }) });
        const data = await resp.json();
        if (!resp.ok) { toast(data.error || "密码错误"); return; }
        toast("登录成功！"); loadOverview();
      }
      document.getElementById("loginSubmitBtn").onclick = doLogin;
      inp.addEventListener("keydown", function(e) { if (e.key === "Enter") doLogin(); });
      inp.focus();
    }

    function renderDashboard() {
      document.getElementById("refreshBtn").classList.remove("hidden");
      document.getElementById("logoutBtn").classList.remove("hidden");
      const d = state.data;
      if (!d) { root.innerHTML = '<div class="card">正在加载后台数据…</div>'; return; }

      const activeRooms = (d.rooms || []).filter(function(r) { return r.onlineCount > 0; });
      const totalOnline = activeRooms.reduce(function(acc, r) { return acc + (r.onlineCount || 0); }, 0);
      const t2sInfo = d.t2s && d.t2s.loaded ? (d.t2s.source === "opencc" ? "OpenCC (" + d.t2s.chars + "字)" : "内置词表") : "未初始化";

      let bodyHtml = "";
      if (state.tab === "rooms") {
        const rowsHtml = (d.rooms || []).length
          ? d.rooms.map(function(r) {
              const shareUrl = location.origin + "/room/" + r.code;
              return '<tr>' +
                '<td><strong>' + esc(r.code) + '</strong></td>' +
                '<td><span class="pill ' + (r.phase === 'playing' ? 'pill-green' : r.phase === 'lobby' ? 'pill-gold' : '') + '">' + esc(r.phase) + '</span></td>' +
                '<td>' + esc(r.onlineCount) + ' / ' + esc(r.totalPlayers) + '</td>' +
                '<td>' + esc(r.hostName || "-") + '</td>' +
                '<td><span class="pill pill-purple">' + esc(r.gameType) + '</span> <span class="pill">' + esc(r.difficulty) + '</span></td>' +
                '<td>' + fmtTime(r.updatedAt) + '</td>' +
                '<td class="row-actions"><a class="btn btn-sm btn-soft" href="' + esc(shareUrl) + '" target="_blank">进入</a><button class="btn btn-sm btn-red close-room-btn" data-code="' + esc(r.code) + '">解散</button></td></tr>';
            }).join("")
          : '<tr><td colspan="7" class="muted" style="text-align:center;padding:24px;">最近 4 小时暂无活跃联机房间</td></tr>';

        bodyHtml =
          '<section class="card">' +
            '<div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:8px;">' +
              '<h2 style="margin-bottom:0;">📡 实时联机房间监控</h2>' +
              '<button class="btn btn-sm btn-primary" id="adminCreateRoomBtn">🚀 管理员一键开团建房</button>' +
            '</div>' +
            '<div style="overflow-x:auto;"><table><thead><tr><th>房间码</th><th>阶段</th><th>在线/总计</th><th>房主</th><th>模式/难度</th><th>最近活跃</th><th>操作</th></tr></thead><tbody>' + rowsHtml + '</tbody></table></div>' +
          '</section>';
      } else if (state.tab === "curated") {
        const pv = state.preview;
        const audioTestUrl = pv && pv.audio && pv.audio.previewUrls && pv.audio.previewUrls[0]
          ? "/api/audio?url=" + encodeURIComponent(pv.audio.previewUrls[0])
          : "";
        const previewHtml = pv
          ? '<div class="preview-box">' +
              (pv.coverProxyUrl ? '<img class="preview-cover" src="' + esc(pv.coverProxyUrl) + '" alt="" />' : '<div class="preview-cover"></div>') +
              '<div>' +
                '<strong>🧪 四模式实时预览：' + esc(pv.displayTitle) + '（#' + pv.id + '）</strong>' +
                '<div style="margin-top:6px;"><strong>🟢 简单简介：</strong>' + esc(pv.easyClue || "无") + '</div>' +
                '<div style="margin-top:3px;"><strong>🟡 普通简介：</strong>' + esc(pv.normalClue || "无") + '</div>' +
                '<div style="margin-top:3px;"><strong>🔴 困难简介：</strong>' + esc(pv.hardClue || "无") + '</div>' +
                '<div style="margin-top:5px;"><strong>🧩 Emoji 题：</strong>' + esc((pv.emoji && pv.emoji.easy ? pv.emoji.easy.join(" ") : "")) + ' <span class="muted">(' + esc(pv.emoji ? pv.emoji.explain : "") + ')</span></div>' +
                '<div style="margin-top:5px;"><strong>🎵 AnimeThemes 音轨：</strong>' +
                  (pv.audio ? esc(pv.audio.relationLabel) + ' · 《' + esc(pv.audio.songTitle) + '》' + (pv.audio.artist ? ' · ' + esc(pv.audio.artist) : '') : '暂未自动匹配') +
                '</div>' +
                (audioTestUrl ? '<audio controls preload="none" src="' + esc(audioTestUrl) + '" style="margin-top:8px;height:34px;width:100%;max-width:340px;"></audio>' : '') +
              '</div>' +
            '</div>'
          : '';

        const listRows = (d.curated || []).length
          ? d.curated.map(function(c) {
              return '<tr>' +
                '<td><strong>#' + c.id + '</strong></td>' +
                '<td><strong>' + esc(c.title) + '</strong></td>' +
                '<td>' + esc(c.customSynopsis || "自动简介") + '</td>' +
                '<td>' + esc(c.customEmojis || "自动/题库") + '</td>' +
                '<td>' + (c.customVideoId ? '自定义 (' + (c.customStartSec || 0) + 's)' : 'AnimeThemes 自动') + '</td>' +
                '<td class="row-actions"><button class="btn btn-sm btn-soft edit-cur-btn" data-id="' + c.id + '">编辑</button><button class="btn btn-sm btn-red del-cur-btn" data-id="' + c.id + '">删除</button></td></tr>';
            }).join("")
          : '<tr><td colspan="6" class="muted" style="text-align:center;padding:20px;">还没有添加精选条目，添加后全站会出现「⭐ 管理员精选专场」</td></tr>';

        bodyHtml =
          '<section class="card">' +
            '<h2>⭐ 自定义团建精选专场 & 全模式覆写</h2>' +
            '<div class="field"><label>搜索 Bangumi 动画</label>' +
              '<div style="display:flex;gap:8px;"><input class="input" id="curSearchInp" placeholder="搜番名，如 孤独摇滚、葬送的芙莉莲、进击的巨人" /><button class="btn btn-blue" id="curSearchBtn">搜索</button></div>' +
              '<div class="suggest-list ' + (state.searchItems.length ? '' : 'hidden') + '" id="curSuggestBox">' +
                state.searchItems.map(function(it) {
                  return '<div class="suggest-row cur-pick" data-id="' + it.id + '" data-title="' + esc(it.name_cn || it.name) + '"><span><strong>' + esc(it.name_cn || it.name) + '</strong> <span class="muted">#' + it.id + '</span></span><span class="muted">' + esc((it.date || "").slice(0, 4)) + '</span></div>';
                }).join("") +
              '</div></div>' +
            '<div class="grid-2">' +
              '<div class="field"><label>Bangumi 条目 ID（必填）</label><div style="display:flex;gap:6px;"><input class="input" id="curIdInp" placeholder="如 328609" /><button class="btn btn-gold" id="curPreviewBtn">🧪 四模式实时预览</button></div></div>' +
              '<div class="field"><label>番剧中文名</label><input class="input" id="curTitleInp" placeholder="如 孤独摇滚！" /></div>' +
            '</div>' +
            previewHtml +
            '<div class="field" style="margin-top:12px;"><label>自定义简介（可选，留空用自动无剧透简体简介）</label><textarea class="textarea" id="curSynInp" placeholder="填一句有梗的自定义简介"></textarea></div>' +
            '<div class="grid-2">' +
              '<div class="field"><label>自定义 Emoji 组合（可选，留空用默认题库）</label><input class="input" id="curEmojiInp" placeholder="如 🎸📦😰🎤" /></div>' +
              '<div class="field"><label>自定义 Emoji 解读（可选）</label><input class="input" id="curEmojiExpInp" placeholder="揭晓时显示的趣味解读" /></div>' +
              '<div class="field"><label>自定义 YouTube 视频ID/链接（可选，留空用 AnimeThemes 原版）</label><input class="input" id="curVidInp" placeholder="留空自动拉取 AnimeThemes.moe" /></div>' +
              '<div class="field"><label>自定义起播秒数</label><input class="input" type="number" id="curStartInp" value="12" min="0" max="600" /></div>' +
              '<div class="field"><label>曲目名称（可选）</label><input class="input" id="curSongInp" placeholder="如 青春コンプレックス" /></div>' +
              '<div class="field"><label>曲目类型标签</label><input class="input" id="curRelInp" value="片头曲" /></div>' +
            '</div>' +
            '<button class="btn btn-primary" id="saveCuratedBtn">💾 保存到精选专场</button>' +
          '</section>' +
          '<section class="card">' +
            '<div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:10px;">' +
              '<h2 style="margin-bottom:0;">📋 精选专场列表（' + (d.curated || []).length + ' 部）</h2>' +
              '<div class="row-actions">' +
                '<button class="btn btn-sm btn-soft" id="exportCurBtn">📤 导出 JSON 题包</button>' +
                '<button class="btn btn-sm btn-blue" id="importCurBtn">📥 导入 JSON 题包</button>' +
              '</div>' +
            '</div>' +
            '<div style="overflow-x:auto;"><table><thead><tr><th>ID</th><th>番剧</th><th>简介</th><th>Emoji</th><th>音轨</th><th>操作</th></tr></thead><tbody>' + listRows + '</tbody></table></div>' +
          '</section>';
      } else if (state.tab === "blacklist") {
        const blRows = (d.blacklist || []).length
          ? d.blacklist.map(function(b) {
              return '<tr><td><strong>#' + b.id + '</strong></td><td>' + esc(b.title) + '</td><td class="muted">' + esc(b.reason || "-") + '</td><td><button class="btn btn-sm btn-soft del-bl-btn" data-id="' + b.id + '">移出</button></td></tr>';
            }).join("")
          : '<tr><td colspan="4" class="muted" style="text-align:center;padding:20px;">黑名单为空</td></tr>';
        bodyHtml =
          '<section class="card">' +
            '<h2>🚫 番剧黑名单（屏蔽出题）</h2>' +
            '<div class="grid-2">' +
              '<div class="field"><label>Bangumi 条目 ID</label><input class="input" id="blIdInp" placeholder="如 1428" /></div>' +
              '<div class="field"><label>番剧名称（备注）</label><input class="input" id="blTitleInp" placeholder="可选" /></div>' +
            '</div>' +
            '<div class="field"><label>屏蔽原因</label><input class="input" id="blReasonInp" placeholder="可选" /></div>' +
            '<button class="btn btn-red" id="addBlBtn">🚫 加入黑名单</button>' +
            '<div style="overflow-x:auto;margin-top:16px;"><table><thead><tr><th>ID</th><th>番剧</th><th>原因</th><th>操作</th></tr></thead><tbody>' + blRows + '</tbody></table></div>' +
          '</section>';
      } else if (state.tab === "settings") {
        const c = d.config;
        bodyHtml =
          '<section class="card">' +
            '<h2>⚙️ 全局网站配置 & 团建公告</h2>' +
            '<div class="field"><label>顶部团建公告横幅（留空隐藏）</label><input class="input" id="cfgAnnInp" value="' + esc(c.announcement) + '" placeholder="例：🎉 今晚 8 点部门二次元团建大赛！" /></div>' +
            '<div class="grid-2">' +
              '<div class="field"><label>网站主标题</label><input class="input" id="cfgTitleInp" value="' + esc(c.siteTitle) + '" /></div>' +
              '<div class="field"><label>开房权限</label><select class="select" id="cfgAllowRoom">' +
                '<option value="1" ' + (c.allowRoomCreate ? 'selected' : '') + '>允许所有人开房</option>' +
                '<option value="0" ' + (!c.allowRoomCreate ? 'selected' : '') + '>仅限管理员开房（控场模式）</option>' +
              '</select></div>' +
              '<div class="field"><label>默认玩法</label><select class="select" id="cfgDefType">' +
                '<option value="synopsis" ' + (c.defaultGameType === 'synopsis' ? 'selected' : '') + '>📖 看简介猜番</option>' +
                '<option value="bgm" ' + (c.defaultGameType === 'bgm' ? 'selected' : '') + '>🎵 听 BGM 猜番</option>' +
                '<option value="emoji" ' + (c.defaultGameType === 'emoji' ? 'selected' : '') + '>🧩 看 Emoji 猜番</option>' +
                '<option value="cover" ' + (c.defaultGameType === 'cover' ? 'selected' : '') + '>🖼️ 看图猜番</option>' +
                '<option value="mixed" ' + (c.defaultGameType === 'mixed' ? 'selected' : '') + '>🎲 混合派对</option>' +
              '</select></div>' +
              '<div class="field"><label>默认难度</label><select class="select" id="cfgDefDiff">' +
                '<option value="easy" ' + (c.defaultDifficulty === 'easy' ? 'selected' : '') + '>🟢 简单</option>' +
                '<option value="normal" ' + (c.defaultDifficulty === 'normal' ? 'selected' : '') + '>🟡 普通</option>' +
                '<option value="hard" ' + (c.defaultDifficulty === 'hard' ? 'selected' : '') + '>🔴 困难</option>' +
              '</select></div>' +
              '<div class="field"><label>默认作答模式</label><select class="select" id="cfgDefMode">' +
                '<option value="choice" ' + (c.defaultAnswerMode === 'choice' ? 'selected' : '') + '>四选一轻松猜</option>' +
                '<option value="input" ' + (c.defaultAnswerMode === 'input' ? 'selected' : '') + '>自由输入 + 联想</option>' +
              '</select></div>' +
            '</div>' +
            '<button class="btn btn-primary" id="saveCfgBtn">💾 保存全局配置</button>' +
          '</section>' +
          '<section class="card">' +
            '<h2>🔑 修改管理员密码</h2>' +
            '<div class="grid-2">' +
              '<div class="field"><label>新密码（至少 6 位）</label><input class="input" type="password" id="newPwd1" /></div>' +
              '<div class="field"><label>确认新密码</label><input class="input" type="password" id="newPwd2" /></div>' +
            '</div>' +
            '<button class="btn btn-gold" id="savePwdBtn">更新管理员密码</button>' +
          '</section>';
      }

      root.innerHTML =
        '<div class="stats-grid">' +
          '<div class="stat-card"><div class="muted">在线联机人数</div><div class="num">' + totalOnline + '</div></div>' +
          '<div class="stat-card"><div class="muted">活跃房间 / 累计开房</div><div class="num">' + activeRooms.length + ' / ' + (d.stats.roomsCreated || 0) + '</div></div>' +
          '<div class="stat-card"><div class="muted">累计单人出题</div><div class="num">' + (d.stats.soloQuestions || 0) + '</div></div>' +
          '<div class="stat-card"><div class="muted">精选专场 / 黑名单</div><div class="num">' + (d.curated || []).length + ' / ' + (d.blacklist || []).length + '</div></div>' +
          '<div class="stat-card"><div class="muted">简繁转换引擎</div><div class="num" style="font-size:15px;margin-top:8px;">' + esc(t2sInfo) + '</div></div>' +
        '</div>' +
        '<div class="tabs">' +
          '<button class="btn tab-btn ' + (state.tab === 'rooms' ? 'active' : '') + '" data-tab="rooms">📡 实时房间</button>' +
          '<button class="btn tab-btn ' + (state.tab === 'curated' ? 'active' : '') + '" data-tab="curated">⭐ 精选专场 & 预览</button>' +
          '<button class="btn tab-btn ' + (state.tab === 'blacklist' ? 'active' : '') + '" data-tab="blacklist">🚫 黑名单</button>' +
          '<button class="btn tab-btn ' + (state.tab === 'settings' ? 'active' : '') + '" data-tab="settings">⚙️ 全局设置</button>' +
        '</div>' + bodyHtml;

      document.querySelectorAll(".tab-btn").forEach(function(b) { b.onclick = function() { state.tab = b.dataset.tab; renderDashboard(); }; });

      if (document.getElementById("adminCreateRoomBtn")) {
        document.getElementById("adminCreateRoomBtn").onclick = async function() {
          const r = await fetch("/api/rooms", { method: "POST", headers: { "Content-Type": "application/json" }, body: "{}" });
          const j = await r.json();
          if (!r.ok) { toast(j.error || "开房失败"); return; }
          toast("已创建房间 " + j.code + "！"); loadOverview(); window.open(j.shareUrl, "_blank");
        };
      }
      document.querySelectorAll(".close-room-btn").forEach(function(b) {
        b.onclick = async function() {
          if (!confirm("确定强制解散房间 " + b.dataset.code + " 吗？")) return;
          const r = await fetch("/api/admin/rooms/" + encodeURIComponent(b.dataset.code) + "/close", { method: "POST" });
          if (r.ok) { toast("房间 " + b.dataset.code + " 已解散"); loadOverview(); }
        };
      });

      if (document.getElementById("curSearchBtn")) {
        const sInp = document.getElementById("curSearchInp");
        async function doSearch() {
          const q = sInp.value.trim(); if (!q) return;
          const r = await fetch("/api/search?q=" + encodeURIComponent(q));
          const j = await r.json();
          state.searchItems = j.items || [];
          renderDashboard();
          document.getElementById("curSearchInp").value = q;
        }
        document.getElementById("curSearchBtn").onclick = doSearch;
        sInp.addEventListener("keydown", function(e) { if (e.key === "Enter") doSearch(); });
      }
      document.querySelectorAll(".cur-pick").forEach(function(row) {
        row.onclick = function() {
          document.getElementById("curIdInp").value = row.dataset.id;
          document.getElementById("curTitleInp").value = row.dataset.title;
          state.searchItems = [];
          document.getElementById("curSuggestBox").classList.add("hidden");
        };
      });
      if (document.getElementById("curPreviewBtn")) {
        document.getElementById("curPreviewBtn").onclick = async function() {
          const id = document.getElementById("curIdInp").value.trim();
          if (!id) { toast("请先填入 Bangumi 条目 ID"); return; }
          toast("正在拉取四模式实时预览…");
          const r = await fetch("/api/admin/preview?id=" + encodeURIComponent(id));
          const j = await r.json();
          if (!r.ok) { toast(j.error || "预览失败"); return; }
          state.preview = j; renderDashboard();
          document.getElementById("curIdInp").value = j.id;
          document.getElementById("curTitleInp").value = j.displayTitle;
        };
      }
      if (document.getElementById("saveCuratedBtn")) {
        document.getElementById("saveCuratedBtn").onclick = async function() {
          const payload = {
            id: Number(document.getElementById("curIdInp").value.trim()),
            title: document.getElementById("curTitleInp").value.trim(),
            customSynopsis: document.getElementById("curSynInp").value.trim(),
            customEmojis: document.getElementById("curEmojiInp").value.trim(),
            customEmojiExplain: document.getElementById("curEmojiExpInp").value.trim(),
            customVideoId: document.getElementById("curVidInp").value.trim(),
            customStartSec: Number(document.getElementById("curStartInp").value) || 0,
            customSongTitle: document.getElementById("curSongInp").value.trim(),
            customRelation: document.getElementById("curRelInp").value.trim(),
          };
          const r = await fetch("/api/admin/curated", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
          const j = await r.json();
          if (!r.ok) { toast(j.error || "保存失败"); return; }
          toast("已保存到精选专场！"); state.preview = null; loadOverview();
        };
      }
      if (document.getElementById("exportCurBtn")) {
        document.getElementById("exportCurBtn").onclick = function() {
          const blob = new Blob([JSON.stringify(d.curated || [], null, 2)], { type: "application/json" });
          const a = document.createElement("a"); a.href = URL.createObjectURL(blob);
          a.download = "bgm-curated-pack.json"; a.click();
          toast("已导出 JSON 题包！");
        };
      }
      if (document.getElementById("importCurBtn")) {
        document.getElementById("importCurBtn").onclick = async function() {
          const raw = prompt("请粘贴精选专场 JSON 数组（由导出功能生成）：");
          if (!raw) return;
          try {
            const parsed = JSON.parse(raw);
            const r = await fetch("/api/admin/curated/import", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ items: parsed }) });
            const j = await r.json();
            if (!r.ok) { toast(j.error || "导入失败"); return; }
            toast("成功导入 " + j.added + " 部精选番剧！"); loadOverview();
          } catch (e) { toast("JSON 格式不正确"); }
        };
      }
      document.querySelectorAll(".edit-cur-btn").forEach(function(b) {
        b.onclick = function() {
          const item = (d.curated || []).find(function(x) { return String(x.id) === String(b.dataset.id); });
          if (!item) return;
          document.getElementById("curIdInp").value = item.id;
          document.getElementById("curTitleInp").value = item.title || "";
          document.getElementById("curSynInp").value = item.customSynopsis || "";
          document.getElementById("curEmojiInp").value = item.customEmojis || "";
          document.getElementById("curEmojiExpInp").value = item.customEmojiExplain || "";
          document.getElementById("curVidInp").value = item.customVideoId || "";
          document.getElementById("curStartInp").value = item.customStartSec || 12;
          document.getElementById("curSongInp").value = item.customSongTitle || "";
          document.getElementById("curRelInp").value = item.customRelation || "片头曲";
          window.scrollTo({ top: 0, behavior: "smooth" });
        };
      });
      document.querySelectorAll(".del-cur-btn").forEach(function(b) {
        b.onclick = async function() {
          const r = await fetch("/api/admin/curated/" + encodeURIComponent(b.dataset.id), { method: "DELETE" });
          if (r.ok) { toast("已移除"); loadOverview(); }
        };
      });
      if (document.getElementById("addBlBtn")) {
        document.getElementById("addBlBtn").onclick = async function() {
          const id = Number(document.getElementById("blIdInp").value.trim());
          if (!id) { toast("请输入有效的 Bangumi 条目 ID"); return; }
          const r = await fetch("/api/admin/blacklist", {
            method: "POST", headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ id: id, title: document.getElementById("blTitleInp").value.trim(), reason: document.getElementById("blReasonInp").value.trim() }),
          });
          if (r.ok) { toast("已加入黑名单"); loadOverview(); }
        };
      }
      document.querySelectorAll(".del-bl-btn").forEach(function(b) {
        b.onclick = async function() {
          const r = await fetch("/api/admin/blacklist/" + encodeURIComponent(b.dataset.id), { method: "DELETE" });
          if (r.ok) { toast("已移出黑名单"); loadOverview(); }
        };
      });
      if (document.getElementById("saveCfgBtn")) {
        document.getElementById("saveCfgBtn").onclick = async function() {
          const payload = {
            siteTitle: document.getElementById("cfgTitleInp").value.trim(),
            announcement: document.getElementById("cfgAnnInp").value.trim(),
            allowRoomCreate: document.getElementById("cfgAllowRoom").value === "1",
            defaultGameType: document.getElementById("cfgDefType").value,
            defaultDifficulty: document.getElementById("cfgDefDiff").value,
            defaultAnswerMode: document.getElementById("cfgDefMode").value,
          };
          const r = await fetch("/api/admin/config", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
          if (r.ok) { toast("全局配置已保存！"); loadOverview(); }
        };
      }
      if (document.getElementById("savePwdBtn")) {
        document.getElementById("savePwdBtn").onclick = async function() {
          const p1 = document.getElementById("newPwd1").value;
          const p2 = document.getElementById("newPwd2").value;
          if (p1.length < 6) { toast("新密码至少需要 6 位"); return; }
          if (p1 !== p2) { toast("两次输入的新密码不一致"); return; }
          const r = await fetch("/api/admin/password", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ newPassword: p1 }) });
          if (r.ok) { toast("密码已更新！"); document.getElementById("newPwd1").value = ""; document.getElementById("newPwd2").value = ""; }
        };
      }
    }

    function render() {
      if (!state.authed) renderLogin();
      else if (!state.data) loadOverview();
      else renderDashboard();
    }
    render();
  </script>
</body>
</html>`;

export function renderAdminHtml(isAuthed) {
  return ADMIN_TEMPLATE.replace("__IS_AUTH__", isAuthed ? "true" : "false");
}
