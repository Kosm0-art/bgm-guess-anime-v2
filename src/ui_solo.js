// Auto-split UI module: ui_solo.js
export const UI_SOLO = `    // --- V2 Solo Mode + Zero-Latency Prefetch Queue + 3-Heart Survival ---
    function getSoloFilterKey() {
      const s = app.solo;
      return [s.gameType, s.difficulty, s.pool, s.tag, s.customTag, s.era, s.format, s.source, s.region, s.studio, s.minRating, s.username, s.userColType, s.mode].join("|");
    }

    function buildSoloQueryParams(excludeIds) {
      const s = app.solo;
      const params = new URLSearchParams({
        gameType: s.gameType, difficulty: s.difficulty, pool: s.pool,
        tag: s.tag, mode: s.mode, exclude: (excludeIds || []).join(","),
      });
      if (s.customTag) params.set("customTag", s.customTag);
      if (s.era) params.set("era", s.era);
      if (s.format) params.set("format", s.format);
      if (s.source) params.set("source", s.source);
      if (s.region) params.set("region", s.region);
      if (s.studio) params.set("studio", s.studio);
      if (s.minRating) params.set("minRating", s.minRating);
      if (s.username) { params.set("username", s.username); params.set("userColType", s.userColType || "2"); }
      if (s.question && s.question.qToken) params.set("excludeToken", s.question.qToken);
      if (s.seenAnswerTitles && s.seenAnswerTitles.length > 0) {
        params.set("excludeTitles", s.seenAnswerTitles.slice(-24).join("|"));
      }
      if (s.seenChoiceTitles && s.seenChoiceTitles.length > 0) {
        params.set("avoidTitles", s.seenChoiceTitles.slice(-18).join("|"));
      }
      return params;
    }

    function scheduleSoloPrefetch() {
      const s = app.solo;
      if (s.challengeId || s.survivalOver) return;
      const key = getSoloFilterKey();
      if (s.prefetch && s.prefetch.filterKey === key) return;
      const params = buildSoloQueryParams(s.seenIds.slice(-30));
      const entry = { filterKey: key, data: null, promise: null };
      entry.promise = fetch("/api/single/question?" + params.toString())
        .then(function(r) { return r.ok ? r.json() : null; })
        .then(function(data) {
          if (data && !data.error) {
            entry.data = data;
            // Pre-warm iPad Apple M4A cache silently!
            if (!BGM.canPlayOggNative() && data.kind === "bgm" && data.audio && data.audio.m4aHints) {
              BGM.fetchClientAppleM4a(data.audio.m4aHints).catch(function() {});
            }
            const tag = document.getElementById("prefetchReadyBadge");
            if (tag) tag.classList.remove("hidden");
          }
          return data;
        })
        .catch(function() { return null; });
      s.prefetch = entry;
    }

    function startSoloView(challengeId, forceGameType) {
      disconnectRoom(true);
      app.view = "solo";
      const typeChanged = forceGameType && app.solo.gameType !== forceGameType;
      if (forceGameType) app.solo.gameType = forceGameType;
      if (typeChanged) app.solo.prefetch = null;
      if (challengeId) app.solo.challengeId = challengeId;
      else setUrlPath("/");
      render();
      if (!app.solo.question || challengeId || typeChanged) loadSoloQuestion(challengeId || "");
    }

    function toggleSurvivalMode(enable) {
      app.solo.survival = Boolean(enable);
      app.solo.lives = 3;
      app.solo.survivalOver = false;
      app.solo.score = 0;
      app.solo.streak = 0;
      app.solo.solved = 0;
      app.solo.prefetch = null;
      loadSoloQuestion("");
    }

    async function loadSoloQuestion(directSubjectId) {
      BGM.stop();
      const s = app.solo;
      s.error = ""; s.hintLevel = 0; s.hints = {}; s.attempts = 0; s.feedback = null; s.reveal = null;
      app.search = { selected: null };

      const curKey = getSoloFilterKey();
      // Instant 0ms swap if prefetched question matches current filters!
      if (!directSubjectId && s.prefetch && s.prefetch.filterKey === curKey) {
        const pf = s.prefetch;
        s.prefetch = null;
        if (pf.data) {
          applyLoadedSoloQuestion(pf.data);
          scheduleSoloPrefetch();
          return;
        }
        if (pf.promise) {
          s.loading = true; s.question = null; render();
          const waited = await pf.promise;
          if (waited && !waited.error) {
            s.loading = false;
            applyLoadedSoloQuestion(waited);
            scheduleSoloPrefetch();
            return;
          }
        }
      }

      s.loading = true; s.question = null; s.prefetch = null; render();
      try {
        const params = buildSoloQueryParams(s.seenIds.slice(-30));
        if (directSubjectId) params.set("subjectId", directSubjectId);
        const resp = await fetch("/api/single/question?" + params.toString());
        const data = await resp.json();
        if (!resp.ok) throw new Error(data.error || "加载题目失败");
        s.loading = false;
        applyLoadedSoloQuestion(data);
        scheduleSoloPrefetch();
      } catch (err) {
        s.loading = false;
        s.error = err.message || "拉取题目失败，请重试";
        render();
      }
    }

    function applyLoadedSoloQuestion(data) {
      app.solo.question = data;
      app.solo.challengeId = "";
      if (data && Array.isArray(data.choices)) {
        if (!Array.isArray(app.solo.seenChoiceTitles)) app.solo.seenChoiceTitles = [];
        data.choices.forEach(function(c) {
          if (c && c.title) app.solo.seenChoiceTitles.push(c.title);
        });
        if (app.solo.seenChoiceTitles.length > 36) {
          app.solo.seenChoiceTitles = app.solo.seenChoiceTitles.slice(-24);
        }
      }
      if (data.kind === "bgm" && data.audio) {
        BGM.prepareTrack("solo:" + data.qToken, data.audio, false);
      }
      render();
    }

    async function unlockSoloHint(level) {
      if (!app.solo.question || app.solo.reveal || app.solo.hintLevel >= level) return;
      try {
        const resp = await fetch("/api/single/hint", {
          method: "POST", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ qToken: app.solo.question.qToken, level: level }),
        });
        const data = await resp.json();
        if (!resp.ok) throw new Error(data.error || "获取提示失败");
        app.solo.hintLevel = data.hintLevel;
        app.solo.hints = Object.assign({}, app.solo.hints, data.hints || {});
        if (data.cover) app.solo.question.cover = data.cover;
        SFX.hint(); render();
      } catch (err) { showToast(err.message); }
    }

    async function submitSoloGuess(opts) {
      const s = app.solo;
      if (!s.question || s.reveal) return;
      const revealOnWrong = Boolean(opts.isChoice) || s.attempts >= 2;
      try {
        const resp = await fetch("/api/single/guess", {
          method: "POST", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            qToken: s.question.qToken, text: opts.text || "", title: opts.title || "",
            subjectId: opts.subjectId || null, revealOnWrong: revealOnWrong,
          }),
        });
        const data = await resp.json();
        if (!resp.ok) throw new Error(data.error || "验证失败");
        s.attempts += 1;
        if (data.correct) {
          const pen = s.hintLevel === 0 ? 0 : s.hintLevel === 1 ? 20 : s.hintLevel === 2 ? 45 : 65;
          const bonus = Math.min(s.streak * 15, 75);
          const mult = s.question.scoreMultiplier || 1;
          const earned = Math.round(Math.max(25, 100 - pen + bonus) * mult);
          s.score += earned; s.streak += 1; s.solved += 1;
          if (s.score > careerStats.bestScore) careerStats.bestScore = s.score;
          if (s.survival && s.score > careerStats.bestSurvival) careerStats.bestSurvival = s.score;
          recordAnswerStat(s.question.kind, true, s.streak);
          s.reveal = data.reveal;
          BGM.allowFullListen();
          s.feedback = { ok: true, text: "🎉 猜对了！+" + earned + " 分" + (s.streak >= 2 ? "（🔥 " + s.streak + " 连胜！）" : "") };
          if (data.reveal && data.reveal.id) {
            s.seenIds.push(data.reveal.id);
            if (data.reveal.displayTitle) s.seenAnswerTitles.push(data.reveal.displayTitle);
            s.history.unshift(Object.assign({}, data.reveal, { correct: true, earned: earned }));
          }
          SFX.correct(); Confetti.burst(s.streak >= 3 ? 52 : 28);
        } else {
          SFX.wrong();
          if (revealOnWrong && data.reveal) {
            s.streak = 0;
            recordAnswerStat(s.question.kind, false, 0);
            s.reveal = data.reveal;
            BGM.allowFullListen();
            if (s.survival) {
              s.lives = Math.max(0, s.lives - 1);
              if (s.lives <= 0) s.survivalOver = true;
            }
            s.feedback = { ok: false, text: s.survival ? ("💔 答错了！剩余生命：" + s.lives) : "😅 没猜中，看看正确答案吧！" };
            if (data.reveal && data.reveal.id) {
              s.seenIds.push(data.reveal.id);
              if (data.reveal.displayTitle) s.seenAnswerTitles.push(data.reveal.displayTitle);
              s.history.unshift(Object.assign({}, data.reveal, { correct: false, earned: 0 }));
            }
          } else {
            s.feedback = { ok: false, text: "❌ 不对哦，还有 " + (3 - s.attempts) + " 次机会！" };
          }
        }
        render();
        if (!data.correct) {
          const st = document.querySelector(".clue-stage");
          if (st) { st.classList.add("shake"); setTimeout(function() { st.classList.remove("shake"); }, 380); }
        }
      } catch (err) { showToast(err.message); }
    }

    async function skipSoloQuestion() {
      const s = app.solo;
      if (!s.question || s.reveal) return;
      try {
        const resp = await fetch("/api/single/reveal", {
          method: "POST", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ qToken: s.question.qToken }),
        });
        const data = await resp.json();
        if (!resp.ok) throw new Error(data.error || "揭晓失败");
        s.streak = 0;
        recordAnswerStat(s.question.kind, false, 0);
        if (s.survival) {
          s.lives = Math.max(0, s.lives - 1);
          if (s.lives <= 0) s.survivalOver = true;
        }
        s.reveal = data.reveal;
        BGM.allowFullListen();
        s.feedback = { ok: false, text: "已跳过本题，看看是哪部番吧～" };
        if (data.reveal && data.reveal.id) {
          s.seenIds.push(data.reveal.id);
          if (data.reveal.displayTitle) s.seenAnswerTitles.push(data.reveal.displayTitle);
          s.history.unshift(Object.assign({}, data.reveal, { correct: false, earned: 0 }));
        }
        render();
      } catch (err) { showToast(err.message); }
    }

    function openSoloConfigModal(existingStartKey, existingStartSurvival) {
      const s = app.solo;
      const startKey = existingStartKey !== undefined ? existingStartKey : getSoloFilterKey();
      const startSurvival = existingStartSurvival !== undefined ? existingStartSurvival : Boolean(s.survival);
      const poolOptions = BOOTSTRAP.pools.map(function(p) {
        return '<option value="' + p.id + '" ' + (s.pool === p.id ? 'selected' : '') + '>' + esc(getPoolLabel(p)) + '</option>';
      }).join("");
      const tagOptions = '<option value="">' + esc(t("optAnyTag")) + '</option>' + BOOTSTRAP.tags.map(function(tg) {
        return '<option value="' + esc(tg) + '" ' + (s.tag === tg ? 'selected' : '') + '>#' + esc(getTagLabel(tg)) + '</option>';
      }).join("");

      document.getElementById("modalSlot").innerHTML =
        '<div class="modal-backdrop" id="modalBackdrop"><div class="modal-card modal-card-wide">' +
          '<div class="modal-head">' +
            '<h3 style="font-size:19px;font-weight:900;">⚙️ 游戏设置</h3>' +
            '<button type="button" class="btn btn-xs" id="modalCloseBtn">✕</button>' +
          '</div>' +
          '<div class="settings-grid">' +
            renderGameTypeAndDiffHtml(s.gameType, s.difficulty, "soloTypeSel", "soloDiffSel", false) +
            '<div class="field"><label>生命</label><select class="select" id="soloLifeSel">' +
              '<option value="endless" ' + (!s.survival ? 'selected' : '') + '>' + esc(t("modeEndless")) + '</option>' +
              '<option value="survival" ' + (s.survival ? 'selected' : '') + '>' + esc(t("modeSurvival")) + '</option>' +
            '</select></div>' +
            '<div class="field"><label>' + esc(t("lblMode")) + '</label><select class="select" id="soloModeSel">' +
              '<option value="choice" ' + (s.mode === "choice" ? 'selected' : '') + '>' + esc(t("optChoice")) + '</option>' +
              '<option value="input" ' + (s.mode === "input" ? 'selected' : '') + '>' + esc(t("optInput")) + '</option>' +
            '</select></div>' +
            '<div class="field"><label>' + esc(t("lblPool")) + '</label><select class="select" id="soloPoolSel">' + poolOptions + '</select></div>' +
            '<div class="field"><label>' + esc(t("lblTag")) + '</label><select class="select" id="soloTagSel">' + tagOptions + '</select></div>' +
          '</div>' +
          renderAdvancedFilterSectionHtml(s, "solo", s.advOpen, false) +
          '<div class="chip-row mt-16" style="justify-content:flex-end;">' +
            '<button type="button" class="btn btn-sm btn-primary" id="soloConfigApplyBtn">✅ 应用设置</button>' +
          '</div>' +
        '</div></div>';

      function syncInputs(normalizeYear) {
        if (document.getElementById("soloTypeSel")) {
          s.gameType = document.getElementById("soloTypeSel").value;
          s.difficulty = document.getElementById("soloDiffSel").value;
          s.survival = document.getElementById("soloLifeSel").value === "survival";
          s.mode = document.getElementById("soloModeSel").value;
          s.pool = document.getElementById("soloPoolSel").value;
          s.tag = document.getElementById("soloTagSel").value;
        }
        if (document.getElementById("soloEraSel")) {
          s.era = document.getElementById("soloEraSel").value;
          s.format = document.getElementById("soloFormatSel").value;
          s.source = document.getElementById("soloSourceSel").value;
          s.region = document.getElementById("soloRegionSel").value;
          s.studio = document.getElementById("soloStudioSel").value;
          s.minRating = document.getElementById("soloRatingSel").value;
          const rawCt = document.getElementById("soloCustomTagInp").value.trim();
          if (normalizeYear && /^(?:\\d{4}|\\d{4}\\s*[-–~]\\s*\\d{4})$/.test(rawCt) && !s.era) {
            s.era = rawCt; s.customTag = "";
          } else {
            s.customTag = rawCt;
          }
          s.username = document.getElementById("soloUserInp").value.trim();
          s.userColType = document.getElementById("soloUserColSel").value;
        }
      }

      function applyIfChanged() {
        const survivalChanged = Boolean(s.survival) !== startSurvival;
        if (survivalChanged) {
          s.lives = 3; s.survivalOver = false; s.score = 0; s.streak = 0; s.solved = 0;
        }
        if (survivalChanged || getSoloFilterKey() !== startKey) {
          s.prefetch = null;
          loadSoloQuestion("");
        }
      }

      function finishConfig() {
        syncInputs(true);
        onModalClose = null;
        document.getElementById("modalSlot").innerHTML = "";
        applyIfChanged();
      }

      onModalClose = function() {
        if (s.customTag && /^(?:\\d{4}|\\d{4}\\s*[-–~]\\s*\\d{4})$/.test(s.customTag) && !s.era) {
          s.era = s.customTag; s.customTag = "";
        }
        applyIfChanged();
      };

      document.getElementById("modalCloseBtn").onclick = finishConfig;
      document.getElementById("soloConfigApplyBtn").onclick = finishConfig;
      document.getElementById("modalBackdrop").onclick = function(e) { if (e.target.id === "modalBackdrop") finishConfig(); };

      ["soloTypeSel", "soloDiffSel", "soloLifeSel", "soloModeSel", "soloPoolSel", "soloTagSel", "soloEraSel", "soloFormatSel", "soloSourceSel", "soloRegionSel", "soloStudioSel", "soloRatingSel", "soloUserColSel"].forEach(function(id) {
        const el = document.getElementById(id);
        if (el) el.onchange = function() { syncInputs(false); openSoloConfigModal(startKey, startSurvival); };
      });
      if (document.getElementById("soloCustomTagInp")) {
        const ctEl = document.getElementById("soloCustomTagInp");
        ctEl.oninput = function() { s.customTag = ctEl.value.trim(); };
        ctEl.addEventListener("keydown", function(e) { if (e.key === "Enter") finishConfig(); });
      }
      if (document.getElementById("soloUserInp")) {
        const uEl = document.getElementById("soloUserInp");
        uEl.oninput = function() { s.username = uEl.value.trim(); };
        uEl.addEventListener("keydown", function(e) { if (e.key === "Enter") finishConfig(); });
      }
      if (document.getElementById("soloAdvToggleBtn")) {
        document.getElementById("soloAdvToggleBtn").onclick = function() { syncInputs(false); s.advOpen = !s.advOpen; openSoloConfigModal(startKey, startSurvival); };
      }
      if (document.getElementById("soloAdvApplyBtn")) {
        document.getElementById("soloAdvApplyBtn").onclick = finishConfig;
      }
      if (document.getElementById("soloResetFiltersBtn")) {
        document.getElementById("soloResetFiltersBtn").onclick = function() {
          Object.assign(s, { mode: "choice", pool: "popular", tag: "", customTag: "", era: "", format: "", source: "", region: "", studio: "", minRating: "", username: "", userColType: "2" });
          openSoloConfigModal(startKey, startSurvival);
        };
      }
      document.querySelectorAll(".solo-rm-chip").forEach(function(btn) {
        btn.onclick = function() {
          syncInputs(false);
          const k = btn.dataset.key;
          if (k === "username") { s.username = ""; s.userColType = "2"; }
          else if (k === "pool") s.pool = "popular";
          else if (k === "mode") s.mode = "choice";
          else if (k && s[k] !== undefined) s[k] = "";
          openSoloConfigModal(startKey, startSurvival);
        };
      });
      document.querySelectorAll(".solo-quick-theme").forEach(function(btn) {
        btn.onclick = function() {
          const qt = QUICK_THEMES.find(function(x) { return x.id === btn.dataset.tid; });
          if (!qt) return;
          Object.assign(s, qt.patch);
          showToast("已切换：" + qt.label);
          onModalClose = null;
          document.getElementById("modalSlot").innerHTML = "";
          if (Boolean(s.survival) !== startSurvival) {
            s.lives = 3; s.survivalOver = false; s.score = 0; s.streak = 0; s.solved = 0;
          }
          s.prefetch = null;
          loadSoloQuestion("");
        };
      });
    }

    function renderSolo() {
      const s = app.solo;
      const DM = getDiffMeta(), TM = getTypeMeta();
      const qDiffId = (s.question && s.question.difficulty) || s.difficulty || "easy";
      const qDiff = DM[qDiffId] || DM.easy;
      const qKind = (s.question && s.question.kind) || "synopsis";
      const qMeta = TM[qKind] || TM.synopsis;
      const basePts = Math.max(25, 100 - (s.hintLevel === 0 ? 0 : s.hintLevel === 1 ? 20 : s.hintLevel === 2 ? 45 : 65));
      const potentialPoints = Math.round(basePts * qDiff.mult);
      const nextReady = Boolean(s.prefetch && s.prefetch.data && s.prefetch.filterKey === getSoloFilterKey());
      const soloFilterCount = countAdvancedFilters(s, true);

      let stageHtml = "";
      if (s.survival && s.survivalOver) {
        stageHtml =
          '<div class="clue-stage center-box">' +
            '<h2 style="font-size:26px;font-weight:900;">' + esc(t("survivalOverTitle")) + '</h2>' +
            '<div style="font-size:38px;font-weight:900;color:var(--pink);margin:10px 0;">' + s.score + ' 分</div>' +
            '<p class="muted">本轮命中 ' + s.solved + ' 部 · 历史生存最高：' + careerStats.bestSurvival + ' 分</p>' +
            (s.reveal ? renderRevealCardHtml(s.reveal, false, '') : '') +
            '<div class="chip-row mt-16" style="justify-content:center;">' +
              '<button class="btn btn-primary btn-lg" id="survRetryBtn">' + esc(t("survivalRetry")) + '</button>' +
              '<button class="btn btn-gold" id="survCopyBtn">' + esc(t("survivalCopy")) + '</button>' +
            '</div>' +
          '</div>';
      } else if (s.loading) {
        stageHtml = '<div class="clue-stage center-box"><span class="spinner"></span><p class="mt-12" style="font-weight:800;">' + esc(t("loadingQ")) + '</p></div>';
      } else if (s.error) {
        stageHtml = '<div class="clue-stage center-box"><p style="font-weight:800;color:var(--red);">' + esc(s.error) + '</p><button class="btn btn-primary mt-12" id="soloRetryBtn">' + esc(t("retryBtn")) + '</button></div>';
      } else if (s.question) {
        let answerArea = "";
        if (!s.reveal) {
          if (s.question.mode === "choice") {
            answerArea = '<div class="choices-grid">' + (s.question.choices || []).map(function(c, idx) {
              return '<button class="choice-btn solo-choice" data-title="' + esc(c.title) + '">' +
                '<span class="choice-main"><span>' + String.fromCharCode(65 + idx) + '. ' + esc(getChoicePrimary(c)) + '</span><span class="kbd">' + (idx + 1) + '</span></span>' +
                '<span class="choice-sub">' + esc(getChoiceSecondary(c)) + '</span></button>';
            }).join("") + '</div>';
          } else {
            answerArea =
              '<div class="search-box"><div class="search-row">' +
                '<input class="input" id="soloGuessInput" placeholder="' + esc(t("inputPh")) + '" autocomplete="off" />' +
                '<button class="btn btn-primary" id="soloGuessSubmit">' + esc(t("submitBtn")) + '</button>' +
              '</div><div class="suggest-list hidden" id="soloSuggestList"></div></div>';
          }
        }

        const isLongClue = s.question.shortClue && s.question.shortClue.length > 95;
        const clueBodyHtml = qKind === "bgm"
          ? renderBgmDeckHtml(s.question.audio)
          : qKind === "emoji"
            ? renderEmojiStageHtml(s.question.emoji)
            : qKind === "cover"
              ? renderCoverStageHtml(s.question.cover, Boolean(s.reveal))
              : '<div class="clue-quote ' + (isLongClue ? 'clue-long' : '') + '">' + formatClueHtml(s.question.shortClue) + '</div>';

        stageHtml =
          '<div class="clue-stage">' +
            '<div class="clue-eyebrow">' +
              '<div class="chip-row">' +
                '<span class="tag-badge ' + qMeta.badge + '">' + esc(qMeta.label) + '</span>' +
                '<span class="tag-badge ' + qDiff.badgeCls + '">' + esc(qDiff.shortLabel) + '</span>' +
              '</div>' +
              '<span class="muted">' + esc(t("potentialPts")) + ' <strong>' + potentialPoints + '</strong>' + esc(t("ptsUnit")) + '</span>' +
            '</div>' +
            clueBodyHtml +
            renderHintsHtml(s.hints, s.hintLevel, qKind) +
            (!s.reveal
              ? '<div class="chip-row mt-16">' +
                  '<button class="btn btn-sm btn-soft" id="hintBtn1" ' + (s.hintLevel >= 1 ? 'disabled' : '') + '>' + esc(t("hint1Btn")) + '</button>' +
                  '<button class="btn btn-sm btn-soft" id="hintBtn2" ' + (s.hintLevel >= 2 ? 'disabled' : '') + '>' + esc(t("hint2Btn")) + '</button>' +
                  (s.question.mode === "input" ? '<button class="btn btn-sm btn-soft" id="hintBtn3" ' + (s.hintLevel >= 3 ? 'disabled' : '') + '>' + esc(t("hint3Btn")) + '</button>' : '') +
                  '<button class="btn btn-sm" id="soloSkipBtn">' + esc(t("skipBtn")) + '</button>' +
                '</div>'
              : '') +
            answerArea +
            (s.feedback ? '<div class="feedback-banner ' + (s.feedback.ok ? 'feedback-ok' : 'feedback-err') + '">' + esc(s.feedback.text) + '</div>' : '') +
            (s.reveal ? renderRevealCardHtml(s.reveal, Boolean(s.feedback && s.feedback.ok),
              '<button class="btn btn-sm btn-gold" id="shareSingleQBtn">' + esc(t("shareQBtn")) + '</button>' +
              '<button class="btn btn-sm btn-primary" id="soloNextBtn">' + esc(t("nextBtn")) + ' <span id="prefetchReadyBadge" class="' + (nextReady ? '' : 'hidden') + '" style="font-size:11px;opacity:0.9;">' + esc(t("nextReadyTag")) + '</span></button>') : '') +
          '</div>';
      }

      const heartsHtml = s.survival ? '<span class="stat-pill hot">' + "❤️".repeat(s.lives) + "🖤".repeat(Math.max(0, 3 - s.lives)) + '</span>' : '';
      const historyHtml = s.history.length
        ? '<details class="history-drop" id="soloHistoryDrop"' + (s.historyOpen ? ' open' : '') + '>' +
            '<summary><span>' + esc(t("historyTitle")) + ' (' + s.history.length + ')</span><span class="chev">▾</span></summary>' +
            '<div class="history-drop-body"><div class="history-list">' +
            s.history.slice(0, 12).map(function(h) {
              const ic = h.kind === 'bgm' ? '🎵 ' : h.kind === 'emoji' ? '🧩 ' : h.kind === 'cover' ? '🖼️ ' : '';
              return '<a class="history-card" href="' + esc(h.bgmUrl) + '" target="_blank" rel="noopener" style="color:inherit;text-decoration:none;">' +
                (h.coverProxyUrl ? '<img class="history-thumb" src="' + esc(h.coverProxyUrl) + '" alt="" />' : '') +
                '<div style="min-width:0;"><div style="font-weight:800;font-size:14px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">' +
                (h.correct ? '✅ ' : '❌ ') + ic + esc(currentLang === "ja" && h.originalTitle ? h.originalTitle : h.displayTitle) + '</div>' +
                '<div class="muted">' + esc(h.year) + ' · ★ ' + (h.score || '-') + (h.earned ? ' · +' + h.earned : '') + '</div></div></a>';
            }).join("") + '</div></div></details>'
        : '';

      root.innerHTML =
        '<div class="stats-bar">' +
          heartsHtml +
          '<span class="stat-pill">' + esc(t("statScore")) + ' ' + s.score + '</span>' +
          '<span class="stat-pill ' + (s.streak >= 3 ? 'hot' : '') + '">' + esc(t("statStreak")) + ' ' + s.streak + '</span>' +
          '<span class="stat-pill">' + esc(t("statSolved")) + ' ' + s.solved + '</span>' +
          '<span class="stat-pill">' + esc(t("statBest")) + ' ' + (s.survival ? careerStats.bestSurvival : careerStats.bestScore) + '</span>' +
          '<button class="btn btn-sm ' + (soloFilterCount > 0 ? 'btn-purple' : 'btn-soft') + '" id="soloConfigBtn">⚙️ 设置' + (soloFilterCount > 0 ? ' (' + soloFilterCount + ')' : '') + '</button>' +
        '</div>' +
        stageHtml + historyHtml;

      bindBgmDeckControls();
      const soloHistEl = document.getElementById("soloHistoryDrop");
      if (soloHistEl) soloHistEl.ontoggle = function() { s.historyOpen = soloHistEl.open; };
      if (s.question && s.question.kind === "cover" && s.question.cover) {
        renderCoverCanvas(s.question.cover, Boolean(s.reveal));
      }

      document.getElementById("soloConfigBtn").onclick = function() { openSoloConfigModal(); };
      if (document.getElementById("survRetryBtn")) document.getElementById("survRetryBtn").onclick = function() { toggleSurvivalMode(true); };
      if (document.getElementById("survCopyBtn")) {
        document.getElementById("survCopyBtn").onclick = function() {
          copyText("❤️ 一句话猜番 Pro · 3命生存挑战" + NL + "⭐ 得分：" + s.score + " 分 · 命中 " + s.solved + " 部！" + NL + "👉 " + location.origin + "/", "生存战绩已复制！");
        };
      }

      if (document.getElementById("soloRetryBtn")) document.getElementById("soloRetryBtn").onclick = function() { loadSoloQuestion(""); };
      if (document.getElementById("hintBtn1")) document.getElementById("hintBtn1").onclick = function() { unlockSoloHint(1); };
      if (document.getElementById("hintBtn2")) document.getElementById("hintBtn2").onclick = function() { unlockSoloHint(2); };
      if (document.getElementById("hintBtn3")) document.getElementById("hintBtn3").onclick = function() { unlockSoloHint(3); };
      if (document.getElementById("soloSkipBtn")) document.getElementById("soloSkipBtn").onclick = skipSoloQuestion;
      if (document.getElementById("soloNextBtn")) document.getElementById("soloNextBtn").onclick = function() { loadSoloQuestion(""); };
      if (document.getElementById("shareSingleQBtn")) {
        document.getElementById("shareSingleQBtn").onclick = function() {
          const kind = (s.question && s.question.kind) || "synopsis";
          copyText(location.origin + "/?q=" + s.reveal.id + "&diff=" + s.difficulty + "&type=" + kind, "本题挑战链接已复制！");
        };
      }
      document.querySelectorAll(".solo-choice").forEach(function(btn) {
        btn.onclick = function() { submitSoloGuess({ title: btn.dataset.title, isChoice: true }); };
      });
      const soloInp = document.getElementById("soloGuessInput");
      const soloList = document.getElementById("soloSuggestList");
      if (soloInp && soloList) {
        bindAutocomplete(soloInp, soloList, function(sel) {
          submitSoloGuess({ text: sel.text, title: sel.title, subjectId: sel.id, isChoice: false });
        });
        document.getElementById("soloGuessSubmit").onclick = function() {
          const val = soloInp.value.trim(); if (!val) return;
          submitSoloGuess({ text: val, title: app.search.selected ? app.search.selected.name_cn : val, subjectId: app.search.selected ? app.search.selected.id : null, isChoice: false });
        };
      }
    }

    // --- Autocomplete ---
    function bindAutocomplete(inputEl, listEl, onSubmit) {
      let debounceTimer = null, items = [], activeIdx = -1;
      function renderSuggest() {
        if (!items.length) { listEl.classList.add("hidden"); return; }
        listEl.innerHTML = items.map(function(it, idx) {
          return '<div class="suggest-item ' + (idx === activeIdx ? 'active' : '') + '" data-idx="' + idx + '">' +
            '<div><div class="suggest-title">' + esc(it.name_cn || it.name) + '</div>' +
            (it.name && it.name !== it.name_cn ? '<div class="suggest-sub">' + esc(it.name) + '</div>' : '') +
            '</div><span class="suggest-sub">' + esc((it.date || '').slice(0, 4)) + '</span></div>';
        }).join("");
        listEl.classList.remove("hidden");
        listEl.querySelectorAll(".suggest-item").forEach(function(row) {
          row.onmousedown = function(e) {
            e.preventDefault();
            const picked = items[Number(row.dataset.idx)]; if (!picked) return;
            inputEl.value = picked.name_cn || picked.name; app.search.selected = picked; listEl.classList.add("hidden");
            onSubmit({ text: inputEl.value, title: picked.name_cn || picked.name, id: picked.id });
          };
        });
      }
      inputEl.addEventListener("input", function() {
        const q = inputEl.value.trim(); app.search.selected = null; activeIdx = -1; clearTimeout(debounceTimer);
        if (q.length < 1) { items = []; listEl.classList.add("hidden"); return; }
        debounceTimer = setTimeout(async function() {
          try { const resp = await fetch("/api/search?q=" + encodeURIComponent(q)); const data = await resp.json(); items = data.items || []; renderSuggest(); } catch (e) {}
        }, 200);
      });
      inputEl.addEventListener("keydown", function(e) {
        if (e.key === "ArrowDown" && items.length) { e.preventDefault(); activeIdx = (activeIdx + 1) % items.length; renderSuggest(); }
        else if (e.key === "ArrowUp" && items.length) { e.preventDefault(); activeIdx = (activeIdx - 1 + items.length) % items.length; renderSuggest(); }
        else if (e.key === "Enter") {
          e.preventDefault();
          if (activeIdx >= 0 && items[activeIdx]) {
            const picked = items[activeIdx]; inputEl.value = picked.name_cn || picked.name; listEl.classList.add("hidden");
            onSubmit({ text: inputEl.value, title: picked.name_cn || picked.name, id: picked.id });
          } else {
            const val = inputEl.value.trim(); if (!val) return;
            listEl.classList.add("hidden");
            onSubmit({ text: val, title: app.search.selected ? app.search.selected.name_cn : val, id: app.search.selected ? app.search.selected.id : null });
          }
        } else if (e.key === "Escape") listEl.classList.add("hidden");
      });
      inputEl.addEventListener("blur", function() { setTimeout(function() { listEl.classList.add("hidden"); }, 150); });
    }
`;
