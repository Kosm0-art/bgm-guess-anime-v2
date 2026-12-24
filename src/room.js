// V2 Real-time Multiplayer Game Room powered by Cloudflare Durable Objects (SQLite + WebSocket Hibernation)
// Features: 5 Modes (Synopsis/BGM/Emoji/Cover/Mixed), Live Floating Reactions, Choice Vote Stats,
// Fastest Winners Board, Host Kick & Transfer Controls, Anti-Spoiler Chat Filter

import { DurableObject } from "cloudflare:workers";
import { handleAdminStoreRequest } from "./admin.js";
import {
  DIFFICULTY_PRESETS,
  GAME_TYPES,
  POOL_PRESETS,
  checkGuess,
  generateQuestionBatch,
  normalizeTitle,
  serializePublicQuestion,
  serializeRevealQuestion,
} from "./bangumi.js";

const AVATARS = ["🦊", "🐱", "🐰", "🐼", "🐸", "🦉", "🐙", "🦄", "🐧", "🐯", "🐨", "🐹", "🦋", "🌸"];
const ALLOWED_REACTIONS = new Set(["🔥", "😂", "😱", "👏", "💀", "⚡", "❓", "🎉"]);

const DEFAULT_SETTINGS = {
  gameType: "mixed", // synopsis | bgm | emoji | cover | mixed
  difficulty: "easy", // easy | normal | hard
  pool: "popular",
  tag: "",
  customTag: "",
  era: "",
  format: "",
  source: "",
  region: "",
  studio: "",
  minRating: "",
  username: "",
  userColType: "2",
  answerMode: "choice", // choice | input
  rounds: 8,
  roundSeconds: 40,
};

function sanitizeSettings(input = {}) {
  const gameType = GAME_TYPES[input.gameType] ? input.gameType : "mixed";
  const difficulty = DIFFICULTY_PRESETS[input.difficulty] ? input.difficulty : "easy";
  const pool = POOL_PRESETS[input.pool] ? input.pool : "popular";
  const answerMode = input.answerMode === "input" ? "input" : "choice";
  const rounds = [5, 8, 10, 15].includes(Number(input.rounds)) ? Number(input.rounds) : 8;
  const roundSeconds = [25, 40, 60].includes(Number(input.roundSeconds))
    ? Number(input.roundSeconds)
    : 40;
  const tag = String(input.tag || "").trim().slice(0, 20);
  const customTag = String(input.customTag || "").trim().slice(0, 48);
  const era = String(input.era || "").trim().slice(0, 16);
  const format = ["", "TV", "剧场版", "OVA", "WEB"].includes(String(input.format || "")) ? String(input.format || "") : "";
  const source = ["", "漫画改", "小说改", "原创", "游戏改"].includes(String(input.source || "")) ? String(input.source || "") : "";
  const region = ["", "日本", "中国", "欧美"].includes(String(input.region || "")) ? String(input.region || "") : "";
  const studio = String(input.studio || "").trim().slice(0, 24);
  const minRating = ["", "7.0", "7.5", "8.0"].includes(String(input.minRating || "")) ? String(input.minRating || "") : "";
  const username = String(input.username || "").trim().slice(0, 40);
  const userColType = ["1", "2", "3", "all"].includes(String(input.userColType || "2")) ? String(input.userColType || "2") : "2";
  return {
    gameType, difficulty, pool, tag, customTag, era, format, source, region, studio, minRating,
    username, userColType, answerMode, rounds, roundSeconds,
  };
}

function sanitizeNickname(name) {
  const s = String(name || "").trim().replace(/\s+/g, " ").slice(0, 16);
  return s || `班友${Math.floor(100 + Math.random() * 900)}`;
}

