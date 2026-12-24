// Auto-split UI module: ui_room.js
export const UI_ROOM = `    // --- Multiplayer Room ---
    async function createAndEnterRoom() {
      try {
        showToast("正在创建联机派对房…");
        const resp = await fetch("/api/rooms", { method: "POST", headers: { "Content-Type": "application/json" }, body: "{}" });
        const data = await resp.json();
        if (!resp.ok) throw new Error(data.error || "创建房间失败");
        openRoomJoin(data.code, true);
      } catch (err) { showToast(err.message); }
    }

    async function openRoomJoin(code, isNewlyCreated) {
      disconnectRoom(true);
      app.room.code = code.toUpperCase();
      app.room.preview = null;
      setUrlPath("/room/" + app.room.code);
      if (isNewlyCreated && profile.name) { connectToRoom(app.room.code); return; }
      app.view = "join"; render();
      try { const resp = await fetch("/api/rooms/" + app.room.code); if (resp.ok) { app.room.preview = await resp.json(); render(); } } catch (e) {}
    }

    function renderJoinRoom() {
      const code = app.room.code, pv = app.room.preview;
      const previewBadge = pv
        ? '<div class="chip-row mt-12">' +
            '<span class="tag-badge tag-green">👥 在线：' + pv.onlineCount + ' 人</span>' +
            (pv.hostName ? '<span class="tag-badge tag-gold">👑 房主：' + esc(pv.hostName) + '</span>' : '') +
            '<span class="tag-badge">' + (pv.phase === "lobby" ? "等待开局" : pv.phase === "finished" ? "本局已结束" : "游戏进行中") + '</span>' +
          '</div>'
        : '<p class="muted mt-12">加入房间 <strong>' + esc(code) + '</strong></p>';

      root.innerHTML =
        '<section class="card" style="max-width:520px;margin:24px auto;">' +
          '<div style="display:flex;justify-content:space-between;align-items:center;">' +
            '<h2 style="font-size:22px;font-weight:900;">' + esc(t("enterRoomTitle")) + '</h2>' +
            '<span class="room-code-big">' + esc(code) + '</span>' +
          '</div>' + previewBadge +
          '<div class="field mt-16"><label>' + esc(t("nickLabel")) + '</label>' +
            '<input class="input" id="joinNameInp" value="' + esc(profile.name) + '" placeholder="' + esc(t("nickPh")) + '" maxlength="16" />' +
          '</div>' +
          '<div class="field mt-16"><label>' + esc(t("avatarLabel")) + '</label><div class="avatar-grid">' +
            AVATARS.map(function(av) { return '<button type="button" class="avatar-opt ' + (profile.avatar === av ? 'selected' : '') + '" data-av="' + av + '">' + av + '</button>'; }).join("") +
          '</div></div>' +
          '<div class="chip-row mt-16"><button class="btn btn-primary btn-lg btn-block" id="confirmJoinRoomBtn">' + esc(t("enterRoomBtn")) + '</button></div>' +
        '</section>';

      const nameInp = document.getElementById("joinNameInp");
      document.querySelectorAll(".avatar-opt").forEach(function(btn) {
        btn.onclick = function() {
          profile.avatar = btn.dataset.av; saveProfile();
          document.querySelectorAll(".avatar-opt").forEach(function(b) { b.classList.remove("selected"); });
          btn.classList.add("selected");
        };
      });
      function doEnter() {
        profile.name = nameInp.value.trim() || ("班友" + Math.floor(100 + Math.random() * 900));
        saveProfile(); connectToRoom(code);
      }
      document.getElementById("confirmJoinRoomBtn").onclick = doEnter;
      nameInp.addEventListener("keydown", function(e) { if (e.key === "Enter") doEnter(); });
      nameInp.focus();
    }

    function connectToRoom(code) {
      disconnectRoom(false);
      app.room.manualLeave = false;
      app.room.code = code.toUpperCase();
      app.view = "room"; render();

      const proto = location.protocol === "https:" ? "wss:" : "ws:";
      const wsUrl = proto + "//" + location.host + "/api/rooms/" + app.room.code + "/ws?pid=" +
        encodeURIComponent(profile.id) + "&name=" + encodeURIComponent(profile.name) + "&avatar=" + encodeURIComponent(profile.avatar);
      const ws = new WebSocket(wsUrl);
      app.room.ws = ws;

      ws.onopen = function() {
        clearInterval(app.room.pingInterval);
        app.room.pingInterval = setInterval(function() { if (ws.readyState === WebSocket.OPEN) ws.send("ping"); }, 25000);
      };

      ws.onmessage = function(ev) {
        if (ev.data === "pong") return;
        let msg; try { msg = JSON.parse(ev.data); } catch (e) { return; }
        if (msg.type === "toast") { showToast(msg.text); return; }
        if (msg.type === "reaction") { spawnFloatingReaction(msg.emoji, msg.senderName); return; }
        if (msg.type === "room_closed") { showToast(msg.reason || "房间已关闭"); goHome(); return; }
        if (msg.type === "guess_feedback") {
          if (msg.correct) {
            const stTxt = msg.streakBonus > 0 ? " 🔥" + msg.streak + "连胜+" + msg.streakBonus : "";
            app.room.localFeedback = { ok: true, text: "🎉 答对了！" + (msg.isFirstBlood ? "⚡ 一血！" : "") + stTxt + " +" + msg.points + " 分（" + (msg.elapsedMs / 1000).toFixed(1) + "s）" };
            if (msg.isFirstBlood) { SFX.firstBlood(); Confetti.burst(48); } else { SFX.correct(); Confetti.burst(24); }
          } else {
            app.room.localFeedback = { ok: false, text: msg.message || "不对哦，再想想！" };
            SFX.wrong();
          }
          renderRoom(); return;
        }
        if (msg.type === "state") {
          const prevPhase = app.room.state ? app.room.state.phase : null;
          const prevIdx = app.room.state && app.room.state.round ? app.room.state.round.index : null;
          const prevHint = app.room.state && app.room.state.round && app.room.state.round.question ? app.room.state.round.question.hintLevel : null;
          app.room.state = msg;
          if (msg.round && msg.round.serverNow) app.room.clockOffsetMs = msg.round.serverNow - Date.now();

          if (msg.phase === "playing" && (prevPhase !== "playing" || prevIdx !== (msg.round ? msg.round.index : null))) {
            app.room.localFeedback = null; app.room.pickedChoiceId = null;
            const rq = msg.round && msg.round.question;
            if (rq && rq.kind === "bgm" && rq.audio) BGM.prepareTrack("room:" + msg.code + ":" + msg.round.index, rq.audio, true);
            else { BGM.stop(); SFX.start(); }
          } else if (msg.phase === "playing" && prevHint !== null && msg.round && msg.round.question && msg.round.question.hintLevel > prevHint) {
            SFX.hint();
          } else if (msg.phase === "reveal") {
            BGM.allowFullListen();
          } else if (msg.phase === "finished" && prevPhase !== "finished") {
            BGM.stop(); Confetti.burst(75); SFX.firstBlood();
          } else if (msg.phase === "lobby") {
            BGM.stop(); app.room.historyOpen = false;
          }
          renderRoom(); syncRoomTimerBar();
        }
      };

      ws.onclose = function() {
        clearInterval(app.room.pingInterval);
        if (!app.room.manualLeave && app.view === "room") {
          showToast("连接断开，正在重连…");
          app.room.reconnectTimer = setTimeout(function() { connectToRoom(app.room.code); }, 1800);
        }
      };
    }

    function sendWs(payload) {
      if (app.room.ws && app.room.ws.readyState === WebSocket.OPEN) app.room.ws.send(JSON.stringify(payload));
      else showToast("连接中，请稍候…");
    }

    function syncRoomTimerBar() {
      clearInterval(app.room.timerInterval);
      const st = app.room.state;
      if (!st || (st.phase !== "playing" && st.phase !== "reveal")) return;
      function tick() {
        const fill = document.getElementById("roomTimerFill");
        const label = document.getElementById("roomTimerText");
        if (!fill || !label || !app.room.state) return;
        const nowServer = Date.now() + app.room.clockOffsetMs;
        if (app.room.state.phase === "playing") {
          const total = Math.max(1000, app.room.state.round.endsAt - app.room.state.round.startedAt);
          const left = Math.max(0, app.room.state.round.endsAt - nowServer);
          fill.style.width = Math.max(0, Math.min(100, (left / total) * 100)) + "%";
          label.textContent = "⏱️ " + (left / 1000).toFixed(1) + "s";
        } else if (app.room.state.phase === "reveal") {
          const left = Math.max(0, app.room.state.round.revealEndsAt - nowServer);
          fill.style.width = Math.max(0, Math.min(100, (left / 9000) * 100)) + "%";
          label.textContent = "⏭️ " + Math.ceil(left / 1000) + "s";
        }
      }
      tick();
      app.room.timerInterval = setInterval(tick, 120);
    }

    function buildShareReport(st) {
      const medals = ["🥇", "🥈", "🥉", "4.", "5."];
      const DM = getDiffMeta(), TM = getTypeMeta();
      const diffLbl = (DM[st.settings.difficulty] || DM.easy).shortLabel;
      const typeLbl = (TM[st.settings.gameType] || TM.mixed).label;
      const lines = ["🏆 [" + t("siteDefaultTitle") + "] (" + st.code + " · " + typeLbl + " · " + diffLbl + ")"];
      st.players.slice(0, 5).forEach(function(p, i) {
        lines.push(medals[i] + " " + p.avatar + " " + p.name + ": " + p.score + "分 (✅" + p.correctCount + (p.firstBloods ? " ⚡" + p.firstBloods : "") + ")");
      });
      lines.push("👉 " + location.origin + "/");
      return lines.join(NL);
    }

    function renderRoom() {
      const st = app.room.state;
      if (!st) {
        root.innerHTML = '<div class="card center-box"><span class="spinner"></span><p class="mt-12" style="font-weight:800;">正在连接联机房间 ' + esc(app.room.code) + '…</p></div>';
        return;
      }

      const isHost = st.selfId === st.hostId;
      const shareUrl = location.origin + "/room/" + st.code;
      const s = st.settings;
      const curType = s.gameType || "mixed";
      const curDiff = s.difficulty || "easy";

      const prevGuessEl = document.getElementById("roomGuessInput");
      const prevChatEl = document.getElementById("roomChatInput");
      const prevGuessVal = prevGuessEl ? prevGuessEl.value : "";
      const prevChatVal = prevChatEl ? prevChatEl.value : "";
      const wasFocusedGuess = document.activeElement && document.activeElement.id === "roomGuessInput";
      const wasFocusedChat = document.activeElement && document.activeElement.id === "roomChatInput";

      let mainHtml = "";
      const DM = getDiffMeta(), TM = getTypeMeta();
      const reactBarHtml = '<div class="react-bar">' +
        PARTY_REACTIONS.map(function(em) { return '<button type="button" class="react-btn room-react-btn" data-emoji="' + em + '">' + em + '</button>'; }).join("") +
      '</div>';

      if (st.phase === "lobby" || st.phase === "loading") {
        const poolOptions = BOOTSTRAP.pools.map(function(p) { return '<option value="' + p.id + '" ' + (s.pool === p.id ? 'selected' : '') + '>' + esc(getPoolLabel(p)) + '</option>'; }).join("");
        const tagOptions = '<option value="">' + esc(t("optAnyTag")) + '</option>' + BOOTSTRAP.tags.map(function(tg) { return '<option value="' + esc(tg) + '" ' + (s.tag === tg ? 'selected' : '') + '>#' + esc(getTagLabel(tg)) + '</option>'; }).join("");
        const dis = (!isHost || st.phase === "loading") ? "disabled" : "";
        mainHtml =
          '<section class="card">' +
            '<div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;margin-bottom:14px;">' +
              '<h2 style="font-size:21px;font-weight:900;">' + esc(isHost ? t("lobbyHost") : t("lobbyWait")) + '</h2>' +
              '<span class="tag-badge tag-pink">' + st.players.filter(function(p) { return p.connected; }).length + esc(t("onlineSuffix")) + '</span>' +
            '</div>' +
            '<div class="settings-grid">' +
              renderGameTypeAndDiffHtml(curType, curDiff, "rsType", "rsDiff", !isHost || st.phase === "loading") +
              '<div class="field"><label>' + esc(t("lblMode")) + '</label><select class="select" id="rsMode" ' + dis + '>' +
                '<option value="choice" ' + (s.answerMode === "choice" ? 'selected' : '') + '>' + esc(t("optChoiceParty")) + '</option>' +
                '<option value="input" ' + (s.answerMode === "input" ? 'selected' : '') + '>' + esc(t("optInputHard")) + '</option>' +
              '</select></div>' +
              '<div class="field"><label>' + esc(t("lblPool")) + '</label><select class="select" id="rsPool" ' + dis + '>' + poolOptions + '</select></div>' +
              '<div class="field"><label>' + esc(t("lblRounds")) + '</label><select class="select" id="rsRounds" ' + dis + '>' +
                [5, 8, 10, 15].map(function(n) { return '<option value="' + n + '" ' + (s.rounds === n ? 'selected' : '') + '>' + n + '</option>'; }).join("") +
              '</select></div>' +
              '<div class="field"><label>' + esc(t("lblSeconds")) + '</label><select class="select" id="rsSeconds" ' + dis + '>' +
                [25, 40, 60].map(function(n) { return '<option value="' + n + '" ' + (s.roundSeconds === n ? 'selected' : '') + '>' + n + 's</option>'; }).join("") +
              '</select></div>' +
              '<div class="field"><label>' + esc(t("lblTag")) + '</label><select class="select" id="rsTag" ' + dis + '>' + tagOptions + '</select></div>' +
            '</div>' +
            renderAdvancedFilterSectionHtml(s, "room", app.room.advOpen, !isHost || st.phase === "loading") +
            '<div class="mt-16" style="display:flex;gap:10px;flex-wrap:wrap;align-items:center;">' +
              (isHost
                ? '<button class="btn btn-primary btn-lg" id="roomStartBtn" ' + (st.phase === "loading" ? 'disabled' : '') + '>' +
                    (st.phase === "loading" ? '<span class="spinner" style="width:16px;height:16px;border-width:2px;"></span> ' + esc(t("loadingQ")) : esc(t("startMatchBtn"))) +
                  '</button>'
                : '<div class="tag-badge tag-gold" style="padding:10px 14px;font-size:14px;">' + esc(st.phase === "loading" ? t("loadingQ") : t("waitHostStart")) + '</div>') +
              '<button class="btn btn-soft" id="lobbyQrBtn">' + esc(t("qrBtn")) + '</button>' +
            '</div>' +
          '</section>';
      } else if (st.phase === "playing" && st.round) {
        const q = st.round.question;
        const qKind = q.kind || "synopsis";
        const qDiff = DM[q.difficulty || curDiff] || DM.easy;
        const qMeta = TM[qKind] || TM.synopsis;
        const myAns = st.round.myAnswer;
        const solvedMe = Boolean(myAns && myAns.correct);
        const lockedChoice = s.answerMode === "choice" && Boolean(myAns);

        let answerArea = "";
        if (solvedMe) {
          answerArea = '<div class="feedback-banner feedback-ok">🎉 +' + myAns.points + (myAns.isFirstBlood ? ' · ⚡ 一血！' : '') + '</div>';
        } else if (s.answerMode === "choice") {
          answerArea = '<div class="choices-grid">' + (q.choices || []).map(function(c, idx) {
            return '<button class="choice-btn room-choice ' + (lockedChoice && app.room.pickedChoiceId === c.id ? 'picked-wrong' : '') + '" data-id="' + c.id + '" data-title="' + esc(c.title) + '" ' + (lockedChoice ? 'disabled' : '') + '>' +
              '<span class="choice-main"><span>' + String.fromCharCode(65 + idx) + '. ' + esc(getChoicePrimary(c)) + '</span><span class="kbd">' + (idx + 1) + '</span></span>' +
              '<span class="choice-sub">' + esc(getChoiceSecondary(c)) + '</span></button>';
          }).join("") + '</div>';
        } else {
          answerArea = '<div class="search-box"><div class="search-row">' +
            '<input class="input" id="roomGuessInput" value="' + esc(prevGuessVal) + '" placeholder="' + esc(t("inputPh")) + '" autocomplete="off" />' +
            '<button class="btn btn-primary" id="roomGuessSubmit">' + esc(t("buzzBtn")) + '</button>' +
          '</div><div class="suggest-list hidden" id="roomSuggestList"></div></div>';
        }

        const isLongClue = q.shortClue && q.shortClue.length > 95;
        const clueBodyHtml = qKind === "bgm"
          ? renderBgmDeckHtml(q.audio)
          : qKind === "emoji"
            ? renderEmojiStageHtml(q.emoji)
            : qKind === "cover"
              ? renderCoverStageHtml(q.cover, false)
              : '<div class="clue-quote ' + (isLongClue ? 'clue-long' : '') + '">' + formatClueHtml(q.shortClue) + '</div>';

        mainHtml =
          '<div class="clue-stage">' +
            '<div class="timer-wrap">' +
              '<div class="timer-head"><span>#' + (st.round.index + 1) + ' / ' + st.round.total + '</span><span id="roomTimerText">⏱️ …</span></div>' +
              '<div class="timer-track"><div class="timer-fill" id="roomTimerFill" style="width:100%;"></div></div>' +
            '</div>' +
            '<div class="clue-eyebrow"><div class="chip-row">' +
              '<span class="tag-badge ' + qMeta.badge + '">' + esc(qMeta.label) + '</span>' +
              '<span class="tag-badge ' + qDiff.badgeCls + '">' + esc(qDiff.shortLabel) + '</span>' +
            '</div></div>' +
            clueBodyHtml +
            renderHintsHtml(q.hints || {}, q.hintLevel || 0, qKind) +
            answerArea +
            (!solvedMe && app.room.localFeedback ? '<div class="feedback-banner ' + (app.room.localFeedback.ok ? 'feedback-ok' : 'feedback-err') + '">' + esc(app.room.localFeedback.text) + '</div>' : '') +
            reactBarHtml +
            (isHost ? '<div class="mt-12"><button class="btn btn-sm" id="hostSkipBtn">' + esc(t("hostSkipBtn")) + '</button></div>' : '') +
          '</div>';
      } else if (st.phase === "reveal" && st.round && st.round.reveal) {
        const myAns = st.round.myAnswer;
        const winners = st.round.roundWinners || [];
        const cStats = st.round.choiceStats || null;
        let extraBody = "";
        if (winners.length > 0) {
          extraBody += '<div class="chip-row mt-12"><span style="font-size:12px;font-weight:900;">🏆 本轮猜中：</span>' +
            winners.map(function(w) {
              return '<span class="tag-badge ' + (w.isFirstBlood ? 'tag-gold' : 'tag-green') + '">' +
                (w.isFirstBlood ? '⚡' : '✅') + ' ' + w.avatar + ' ' + esc(w.name) + ' (' + (w.elapsedMs / 1000).toFixed(1) + 's · +' + w.points + ')</span>';
            }).join("") + '</div>';
        }
        if (cStats && cStats.length > 0) {
          const totalVotes = Math.max(1, cStats.reduce(function(acc, x) { return acc + x.count; }, 0));
          extraBody += '<div class="dist-box"><strong style="font-size:12px;">📊 四选一选项分布</strong>' +
            cStats.map(function(cs) {
              const pct = Math.round((cs.count / totalVotes) * 100);
              return '<div class="dist-row"><span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">' +
                (cs.isAnswer ? '✅ ' : '') + cs.letter + '. ' + esc(cs.title) + '</span>' +
                '<div class="dist-track"><div class="dist-fill ' + (cs.isAnswer ? 'is-ans' : '') + '" style="width:' + pct + '%;"></div></div>' +
                '<span>' + cs.count + '人</span></div>';
            }).join("") + '</div>';
        }

        mainHtml =
          '<div class="clue-stage">' +
            '<div class="timer-wrap">' +
              '<div class="timer-head"><span>#' + (st.round.index + 1) + ' / ' + st.round.total + '</span><span id="roomTimerText">⏭️ …</span></div>' +
              '<div class="timer-track"><div class="timer-fill" id="roomTimerFill" style="width:100%;"></div></div>' +
            '</div>' +
            renderRevealCardHtml(st.round.reveal, Boolean(myAns && myAns.correct), isHost ? '<button class="btn btn-sm btn-primary" id="hostSkipBtn">' + esc(t("hostNextBtn")) + '</button>' : '', extraBody) +
            reactBarHtml +
          '</div>';
      } else if (st.phase === "finished") {
        const top3 = st.players.slice(0, 3);
        const fastKing = st.players.slice().sort(function(a, b) { return b.firstBloods - a.firstBloods; })[0];
        const streakKing = st.players.slice().sort(function(a, b) { return b.bestStreak - a.bestStreak; })[0];
        mainHtml =
          '<section class="card">' +
            '<div style="text-align:center;"><h2 style="font-size:26px;font-weight:900;">' + esc(t("podiumTitle")) + '</h2></div>' +
            '<div class="podium-grid">' + top3.map(function(p, idx) {
              return '<div class="podium-card rank-' + (idx + 1) + '">' +
                '<div class="podium-medal">' + ["🥇","🥈","🥉"][idx] + '</div>' +
                '<div style="font-size:18px;font-weight:900;margin-top:4px;">' + p.avatar + ' ' + esc(p.name) + '</div>' +
                '<div class="podium-score">' + p.score + '</div>' +
                '<div class="muted">✅ 答对 ' + p.correctCount + ' · ⚡ 一血 ' + p.firstBloods + '</div></div>';
            }).join("") + '</div>' +
            '<div class="chip-row" style="justify-content:center;margin:14px 0;">' +
              (fastKing && fastKing.firstBloods > 0 ? '<span class="tag-badge tag-gold">⚡ 手速王：' + fastKing.avatar + ' ' + esc(fastKing.name) + ' (' + fastKing.firstBloods + ')</span>' : '') +
              (streakKing && streakKing.bestStreak >= 2 ? '<span class="tag-badge tag-pink">🔥 连胜王：' + streakKing.avatar + ' ' + esc(streakKing.name) + ' (' + streakKing.bestStreak + ')</span>' : '') +
            '</div>' +
            '<div class="chip-row" style="justify-content:center;margin-top:16px;">' +
              '<button class="btn btn-gold" id="copyReportBtn">' + esc(t("copyReportBtn")) + '</button>' +
              (isHost ? '<button class="btn btn-primary" id="rematchBtn">' + esc(t("rematchBtn")) + '</button>' : '<span class="muted">' + esc(t("waitHostStart")) + '</span>') +
            '</div>' +
            '<details class="history-drop" id="roomHistoryDrop"' + (app.room.historyOpen ? ' open' : '') + '><summary><span>' + esc(t("historyTitle")) + ' (' + st.history.length + ')</span><span class="chev">▾</span></summary><div class="history-drop-body"><div class="history-list">' +
              st.history.map(function(h) {
                const ic = h.kind === 'bgm' ? '🎵 ' : h.kind === 'emoji' ? '🧩 ' : h.kind === 'cover' ? '🖼️ ' : '';
                return '<a class="history-card" href="' + esc(h.bgmUrl) + '" target="_blank" rel="noopener" style="color:inherit;text-decoration:none;">' +
                  (h.coverProxyUrl ? '<img class="history-thumb" src="' + esc(h.coverProxyUrl) + '" alt="" />' : '') +
                  '<div style="min-width:0;"><div style="font-weight:800;font-size:14px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">#' + (h.index + 1) + ' ' + ic + esc(currentLang === "ja" && h.originalTitle ? h.originalTitle : h.displayTitle) + '</div>' +
                  '<div class="muted">' + esc(h.year) + ' · ★ ' + (h.score || '-') + '</div></div></a>';
              }).join("") + '</div></div></details>' +
          '</section>';
      }

      const playersHtml = st.players.map(function(p, idx) {
        const icon = st.phase === "playing"
          ? (p.roundStatus === "correct" ? (p.isFirstBlood ? "⚡" : "✅") : p.roundStatus === "wrong" ? "❌" : "💭")
          : "";
        const hostTools = (isHost && p.id !== st.selfId)
          ? (p.connected ? '<button type="button" class="btn btn-xs host-transfer-btn" data-pid="' + esc(p.id) + '" title="移交房主">👑</button>' : '') +
            '<button type="button" class="btn btn-xs btn-red host-kick-btn" data-pid="' + esc(p.id) + '" title="移出房间">✕</button>'
          : '';
        return '<div class="player-row ' + (p.id === st.selfId ? 'is-me' : '') + ' ' + (st.phase === "playing" && p.roundStatus === "correct" ? 'status-correct' : '') + ' ' + (!p.connected ? 'offline' : '') + '">' +
          '<div class="player-name"><span style="width:20px;color:var(--ink-muted);font-size:12px;">#' + (idx + 1) + '</span><span>' + p.avatar + '</span>' +
          '<span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">' + esc(p.name) + '</span>' +
          (p.isHost ? '<span title="房主">👑</span>' : '') + (!p.connected ? '<span class="muted">(离线)</span>' : '') +
          '</div><div class="player-score"><span>' + icon + ' ' + p.score + '</span>' + hostTools + '</div></div>';
      }).join("");

      const feedHtml = (st.chat || []).map(function(c) {
        if (c.kind === "chat") return '<div class="feed-item feed-chat"><strong>' + esc(c.sender) + '：</strong>' + esc(c.text) + '</div>';
        const cls = c.kind === "correct" ? "feed-correct" : c.kind === "hint" ? "feed-hint" : c.kind === "error" ? "feed-error" : "feed-system";
        return '<div class="feed-item ' + cls + '">' + esc(c.text) + '</div>';
      }).join("");

      root.innerHTML =
        '<div class="room-code-banner">' +
          '<div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">' +
            '<span style="font-weight:800;">' + esc(t("roomCodeLabel")) + '</span>' +
            '<span class="room-code-big">' + esc(st.code) + '</span>' +
            '<button class="btn btn-sm btn-primary" id="bannerCopyLinkBtn">' + esc(t("copyInviteBtn")) + '</button>' +
            '<button class="btn btn-sm btn-soft" id="bannerQrBtn">' + esc(t("qrBtn")) + '</button>' +
          '</div>' +
          '<button class="btn btn-sm" id="leaveRoomBtn">' + esc(t("leaveRoomBtn")) + '</button>' +
        '</div>' +
        '<div class="room-layout">' +
          '<div>' + mainHtml + '</div>' +
          '<aside style="display:flex;flex-direction:column;gap:16px;">' +
            '<section class="card" style="padding:16px;">' +
              '<strong style="font-size:15px;display:block;margin-bottom:10px;">' + esc(t("boardTitle")) + ' (' + st.players.length + ')</strong>' +
              '<div class="player-list">' + playersHtml + '</div>' +
            '</section>' +
            '<section class="card" style="padding:16px;">' +
              '<strong style="font-size:15px;display:block;margin-bottom:8px;">' + esc(t("chatTitle")) + '</strong>' +
              '<div class="feed-box" id="roomFeedBox">' + feedHtml + '</div>' +
              '<div style="display:flex;gap:6px;">' +
                '<input class="input" id="roomChatInput" value="' + esc(prevChatVal) + '" placeholder="' + esc(t("chatPh")) + '" maxlength="100" style="padding:8px 10px;font-size:13px;" />' +
                '<button class="btn btn-sm btn-blue" id="roomChatSend">' + esc(t("sendBtn")) + '</button>' +
              '</div>' +
            '</section>' +
          '</aside>' +
        '</div>';

      bindBgmDeckControls();
      const roomHistEl = document.getElementById("roomHistoryDrop");
      if (roomHistEl) roomHistEl.ontoggle = function() { app.room.historyOpen = roomHistEl.open; };
      if (st.phase === "playing" && st.round && st.round.question && st.round.question.kind === "cover" && st.round.question.cover) {
        renderCoverCanvas(st.round.question.cover, false);
      }

      const feedEl = document.getElementById("roomFeedBox");
      if (feedEl) feedEl.scrollTop = feedEl.scrollHeight;

      document.getElementById("bannerCopyLinkBtn").onclick = function() { copyText(shareUrl, "房间邀请链接已复制！"); };
      document.getElementById("bannerQrBtn").onclick = function() { openQrModal(shareUrl, st.code); };
      if (document.getElementById("lobbyQrBtn")) document.getElementById("lobbyQrBtn").onclick = function() { openQrModal(shareUrl, st.code); };
      document.getElementById("leaveRoomBtn").onclick = goHome;

      document.querySelectorAll(".room-react-btn").forEach(function(btn) {
        btn.onclick = function() { sendWs({ type: "reaction", emoji: btn.dataset.emoji }); };
      });
      document.querySelectorAll(".host-kick-btn").forEach(function(btn) {
        btn.onclick = function() { sendWs({ type: "kick_player", targetId: btn.dataset.pid }); };
      });
      document.querySelectorAll(".host-transfer-btn").forEach(function(btn) {
        btn.onclick = function() { sendWs({ type: "transfer_host", targetId: btn.dataset.pid }); };
      });

      if (document.getElementById("roomAdvToggleBtn")) {
        document.getElementById("roomAdvToggleBtn").onclick = function() { app.room.advOpen = !app.room.advOpen; renderRoom(); };
      }

      if (isHost && st.phase === "lobby") {
        function readRoomAdv() {
          if (!document.getElementById("roomEraSel")) {
            return {
              era: s.era || "", format: s.format || "", source: s.source || "", region: s.region || "",
              studio: s.studio || "", minRating: s.minRating || "", customTag: s.customTag || "",
              username: s.username || "", userColType: s.userColType || "2",
            };
          }
          let eraVal = document.getElementById("roomEraSel").value;
          let ctVal = document.getElementById("roomCustomTagInp").value.trim();
          if (/^(?:\\d{4}|\\d{4}\\s*[-–~]\\s*\\d{4})$/.test(ctVal) && !eraVal) { eraVal = ctVal; ctVal = ""; }
          return {
            era: eraVal,
            format: document.getElementById("roomFormatSel").value,
            source: document.getElementById("roomSourceSel").value,
            region: document.getElementById("roomRegionSel").value,
            studio: document.getElementById("roomStudioSel").value,
            minRating: document.getElementById("roomRatingSel").value,
            customTag: ctVal,
            username: document.getElementById("roomUserInp").value.trim(),
            userColType: document.getElementById("roomUserColSel").value,
          };
        }
        function pushSettings(extraPatch) {
          const adv = readRoomAdv();
          sendWs({
            type: "update_settings",
            settings: Object.assign({
              gameType: document.getElementById("rsType").value,
              difficulty: document.getElementById("rsDiff").value,
              answerMode: document.getElementById("rsMode").value,
              pool: document.getElementById("rsPool").value,
              rounds: Number(document.getElementById("rsRounds").value),
              roundSeconds: Number(document.getElementById("rsSeconds").value),
              tag: document.getElementById("rsTag").value,
            }, adv, extraPatch || {}),
          });
        }
        ["rsType", "rsDiff", "rsMode", "rsPool", "rsRounds", "rsSeconds", "rsTag", "roomEraSel", "roomFormatSel", "roomSourceSel", "roomRegionSel", "roomStudioSel", "roomRatingSel", "roomUserColSel"].forEach(function(id) {
          const el = document.getElementById(id); if (el) el.onchange = function() { pushSettings(); };
        });
        if (document.getElementById("roomAdvApplyBtn")) document.getElementById("roomAdvApplyBtn").onclick = function() { pushSettings(); showToast("已同步房间筛选条件"); };
        if (document.getElementById("roomCustomTagInp")) document.getElementById("roomCustomTagInp").addEventListener("keydown", function(e) { if (e.key === "Enter") pushSettings(); });
        if (document.getElementById("roomUserInp")) document.getElementById("roomUserInp").addEventListener("keydown", function(e) { if (e.key === "Enter") pushSettings(); });
        if (document.getElementById("roomResetFiltersBtn")) {
          document.getElementById("roomResetFiltersBtn").onclick = function() {
            pushSettings({ pool: "popular", tag: "", customTag: "", era: "", format: "", source: "", region: "", studio: "", minRating: "", username: "", userColType: "2" });
          };
        }
        document.querySelectorAll(".room-rm-chip").forEach(function(btn) {
          btn.onclick = function() {
            const k = btn.dataset.key;
            const patch = k === "username" ? { username: "", userColType: "2" } : { [k]: "" };
            pushSettings(patch);
          };
        });
        document.querySelectorAll(".room-quick-theme").forEach(function(btn) {
          btn.onclick = function() {
            const qt = QUICK_THEMES.find(function(x) { return x.id === btn.dataset.tid; });
            if (!qt) return;
            pushSettings(qt.patch);
            showToast("房间已切换：" + qt.label);
          };
        });
        const startBtn = document.getElementById("roomStartBtn");
        if (startBtn) startBtn.onclick = function() { pushSettings(); setTimeout(function() { sendWs({ type: "start_game" }); }, 60); };
      }

      document.querySelectorAll(".room-choice").forEach(function(btn) {
        btn.onclick = function() {
          app.room.pickedChoiceId = Number(btn.dataset.id);
          sendWs({ type: "submit_guess", subjectId: Number(btn.dataset.id), title: btn.dataset.title });
        };
      });

      const rGuessInp = document.getElementById("roomGuessInput");
      const rSuggest = document.getElementById("roomSuggestList");
      if (rGuessInp && rSuggest) {
        bindAutocomplete(rGuessInp, rSuggest, function(sel) { sendWs({ type: "submit_guess", text: sel.text, title: sel.title, subjectId: sel.id }); rGuessInp.value = ""; });
        document.getElementById("roomGuessSubmit").onclick = function() {
          const val = rGuessInp.value.trim(); if (!val) return;
          sendWs({ type: "submit_guess", text: val, title: app.search.selected ? app.search.selected.name_cn : val, subjectId: app.search.selected ? app.search.selected.id : null });
          rGuessInp.value = "";
        };
        if (wasFocusedGuess) rGuessInp.focus();
      }

      if (document.getElementById("hostSkipBtn")) document.getElementById("hostSkipBtn").onclick = function() { sendWs({ type: "host_skip" }); };
      if (document.getElementById("rematchBtn")) document.getElementById("rematchBtn").onclick = function() { sendWs({ type: "back_to_lobby" }); };
      if (document.getElementById("copyReportBtn")) document.getElementById("copyReportBtn").onclick = function() { copyText(buildShareReport(st), "团建战报已复制！"); };

      const chatInp = document.getElementById("roomChatInput");
      function sendChat() { const text = chatInp.value.trim(); if (!text) return; sendWs({ type: "chat", text: text }); chatInp.value = ""; }
      document.getElementById("roomChatSend").onclick = sendChat;
      chatInp.addEventListener("keydown", function(e) { if (e.key === "Enter") sendChat(); });
      if (wasFocusedChat) chatInp.focus();
    }

    function render() {
      if (app.view === "home") renderHome();
      else if (app.view === "daily") renderDaily();
      else if (app.view === "solo") renderSolo();
      else if (app.view === "join") renderJoinRoom();
      else if (app.view === "room") renderRoom();
    }

    // --- Global Keyboard Shortcuts ---
    document.addEventListener("keydown", function(e) {
      if (e.key === "Escape") {
        closeModal();
        return;
      }
      const tag = document.activeElement ? document.activeElement.tagName : "";
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;

      if (e.code === "Space" && document.getElementById("bgmPlayBtn")) {
        e.preventDefault(); BGM.togglePlay(); return;
      }
      if ((e.key === "r" || e.key === "R") && document.getElementById("bgmReplayBtn")) {
        BGM.replay(); return;
      }
      if ((e.key === "c" || e.key === "C") && document.getElementById("bgmChorusBtn")) {
        BGM.toggleChorus(); return;
      }
      if (e.key >= "1" && e.key <= "4") {
        const idx = Number(e.key) - 1;
        const btns = document.querySelectorAll(".solo-choice, .daily-choice, .room-choice");
        if (btns[idx] && !btns[idx].disabled) { btns[idx].click(); return; }
      }
      if (e.key === "h" || e.key === "H") {
        if (app.view === "solo" && app.solo.question && !app.solo.reveal) {
          const nextLvl = app.solo.hintLevel + 1;
          const maxLvl = app.solo.question.mode === "input" ? 3 : 2;
          if (nextLvl <= maxLvl) unlockSoloHint(nextLvl);
        } else if (app.view === "daily" && !app.daily.reveal && app.daily.hintLevel < 2) {
          unlockDailyHint(app.daily.hintLevel + 1);
        }
        return;
      }
      if ((e.key === "s" || e.key === "S") && app.view === "solo" && app.solo.question && !app.solo.reveal) {
        skipSoloQuestion(); return;
      }
      if (e.key === "Enter") {
        if (app.view === "solo" && app.solo.reveal && !app.solo.survivalOver) loadSoloQuestion("");
        else if (app.view === "daily" && app.daily.reveal && !app.daily.finished) advanceDaily();
      }
    });

    // --- Initial Boot Routing ---
    if (BOOTSTRAP.initialRoom) openRoomJoin(BOOTSTRAP.initialRoom);
    else if (BOOTSTRAP.initialView === "daily") startDailyView();
    else if (BOOTSTRAP.initialChallenge) startSoloView(BOOTSTRAP.initialChallenge, BOOTSTRAP.initialGameType);
    else render();
  })();
  </script>
</body>
</html>`;