export class GameRoom extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.lastReactionAt = new Map();
    this.ctx.blockConcurrencyWhile(async () => {
      this.ctx.storage.sql.exec(`
        CREATE TABLE IF NOT EXISTS room_kv (
          k TEXT PRIMARY KEY,
          v TEXT NOT NULL
        )
      `);
    });
    this.ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair("ping", "pong"));
  }

  loadState() {
    const rows = this.ctx.storage.sql
      .exec("SELECT v FROM room_kv WHERE k = 'state'")
      .toArray();
    if (rows.length === 0) return null;
    try {
      return JSON.parse(rows[0].v);
    } catch {
      return null;
    }
  }

  saveState(state) {
    state.updatedAt = Date.now();
    this.ctx.storage.sql.exec(
      "INSERT OR REPLACE INTO room_kv (k, v) VALUES ('state', ?)",
      JSON.stringify(state)
    );
  }

  reportRoomToAdmin(state, { isNew = false, remove = false } = {}) {
    if (!state?.code || state.code === "__ADMIN_CONTROL__") return;
    const adminStub = this.env.GAME_ROOM.getByName("__ADMIN_CONTROL__");
    const connectedIds = this.getConnectedPlayerIds();
    const onlineCount = Object.values(state.players || {}).filter((p) => connectedIds.has(p.id)).length;
    const hostName = state.hostId ? state.players?.[state.hostId]?.name || "" : "";
    const payload = remove
      ? { action: "remove", code: state.code }
      : {
          code: state.code,
          phase: state.phase,
          onlineCount,
          totalPlayers: Object.keys(state.players || {}).length,
          hostName,
          gameType: state.settings?.gameType || "mixed",
          difficulty: state.settings?.difficulty || "easy",
          isNew,
        };
    this.ctx.waitUntil(
      adminStub
        .fetch("https://admin.internal/__admin/room-event", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        })
        .catch(() => {})
    );
  }

  async fetchAdminRuntime() {
    try {
      const adminStub = this.env.GAME_ROOM.getByName("__ADMIN_CONTROL__");
      const resp = await adminStub.fetch("https://admin.internal/__admin/runtime");
      if (resp.ok) return await resp.json();
    } catch {}
    return null;
  }

  ensureState(code) {
    let state = this.loadState();
    if (!state) {
      state = {
        code: String(code || "").toUpperCase(),
        phase: "lobby",
        hostId: null,
        settings: { ...DEFAULT_SETTINGS },
        players: {},
        questions: [],
        currentIndex: 0,
        hintLevel: 0,
        roundStartedAt: 0,
        roundEndsAt: 0,
        revealEndsAt: 0,
        nextAlarmAction: null,
        roundAnswers: {},
        history: [],
        chat: [],
        createdAt: Date.now(),
        updatedAt: Date.now(),
      };
      this.saveState(state);
    }
    return state;
  }

  getConnectedPlayerIds() {
    const ids = new Set();
    for (const ws of this.ctx.getWebSockets()) {
      const att = ws.deserializeAttachment();
      if (att && att.playerId) ids.add(att.playerId);
    }
    return ids;
  }

  buildPublicSnapshot(state, forPlayerId = null) {
    const connectedIds = this.getConnectedPlayerIds();
    const playersList = Object.values(state.players)
      .map((p) => {
        const ans = state.roundAnswers[p.id];
        return {
          id: p.id,
          name: p.name,
          avatar: p.avatar,
          score: p.score,
          streak: p.streak,
          bestStreak: p.bestStreak || 0,
          firstBloods: p.firstBloods || 0,
          correctCount: p.correctCount || 0,
          connected: connectedIds.has(p.id),
          isHost: p.id === state.hostId,
          roundStatus: ans
            ? ans.correct
              ? "correct"
              : state.settings.answerMode === "choice"
                ? "wrong"
                : "trying"
            : "pending",
          roundPoints: ans?.points || 0,
          roundElapsedMs: ans?.elapsedMs || null,
          isFirstBlood: Boolean(ans?.isFirstBlood),
        };
      })
      .sort((a, b) => b.score - a.score || a.id.localeCompare(b.id));

    const currentQ = state.questions[state.currentIndex] || null;
    const myAns = forPlayerId ? state.roundAnswers[forPlayerId] || null : null;

    let roundPayload = null;
    if (state.phase === "playing" && currentQ) {
      const includeChoices = state.settings.answerMode === "choice";
      roundPayload = {
        index: state.currentIndex,
        total: state.questions.length,
        startedAt: state.roundStartedAt,
        endsAt: state.roundEndsAt,
        serverNow: Date.now(),
        question: serializePublicQuestion(currentQ, state.hintLevel, includeChoices),
        myAnswer: myAns,
      };
    } else if (state.phase === "reveal" && currentQ) {
      const roundWinners = Object.entries(state.roundAnswers)
        .filter(([, a]) => a.correct)
        .sort((a, b) => a[1].elapsedMs - b[1].elapsedMs)
        .slice(0, 6)
        .map(([pid, a]) => ({
          name: state.players[pid]?.name || "玩家",
          avatar: state.players[pid]?.avatar || "🦊",
          points: a.points,
          elapsedMs: a.elapsedMs,
          isFirstBlood: Boolean(a.isFirstBlood),
        }));

      let choiceStats = null;
      if (state.settings.answerMode === "choice" && Array.isArray(currentQ.choices)) {
        const counts = {};
        for (const ans of Object.values(state.roundAnswers)) {
          if (ans.choiceId != null) {
            counts[ans.choiceId] = (counts[ans.choiceId] || 0) + 1;
          }
        }
        choiceStats = currentQ.choices.map((c, idx) => ({
          letter: String.fromCharCode(65 + idx),
          title: c.title,
          count: counts[c.id] || 0,
          isAnswer: Number(c.id) === Number(currentQ.id),
        }));
      }

      roundPayload = {
        index: state.currentIndex,
        total: state.questions.length,
        revealEndsAt: state.revealEndsAt,
        serverNow: Date.now(),
        reveal: serializeRevealQuestion(currentQ),
        myAnswer: myAns,
        roundWinners,
        choiceStats,
      };
    }

    return {
      type: "state",
      code: state.code,
      phase: state.phase,
      hostId: state.hostId,
      settings: state.settings,
      players: playersList,
      round: roundPayload,
      history: state.phase === "finished" ? state.history : [],
      chat: state.chat.slice(-28),
      selfId: forPlayerId,
    };
  }

  broadcastState(state) {
    for (const ws of this.ctx.getWebSockets()) {
      const att = ws.deserializeAttachment();
      const pid = att?.playerId || null;
      try {
        ws.send(JSON.stringify(this.buildPublicSnapshot(state, pid)));
      } catch {}
    }
  }

  broadcastRaw(payloadObj) {
    const raw = JSON.stringify(payloadObj);
    for (const ws of this.ctx.getWebSockets()) {
      try {
        ws.send(raw);
      } catch {}
    }
  }

  pushFeed(state, entry) {
    state.chat.push({
      id: crypto.randomUUID().slice(0, 8),
      ts: Date.now(),
      ...entry,
    });
    if (state.chat.length > 38) {
      state.chat = state.chat.slice(-38);
    }
  }

  assignHostIfNeeded(state) {
    const connectedIds = this.getConnectedPlayerIds();
    if (state.hostId && state.players[state.hostId] && connectedIds.has(state.hostId)) {
      return;
    }
    const nextConnected = Object.values(state.players)
      .filter((p) => connectedIds.has(p.id))
      .sort((a, b) => a.joinedAt - b.joinedAt)[0];
    if (nextConnected) {
      state.hostId = nextConnected.id;
    }
  }

  async scheduleNextRoundStage(state) {
    const now = Date.now();
    const totalMs = state.settings.roundSeconds * 1000;
    const hint1At = state.roundStartedAt + Math.round(totalMs * 0.3);
    const hint2At = state.roundStartedAt + Math.round(totalMs * 0.6);
    const hint3At = state.roundStartedAt + Math.round(totalMs * 0.8);

    if (state.hintLevel < 1 && now < hint1At) {
      state.nextAlarmAction = "hint1";
      this.saveState(state);
      await this.ctx.storage.setAlarm(hint1At);
    } else if (state.hintLevel < 2 && now < hint2At) {
      state.nextAlarmAction = "hint2";
      this.saveState(state);
      await this.ctx.storage.setAlarm(hint2At);
    } else if (state.hintLevel < 3 && state.settings.answerMode === "input" && now < hint3At) {
      state.nextAlarmAction = "hint3";
      this.saveState(state);
      await this.ctx.storage.setAlarm(hint3At);
    } else {
      state.nextAlarmAction = "end_round";
      this.saveState(state);
      await this.ctx.storage.setAlarm(Math.max(now + 300, state.roundEndsAt));
    }
  }

  async startRound(state, index) {
    const now = Date.now();
    state.phase = "playing";
    state.currentIndex = index;
    state.hintLevel = 0;
    state.roundStartedAt = now;
    state.roundEndsAt = now + state.settings.roundSeconds * 1000;
    state.revealEndsAt = 0;
    state.roundAnswers = {};
    const currentQ = state.questions[index];
    const kindHint =
      currentQ?.kind === "bgm"
        ? "快听原版 BGM 抢答番名！"
        : currentQ?.kind === "emoji"
          ? "快看 Emoji 脑洞抢答番名！"
          : currentQ?.kind === "cover"
            ? "快看马赛克封面抢答番名！"
            : "快看简介抢答！";
    this.pushFeed(state, {
      kind: "system",
      text: `第 ${index + 1}/${state.questions.length} 题开始！${kindHint}`,
    });
    await this.scheduleNextRoundStage(state);
    this.broadcastState(state);
    this.reportRoomToAdmin(state);
  }

  async enterReveal(state, reasonText = "") {
    if (state.phase !== "playing") return;
    const currentQ = state.questions[state.currentIndex];
    if (!currentQ) return;

    for (const p of Object.values(state.players)) {
      const ans = state.roundAnswers[p.id];
      if (!ans || !ans.correct) {
        p.streak = 0;
      }
    }

    const revealed = serializeRevealQuestion(currentQ);
    const correctPlayers = Object.entries(state.roundAnswers)
      .filter(([, a]) => a.correct)
      .sort((a, b) => a[1].elapsedMs - b[1].elapsedMs)
      .map(([pid, a]) => ({
        name: state.players[pid]?.name || "玩家",
        points: a.points,
        elapsedMs: a.elapsedMs,
      }));

    state.history.push({
      index: state.currentIndex,
      ...revealed,
      correctPlayers,
    });

    state.phase = "reveal";
    state.revealEndsAt = Date.now() + 9000;
    state.nextAlarmAction = "next_round";
    if (reasonText) {
      this.pushFeed(state, { kind: "system", text: reasonText });
    }
    this.saveState(state);
    await this.ctx.storage.setAlarm(state.revealEndsAt);
    this.broadcastState(state);
    this.reportRoomToAdmin(state);
  }

  async advanceAfterReveal(state) {
    if (state.phase !== "reveal") return;
    const nextIdx = state.currentIndex + 1;
    if (nextIdx >= state.questions.length) {
      state.phase = "finished";
      state.nextAlarmAction = "cleanup";
      this.pushFeed(state, { kind: "system", text: "本局结束！快来看看最终颁奖台 🏆" });
      this.saveState(state);
      await this.ctx.storage.setAlarm(Date.now() + 2 * 60 * 60 * 1000);
      this.broadcastState(state);
      this.reportRoomToAdmin(state);
      return;
    }
    await this.startRound(state, nextIdx);
  }

  async fetch(request) {
    const url = new URL(request.url);

    if (url.pathname.startsWith("/__admin/")) {
      return handleAdminStoreRequest(this.ctx.storage.sql, request);
    }

    const code = (url.searchParams.get("code") || "").toUpperCase();

    if (request.method === "POST" && url.pathname.endsWith("/force-close")) {
      const state = this.loadState();
      const roomCode = state?.code || code;
      for (const ws of this.ctx.getWebSockets()) {
        try {
          ws.send(JSON.stringify({ type: "room_closed", reason: "房间已被管理员解散" }));
          ws.close(1000, "Closed by admin");
        } catch {}
      }
      await this.ctx.storage.deleteAlarm();
      this.ctx.storage.sql.exec("DELETE FROM room_kv");
      if (roomCode) {
        this.reportRoomToAdmin({ code: roomCode }, { remove: true });
      }
      return Response.json({ ok: true, code: roomCode });
    }

    if (request.method === "POST" && url.pathname.endsWith("/init")) {
      const body = await request.json().catch(() => ({}));
      const existed = Boolean(this.loadState());
      const state = this.ensureState(code);
      if (body.settings) {
        state.settings = sanitizeSettings(body.settings);
      }
      this.saveState(state);
      this.reportRoomToAdmin(state, { isNew: !existed });
      return Response.json({
        ok: true,
        code: state.code,
        phase: state.phase,
        playerCount: Object.keys(state.players).length,
      });
    }

    if (request.method === "GET" && url.pathname.endsWith("/info")) {
      const state = this.loadState();
      if (!state) {
        return Response.json({ exists: false }, { status: 404 });
      }
      const connectedIds = this.getConnectedPlayerIds();
      const onlineCount = Object.values(state.players).filter((p) => connectedIds.has(p.id)).length;
      const hostName = state.hostId ? state.players[state.hostId]?.name || "" : "";
      return Response.json({
        exists: true,
        code: state.code,
        phase: state.phase,
        onlineCount,
        totalPlayers: Object.keys(state.players).length,
        hostName,
        settings: state.settings,
      });
    }

    if (request.headers.get("Upgrade")?.toLowerCase() !== "websocket") {
      return new Response("Expected WebSocket Upgrade", { status: 426 });
    }

    const existedBeforeWs = Boolean(this.loadState());
    const state = this.ensureState(code);
    const playerId = (url.searchParams.get("pid") || crypto.randomUUID()).slice(0, 40);
    const name = sanitizeNickname(url.searchParams.get("name"));
    const requestedAvatar = url.searchParams.get("avatar") || "";
    const avatar = AVATARS.includes(requestedAvatar)
      ? requestedAvatar
      : AVATARS[Object.keys(state.players).length % AVATARS.length];

    for (const existingWs of this.ctx.getWebSockets()) {
      const att = existingWs.deserializeAttachment();
      if (att?.playerId === playerId) {
        try {
          existingWs.close(1000, "Replaced by newer tab");
        } catch {}
      }
    }

    const pair = new WebSocketPair();
    const [client, server] = Object.values(pair);
    this.ctx.acceptWebSocket(server);
    server.serializeAttachment({ playerId });

    const isReturning = Boolean(state.players[playerId]);
    if (!isReturning) {
      state.players[playerId] = {
        id: playerId,
        name,
        avatar,
        score: 0,
        streak: 0,
        bestStreak: 0,
        firstBloods: 0,
        correctCount: 0,
        joinedAt: Date.now(),
      };
      this.pushFeed(state, { kind: "join", text: `${avatar} ${name} 加入了房间` });
    } else {
      state.players[playerId].name = name;
      if (AVATARS.includes(requestedAvatar)) {
        state.players[playerId].avatar = requestedAvatar;
      }
    }

    if (!state.hostId || !state.players[state.hostId]) {
      state.hostId = playerId;
    } else {
      this.assignHostIfNeeded(state);
    }

    this.saveState(state);
    this.broadcastState(state);
    this.reportRoomToAdmin(state, { isNew: !existedBeforeWs });

    return new Response(null, { status: 101, webSocket: client });
  }

  async webSocketMessage(ws, rawMessage) {
    if (typeof rawMessage !== "string") return;
    let msg;
    try {
      msg = JSON.parse(rawMessage);
    } catch {
      return;
    }

    const att = ws.deserializeAttachment();
    const playerId = att?.playerId;
    if (!playerId) return;

    const state = this.loadState();
    if (!state || !state.players[playerId]) return;
    const player = state.players[playerId];
    const isHost = state.hostId === playerId;

    switch (msg.type) {
      case "reaction": {
        const emoji = String(msg.emoji || "");
        if (!ALLOWED_REACTIONS.has(emoji)) return;
        const now = Date.now();
        const prev = this.lastReactionAt.get(playerId) || 0;
        if (now - prev < 600) return;
        this.lastReactionAt.set(playerId, now);
        this.broadcastRaw({
          type: "reaction",
          id: crypto.randomUUID().slice(0, 8),
          emoji,
          senderName: player.name,
          senderAvatar: player.avatar,
        });
        return;
      }

      case "update_settings": {
        if (!isHost || (state.phase !== "lobby" && state.phase !== "finished")) return;
        state.settings = sanitizeSettings({ ...state.settings, ...(msg.settings || {}) });
        this.saveState(state);
        this.broadcastState(state);
        this.reportRoomToAdmin(state);
        return;
      }

      case "kick_player": {
        if (!isHost) return;
        const targetId = String(msg.targetId || "");
        if (!targetId || targetId === playerId || !state.players[targetId]) return;
        const target = state.players[targetId];
        for (const s of this.ctx.getWebSockets()) {
          if (s.deserializeAttachment()?.playerId === targetId) {
            try {
              s.send(JSON.stringify({ type: "room_closed", reason: "你已被房主请出房间" }));
              s.close(1000, "Kicked by host");
            } catch {}
          }
        }
        delete state.players[targetId];
        delete state.roundAnswers[targetId];
        this.pushFeed(state, { kind: "system", text: `${target.avatar} ${target.name} 已被房主移出房间` });
        this.saveState(state);
        this.broadcastState(state);
        this.reportRoomToAdmin(state);
        return;
      }

      case "transfer_host": {
        if (!isHost) return;
        const targetId = String(msg.targetId || "");
        const connectedIds = this.getConnectedPlayerIds();
        if (!targetId || targetId === playerId || !state.players[targetId] || !connectedIds.has(targetId)) return;
        state.hostId = targetId;
        const target = state.players[targetId];
        this.pushFeed(state, { kind: "system", text: `👑 房主权限已移交给 ${target.avatar} ${target.name}` });
        this.saveState(state);
        this.broadcastState(state);
        this.reportRoomToAdmin(state);
        return;
      }

      case "start_game": {
        if (!isHost || (state.phase !== "lobby" && state.phase !== "finished")) return;
        state.phase = "loading";
        const loadingText =
          state.settings.gameType === "bgm" || state.settings.gameType === "mixed"
            ? "正在从 Bangumi 与 AnimeThemes.moe 极速批量拉取本局题库…"
            : "正在从 Bangumi 极速拉取最新番剧题库…";
        this.pushFeed(state, { kind: "system", text: loadingText });
        this.saveState(state);
        this.broadcastState(state);

        try {
          const adminRuntime = await this.fetchAdminRuntime();
          const questions = await generateQuestionBatch({
            gameType: state.settings.gameType || "mixed",
            difficulty: state.settings.difficulty || "easy",
            pool: state.settings.pool,
            tag: state.settings.tag,
            customTag: state.settings.customTag || "",
            era: state.settings.era || "",
            format: state.settings.format || "",
            source: state.settings.source || "",
            region: state.settings.region || "",
            studio: state.settings.studio || "",
            minRating: state.settings.minRating || "",
            username: state.settings.username,
            userColType: state.settings.userColType || "2",
            count: state.settings.rounds,
            excludeIds: Array.isArray(state.recentIds) ? state.recentIds.slice(-40) : [],
            excludeFranchises: Array.isArray(state.recentFranchises) ? state.recentFranchises.slice(-40) : [],
            includeChoices: state.settings.answerMode === "choice",
            adminRuntime,
          });

          const fresh = this.loadState() || state;
          fresh.questions = questions;
          fresh.recentIds = [...(Array.isArray(fresh.recentIds) ? fresh.recentIds : []), ...questions.map((q) => q.id)].slice(-40);
          fresh.recentFranchises = [
            ...(Array.isArray(fresh.recentFranchises) ? fresh.recentFranchises : []),
            ...questions.map((q) => q.franchiseKey || q.displayTitle).filter(Boolean),
          ].slice(-40);
          fresh.history = [];
          fresh.roundAnswers = {};
          for (const p of Object.values(fresh.players)) {
            p.score = 0;
            p.streak = 0;
            p.bestStreak = 0;
            p.firstBloods = 0;
            p.correctCount = 0;
          }
          await this.startRound(fresh, 0);
        } catch (err) {
          const fresh = this.loadState() || state;
          fresh.phase = "lobby";
          this.pushFeed(fresh, {
            kind: "error",
            text: `题库加载失败：${err instanceof Error ? err.message : "请稍后再试"}`,
          });
          this.saveState(fresh);
          this.broadcastState(fresh);
        }
        return;
      }

      case "submit_guess": {
        if (state.phase !== "playing") return;
        const currentQ = state.questions[state.currentIndex];
        if (!currentQ) return;

        const existing = state.roundAnswers[playerId];
        if (existing?.correct) return;
        if (state.settings.answerMode === "choice" && existing) return;

        const isCorrect = checkGuess(currentQ, {
          guessText: msg.text || "",
          guessSubjectId: msg.subjectId || null,
          guessTitle: msg.title || "",
        });

        const now = Date.now();
        const elapsedMs = Math.max(200, now - state.roundStartedAt);
        const totalMs = Math.max(1000, state.settings.roundSeconds * 1000);
        const remainingRatio = Math.max(0, Math.min(1, (state.roundEndsAt - now) / totalMs));
        const choiceId = state.settings.answerMode === "choice" && msg.subjectId ? Number(msg.subjectId) : null;

        if (isCorrect) {
          const alreadySolvedCount = Object.values(state.roundAnswers).filter((a) => a.correct).length;
          const isFirstBlood = alreadySolvedCount === 0;
          const speedBonus = Math.round(remainingRatio * 100);
          const firstBloodBonus = isFirstBlood ? 30 : 0;
          const streakBonus = Math.min(player.streak * 15, 60);
          const diffMult = currentQ.scoreMultiplier || 1;
          const points = Math.round((100 + speedBonus + firstBloodBonus + streakBonus) * diffMult);

          player.score += points;
          player.streak += 1;
          player.bestStreak = Math.max(player.bestStreak || 0, player.streak);
          player.correctCount = (player.correctCount || 0) + 1;
          if (isFirstBlood) player.firstBloods = (player.firstBloods || 0) + 1;

          state.roundAnswers[playerId] = {
            correct: true,
            points,
            elapsedMs,
            isFirstBlood,
            choiceId,
            attempts: (existing?.attempts || 0) + 1,
          };

          const secText = (elapsedMs / 1000).toFixed(1);
          const streakTag = streakBonus > 0 ? ` 🔥${player.streak}连胜+${streakBonus}` : "";
          this.pushFeed(state, {
            kind: "correct",
            text: `${player.avatar} ${player.name} 猜对了！${isFirstBlood ? "⚡ 一血 " : ""}${streakTag} (${secText}s · +${points}分)`,
          });

          ws.send(
            JSON.stringify({
              type: "guess_feedback",
              correct: true,
              points,
              isFirstBlood,
              streak: player.streak,
              streakBonus,
              elapsedMs,
            })
          );

          const connectedIds = this.getConnectedPlayerIds();
          const allDone = Array.from(connectedIds).every((pid) => {
            const a = state.roundAnswers[pid];
            if (!a) return false;
            return state.settings.answerMode === "choice" ? true : a.correct;
          });

          this.saveState(state);
          if (allDone && connectedIds.size > 0) {
            await this.enterReveal(state, "全员作答完毕，揭晓答案！");
          } else {
            this.broadcastState(state);
          }
        } else {
          const attempts = (existing?.attempts || 0) + 1;
          state.roundAnswers[playerId] = {
            correct: false,
            points: 0,
            elapsedMs,
            isFirstBlood: false,
            choiceId,
            attempts,
          };

          ws.send(
            JSON.stringify({
              type: "guess_feedback",
              correct: false,
              attempts,
              locked: state.settings.answerMode === "choice",
              message:
                state.settings.answerMode === "choice"
                  ? "选错啦！等待本轮揭晓…"
                  : "不对哦，再结合提示想想！",
            })
          );

          this.saveState(state);
          if (state.settings.answerMode === "choice") {
            const connectedIds = this.getConnectedPlayerIds();
            const allAnswered = Array.from(connectedIds).every((pid) => Boolean(state.roundAnswers[pid]));
            if (allAnswered && connectedIds.size > 0) {
              await this.enterReveal(state, "全员已作答，揭晓答案！");
              return;
            }
          }
          this.broadcastState(state);
        }
        return;
      }

      case "host_skip": {
        if (!isHost) return;
        if (state.phase === "playing") {
          await this.enterReveal(state, "房主提前揭晓了答案");
        } else if (state.phase === "reveal") {
          await this.advanceAfterReveal(state);
        }
        return;
      }

      case "back_to_lobby": {
        if (!isHost) return;
        state.phase = "lobby";
        state.questions = [];
        state.roundAnswers = {};
        state.nextAlarmAction = null;
        await this.ctx.storage.deleteAlarm();
        this.saveState(state);
        this.broadcastState(state);
        this.reportRoomToAdmin(state);
        return;
      }

      case "chat": {
        const text = String(msg.text || "").trim().slice(0, 120);
        if (!text) return;
        if (state.phase === "playing") {
          const currentQ = state.questions[state.currentIndex];
          if (currentQ) {
            const normMsg = normalizeTitle(text);
            const leaksAnswer = (currentQ.acceptedNormalized || []).some(
              (acc) => acc.length >= 2 && normMsg.includes(acc)
            );
            if (leaksAnswer) {
              ws.send(
                JSON.stringify({
                  type: "toast",
                  text: "检测到剧透番名！已拦截聊天消息，请到答题框提交哦～",
                })
              );
              return;
            }
          }
        }
        this.pushFeed(state, {
          kind: "chat",
          sender: `${player.avatar} ${player.name}`,
          text,
        });
        this.saveState(state);
        this.broadcastState(state);
        return;
      }
    }
  }

  async webSocketClose(ws, code, reason) {
    try {
      if (code >= 1000 && code < 5000 && ![1004, 1005, 1006, 1015].includes(code)) {
        ws.close(code, reason);
      } else {
        ws.close();
      }
    } catch {}
    const state = this.loadState();
    if (!state) return;
    this.assignHostIfNeeded(state);
    this.saveState(state);
    if (state.phase === "playing") {
      const connectedIds = this.getConnectedPlayerIds();
      if (connectedIds.size > 0) {
        const allDone = Array.from(connectedIds).every((pid) => {
          const a = state.roundAnswers[pid];
          if (!a) return false;
          return state.settings.answerMode === "choice" ? true : a.correct;
        });
        if (allDone) {
          await this.enterReveal(state, "在线全员已完成作答，揭晓答案！");
          return;
        }
      }
    }
    this.broadcastState(state);
    this.reportRoomToAdmin(state);
  }

  async webSocketError(ws) {
    try {
      ws.close(1011, "WebSocket error");
    } catch {}
  }

  async alarm() {
    const state = this.loadState();
    if (!state) return;

    const action = state.nextAlarmAction;
    const currentQ = state.questions[state.currentIndex];
    const isCover = currentQ?.kind === "cover";

    if (state.phase === "playing") {
      if (action === "hint1" && state.hintLevel < 1) {
        state.hintLevel = 1;
        this.pushFeed(state, {
          kind: "hint",
          text: isCover ? "💡 线索 1：画面清晰度提升 + 年份与标签" : "💡 线索 1：年份、评分与社区标签已解锁",
        });
        await this.scheduleNextRoundStage(state);
        this.broadcastState(state);
        return;
      }
      if (action === "hint2" && state.hintLevel < 2) {
        state.hintLevel = 2;
        this.pushFeed(state, {
          kind: "hint",
          text: isCover ? "💡 线索 2：大幅去码预览 + 制作与剧情提示" : "💡 线索 2：模糊封面与制作信息已解锁",
        });
        await this.scheduleNextRoundStage(state);
        this.broadcastState(state);
        return;
      }
      if (action === "hint3" && state.hintLevel < 3) {
        state.hintLevel = 3;
        this.pushFeed(state, { kind: "hint", text: "💡 线索 3：番名首字与字数提示已解锁" });
        await this.scheduleNextRoundStage(state);
        this.broadcastState(state);
        return;
      }
      await this.enterReveal(state, "时间到！揭晓正确答案～");
      return;
    }

    if (state.phase === "reveal" && action === "next_round") {
      await this.advanceAfterReveal(state);
      return;
    }

    if (action === "cleanup") {
      if (this.getConnectedPlayerIds().size === 0) {
        this.ctx.storage.sql.exec("DELETE FROM room_kv");
        this.reportRoomToAdmin(state, { remove: true });
      }
    }
  }
}
