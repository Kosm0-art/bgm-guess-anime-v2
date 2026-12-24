// Auto-split UI module: ui_daily.js
export const UI_DAILY = `    // --- Profile & Utilities ---
    function getPlayerId() {
      let id = localStorage.getItem("bgm_guess_pid");
      if (!id) {
        id = (crypto.randomUUID ? crypto.randomUUID() : Math.random().toString(36).slice(2) + Date.now()).slice(0, 24);
        localStorage.setItem("bgm_guess_pid", id);
      }
      return id;
    }
    const profile = {
      id: getPlayerId(),
      name: localStorage.getItem("bgm_guess_name") || "",
      avatar: localStorage.getItem("bgm_guess_avatar") || AVATARS[Math.floor(Math.random() * AVATARS.length)],
    };
    function saveProfile() {
      localStorage.setItem("bgm_guess_name", profile.name);
      localStorage.setItem("bgm_guess_avatar", profile.avatar);
    }
    function esc(str) {
      return String(str == null ? "" : str)
        .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
    }
    function formatClueHtml(clue) { return esc(clue).replace(/『███』/g, '<span class="redacted">███</span>'); }
    function showToast(text) {
      const wrap = document.getElementById("toastWrap");
      const el = document.createElement("div");
      el.className = "toast"; el.textContent = text; wrap.appendChild(el);
      setTimeout(function() { el.style.opacity = "0"; el.style.transition = "opacity 0.25s"; setTimeout(function() { el.remove(); }, 260); }, 2500);
    }
    async function copyText(text, msg) {
      try { await navigator.clipboard.writeText(text); showToast(msg || "已复制到剪贴板！"); }
      catch (e) {
        const ta = document.createElement("textarea"); ta.value = text; document.body.appendChild(ta);
        ta.select(); document.execCommand("copy"); ta.remove();
        showToast(msg || "已复制到剪贴板！");
      }
    }

    // --- Comprehensive Anime Filter Helpers (Shared by Solo & Multiplayer Room) ---
    const QUICK_THEMES = [
      { id: "kyoani",   label: "🌸 京阿尼",     patch: { pool: "popular", studio: "京都动画", tag: "", era: "", format: "", source: "", region: "", minRating: "", customTag: "", username: "" } },
      { id: "ufotable", label: "🔥 飞碟社",     patch: { pool: "popular", studio: "ufotable", tag: "", era: "", format: "", source: "", region: "", minRating: "", customTag: "", username: "" } },
      { id: "mappa",    label: "⚡ MAPPA",      patch: { pool: "popular", studio: "MAPPA", tag: "", era: "", format: "", source: "", region: "", minRating: "", customTag: "", username: "" } },
      { id: "ghibli",   label: "🌿 吉卜力",     patch: { pool: "popular", studio: "吉卜力", tag: "", era: "", format: "", source: "", region: "", minRating: "", customTag: "", username: "" } },
      { id: "band",     label: "🎸 少女乐队",   patch: { pool: "popular", tag: "乐队", studio: "", era: "", format: "", source: "", region: "", minRating: "", customTag: "", username: "" } },
      { id: "isekai",   label: "🌀 异世界",     patch: { pool: "popular", tag: "异世界", studio: "", era: "", format: "", source: "", region: "", minRating: "", customTag: "", username: "" } },
      { id: "mecha",    label: "🤖 机战萝卜",   patch: { pool: "popular", tag: "机战", studio: "", era: "", format: "", source: "", region: "", minRating: "", customTag: "", username: "" } },
      { id: "movie75",  label: "🎬 高分剧场版", patch: { pool: "movie", format: "剧场版", minRating: "7.5", studio: "", tag: "", era: "", source: "", region: "", customTag: "", username: "" } },
      { id: "donghua",  label: "🐉 热门国漫",   patch: { pool: "donghua", region: "中国", studio: "", tag: "", era: "", format: "", source: "", minRating: "", customTag: "", username: "" } },
      { id: "god8",     label: "🏆 8.0+ 神作",  patch: { pool: "top", minRating: "8.0", studio: "", tag: "", era: "", format: "", source: "", region: "", customTag: "", username: "" } },
    ];

    function countAdvancedFilters(f, includeBasic) {
      if (!f) return 0;
      return (includeBasic && f.pool && f.pool !== "popular" ? 1 : 0) +
        (includeBasic && f.tag ? 1 : 0) +
        (includeBasic && f.mode === "input" ? 1 : 0) +
        (f.era ? 1 : 0) + (f.format ? 1 : 0) + (f.source ? 1 : 0) + (f.region ? 1 : 0) +
        (f.studio ? 1 : 0) + (f.minRating ? 1 : 0) + (f.customTag ? 1 : 0) + (f.username ? 1 : 0);
    }

    function renderActiveFilterChipsHtml(f, prefix, canEdit) {
      if (!f) return "";
      const chips = [];
      const studios = BOOTSTRAP.studios || [];
      const findLabel = function(list, id) {
        const hit = (list || []).find(function(x) { return x.id === id; });
        return hit ? hit.label : id;
      };
      if (prefix === "solo" && f.pool && f.pool !== "popular") {
        const pObj = (BOOTSTRAP.pools || []).find(function(x) { return x.id === f.pool; });
        if (pObj) chips.push({ key: "pool", text: getPoolLabel(pObj) });
      }
      if (prefix === "solo" && f.mode === "input") chips.push({ key: "mode", text: "⌨️ " + t("optInput") });
      if (f.tag) chips.push({ key: "tag", text: "#" + getTagLabel(f.tag) });
      if (f.era) chips.push({ key: "era", text: "📅 " + findLabel(BOOTSTRAP.eras, f.era) });
      if (f.format) chips.push({ key: "format", text: "🎬 " + findLabel(BOOTSTRAP.formats, f.format) });
      if (f.source) chips.push({ key: "source", text: "📚 " + findLabel(BOOTSTRAP.sources, f.source) });
      if (f.region) chips.push({ key: "region", text: "🌍 " + findLabel(BOOTSTRAP.regions, f.region) });
      if (f.studio) chips.push({ key: "studio", text: "🏢 " + findLabel(studios, f.studio) });
      if (f.minRating) chips.push({ key: "minRating", text: "★ ≥" + f.minRating });
      if (f.customTag) chips.push({ key: "customTag", text: "🏷️ " + f.customTag });
      if (f.username) {
        const colLbl = findLabel(BOOTSTRAP.userColTypes, f.userColType || "2");
        chips.push({ key: "username", text: "👤 " + f.username + " (" + colLbl + ")" });
      }
      if (!chips.length) return "";
      return chips.map(function(c) {
        return '<span class="filter-chip">' + esc(c.text) +
          (canEdit ? '<button type="button" class="' + prefix + '-rm-chip" data-key="' + c.key + '" title="移除">×</button>' : '') +
        '</span>';
      }).join("");
    }

    function renderAdvancedFilterSectionHtml(f, prefix, isOpen, disabled, extraBasicHtml) {
      const dis = disabled ? "disabled" : "";
      const advCount = countAdvancedFilters(f, Boolean(extraBasicHtml));
      const hasAny = advCount > 0 || Boolean(f.tag) || (f.pool && f.pool !== "popular");
      const chipsHtml = renderActiveFilterChipsHtml(f, prefix, !disabled);
      const optHtml = function(list, cur) {
        return (list || []).map(function(it) {
          return '<option value="' + esc(it.id) + '" ' + (String(cur || "") === String(it.id) ? 'selected' : '') + '>' + esc(it.label) + '</option>';
        }).join("");
      };
      const barHtml =
        '<div class="adv-bar">' +
          '<div class="chip-row">' +
            '<button type="button" class="btn btn-sm ' + (isOpen || advCount > 0 ? 'btn-purple' : 'btn-soft') + '" id="' + prefix + 'AdvToggleBtn">' +
              esc(isOpen ? t("advFilterHide") : t("advFilterBtn")) + (advCount > 0 ? ' (' + advCount + ')' : '') +
            '</button>' +
            chipsHtml +
          '</div>' +
          (hasAny && !disabled ? '<button type="button" class="btn btn-xs" id="' + prefix + 'ResetFiltersBtn">' + esc(t("resetFiltersBtn")) + '</button>' : '') +
        '</div>';

      if (!isOpen) return barHtml;

      const quickHtml =
        '<div class="quick-theme-row">' +
          '<span style="font-size:11.5px;font-weight:900;color:var(--ink-muted);">' + esc(t("quickThemeLabel")) + '</span>' +
          QUICK_THEMES.map(function(qt) {
            return '<button type="button" class="theme-pill ' + prefix + '-quick-theme" data-tid="' + qt.id + '" ' + dis + '>' + esc(qt.label) + '</button>';
          }).join("") +
        '</div>';

      const eraList = (BOOTSTRAP.eras || []).slice();
      if (f.era && !eraList.some(function(x) { return x.id === f.era; })) {
        eraList.push({ id: f.era, label: "📆 " + f.era });
      }
      const drawerHtml =
        '<div class="adv-drawer">' +
          quickHtml +
          '<div class="settings-grid">' +
            (extraBasicHtml || '') +
            '<div class="field"><label>' + esc(t("lblEra")) + '</label><select class="select" id="' + prefix + 'EraSel" ' + dis + '>' + optHtml(eraList, f.era) + '</select></div>' +
            '<div class="field"><label>' + esc(t("lblFormat")) + '</label><select class="select" id="' + prefix + 'FormatSel" ' + dis + '>' + optHtml(BOOTSTRAP.formats, f.format) + '</select></div>' +
            '<div class="field"><label>' + esc(t("lblSource")) + '</label><select class="select" id="' + prefix + 'SourceSel" ' + dis + '>' + optHtml(BOOTSTRAP.sources, f.source) + '</select></div>' +
            '<div class="field"><label>' + esc(t("lblRegion")) + '</label><select class="select" id="' + prefix + 'RegionSel" ' + dis + '>' + optHtml(BOOTSTRAP.regions, f.region) + '</select></div>' +
            '<div class="field"><label>' + esc(t("lblStudio")) + '</label><select class="select" id="' + prefix + 'StudioSel" ' + dis + '>' + optHtml(BOOTSTRAP.studios, f.studio) + '</select></div>' +
            '<div class="field"><label>' + esc(t("lblRating")) + '</label><select class="select" id="' + prefix + 'RatingSel" ' + dis + '>' + optHtml(BOOTSTRAP.ratings, f.minRating) + '</select></div>' +
            '<div class="field"><label>' + esc(t("lblCustomTag")) + '</label><input class="input" id="' + prefix + 'CustomTagInp" value="' + esc(f.customTag || "") + '" placeholder="' + esc(t("customTagPh")) + '" maxlength="48" ' + dis + ' /></div>' +
            '<div class="field"><label>' + esc(t("lblUser")) + ' / ' + esc(t("lblUserCol")) + '</label><div style="display:flex;gap:5px;">' +
              '<input class="input" id="' + prefix + 'UserInp" value="' + esc(f.username || "") + '" placeholder="' + esc(t("userPh")) + '" ' + dis + ' />' +
              '<select class="select" id="' + prefix + 'UserColSel" style="width:88px;flex-shrink:0;" ' + dis + '>' + optHtml(BOOTSTRAP.userColTypes, f.userColType || "2") + '</select>' +
            '</div></div>' +
          '</div>' +
          (!disabled ? '<div class="chip-row mt-12" style="justify-content:flex-end;">' +
            '<button type="button" class="btn btn-sm btn-primary" id="' + prefix + 'AdvApplyBtn">' + esc(t("applyBtn")) + '</button>' +
          '</div>' : '') +
        '</div>';
      return barHtml + drawerHtml;
    }

    // --- Shared Stage Components ---
    function renderGameTypeAndDiffHtml(curType, curDiff, typeSelId, diffSelId, disabled) {
      const typeIds = ["synopsis", "bgm", "emoji", "cover", "mixed"];
      const diffIds = ["easy", "normal", "hard"];
      const TM = getTypeMeta();
      const DM = getDiffMeta();
      const dis = disabled ? "disabled" : "";
      return (
        '<div class="field"><label>' + esc(t("lblType")) + '</label><select class="select" id="' + typeSelId + '" ' + dis + '>' +
          typeIds.map(function(id) {
            return '<option value="' + id + '" ' + (curType === id ? 'selected' : '') + '>' + esc(TM[id].label) + '</option>';
          }).join("") +
        '</select></div>' +
        '<div class="field"><label>' + esc(t("lblDiff")) + '</label><select class="select" id="' + diffSelId + '" ' + dis + '>' +
          diffIds.map(function(id) {
            return '<option value="' + id + '" ' + (curDiff === id ? 'selected' : '') + '>' + esc(DM[id].shortLabel) + '</option>';
          }).join("") +
        '</select></div>'
      );
    }

    function renderEmojiStageHtml(emojiObj) {
      const icons = (emojiObj && Array.isArray(emojiObj.icons)) ? emojiObj.icons : ["📺", "✨", "❓"];
      const tilesHtml = icons.map(function(icon, idx) {
        return (idx > 0 ? '<span class="emoji-plus">+</span>' : '') + '<span class="emoji-tile" style="animation-delay:' + (idx * 55) + 'ms;">' + esc(icon) + '</span>';
      }).join("");
      return '<div class="emoji-stage"><div class="emoji-tiles">' + tilesHtml + '</div></div>';
    }

    function renderCoverStageHtml(coverObj, revealed) {
      const step = revealed ? 3 : Number((coverObj && coverObj.revealStep) || 0);
      const pct = step >= 3 ? "100%" : step === 2 ? "68%" : step === 1 ? "38%" : "15%";
      return (
        '<div class="cover-stage">' +
          '<div class="cover-canvas-frame"><canvas id="coverQuizCanvas" width="224" height="312"></canvas></div>' +
          '<div class="cover-clarity-bar"><span>' + esc(t("coverClarity")) + '</span><span class="tag-badge tag-teal">' + pct + '</span></div>' +
        '</div>'
      );
    }

    function renderBgmDeckHtml(audio) {
      const rel = (audio && audio.relationLabel) || "BGM";
      const count = BGM.sources.length || (((audio && audio.videoIds) ? audio.videoIds.length : 0) + ((audio && audio.previewUrls) ? audio.previewUrls.length : 0));
      return (
        '<div class="bgm-deck">' +
          '<div class="vinyl-wrap">' +
            '<div class="vinyl-disc ' + (BGM.status === "playing" ? "spinning" : "") + '" id="bgmVinyl">BGM</div>' +
            '<canvas class="bgm-wave-canvas" id="bgmWaveCanvas" width="106" height="28"></canvas>' +
          '</div>' +
          '<div>' +
            '<div class="bgm-head-row">' +
              '<div class="bgm-meta-title">' + esc(t("bgmTitlePrefix")) + esc(rel) + esc(t("bgmTitleSuffix")) + '</div>' +
              '<span class="bgm-engine-pill" id="bgmEngineBadge">' + esc(BGM.currentEngineBadge()) + '</span>' +
            '</div>' +
            '<div class="bgm-meta-sub" id="bgmStatusText">' + esc(BGM.statusMsg || t("bgmReadyMsg")) + '</div>' +
            '<div class="bgm-progress-row">' +
              '<div class="bgm-track ' + (BGM.unlimitedPlayback ? 'scrubbable' : '') + '" id="bgmTrackBar"><div class="bgm-fill" id="bgmProgressFill"></div></div>' +
              '<span id="bgmTimeText">0:00 / 0:' + String(BGM.clipSeconds).padStart(2, "0") + '</span>' +
            '</div>' +
            '<div class="bgm-controls">' +
              '<button type="button" class="btn btn-sm btn-primary" id="bgmPlayBtn">' + esc(t("bgmPlay")) + '</button>' +
              '<button type="button" class="btn btn-sm" id="bgmReplayBtn">' + esc(t("bgmReplay")) + '</button>' +
              '<button type="button" class="btn btn-sm btn-gold" id="bgmChorusBtn">' + esc(t("bgmChorus")) + '</button>' +
              '<button type="button" class="btn btn-sm btn-soft ' + (count <= 1 ? 'hidden' : '') + '" id="bgmSwitchBtn">' + esc(t("bgmSwitch")) + ' (' + count + ')</button>' +
              '<label class="bgm-vol">🔊 <input type="range" id="bgmVolRange" min="0" max="100" value="' + BGM.volume + '" /></label>' +
            '</div>' +
          '</div>' +
        '</div>'
      );
    }

    function bindBgmDeckControls() {
      const playBtn = document.getElementById("bgmPlayBtn");
      if (!playBtn) return;
      playBtn.onclick = function() { BGM.togglePlay(); };
      const replayBtn = document.getElementById("bgmReplayBtn");
      if (replayBtn) replayBtn.onclick = function() { BGM.replay(); };
      const chorusBtn = document.getElementById("bgmChorusBtn");
      if (chorusBtn) chorusBtn.onclick = function() { BGM.toggleChorus(); };
      const switchBtn = document.getElementById("bgmSwitchBtn");
      if (switchBtn) switchBtn.onclick = function() { BGM.switchSource(); };
      const volRange = document.getElementById("bgmVolRange");
      if (volRange) volRange.oninput = function() { BGM.setVolume(volRange.value); };
      const trackBar = document.getElementById("bgmTrackBar");
      if (trackBar) {
        trackBar.onclick = function(ev) {
          if (!BGM.unlimitedPlayback) return;
          const rect = trackBar.getBoundingClientRect();
          if (rect.width > 0) BGM.seekRatio((ev.clientX - rect.left) / rect.width);
        };
      }
      BGM.updateDom();
      if (BGM.status === "playing") BGM.startVisualizer();
      else BGM.stopVisualizer();
    }

    function renderHintsHtml(hints, hintLevel, qKind) {
      if (hintLevel <= 0) return "";
      const boxes = [];
      if (hintLevel >= 1) {
        const tagsHtml = (hints.tags || []).map(function(tg) { return '<span class="tag-badge tag-pink">#' + esc(tg) + '</span>'; }).join(" ");
        boxes.push(
          '<div class="hint-box"><strong>💡 提示 1</strong>' +
            '<div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:4px;align-items:center;">' +
              (hints.bonusEmoji ? '<span class="bonus-emoji-pill">' + esc(t("emojiBonusLabel")) + ' <span style="font-size:20px;">' + esc(hints.bonusEmoji) + '</span></span>' : '') +
              '<span class="tag-badge tag-blue">📅 ' + esc(hints.year || "未知") + '</span>' +
              '<span class="tag-badge">' + esc(hints.platform || "动画") + '</span>' +
              (hints.relationLabel ? '<span class="tag-badge tag-purple">🎵 ' + esc(hints.relationLabel) + '</span>' : '') +
              (hints.score ? '<span class="tag-badge tag-gold">★ ' + hints.score + '</span>' : '') +
              tagsHtml +
            '</div></div>'
        );
      }
      if (hintLevel >= 2) {
        boxes.push(
          '<div class="hint-box"><strong>💡 提示 2</strong>' +
            '<div class="blurred-cover-wrap">' +
              (hints.coverProxyUrl ? '<div class="blurred-frame"><img class="blurred-cover" src="' + esc(hints.coverProxyUrl) + '" alt="" /></div>' : '') +
              '<div>' +
                (hints.songHint ? '<div style="font-weight:800;color:var(--purple);">🎵 《' + formatClueHtml(hints.songHint) + '》</div>' : '') +
                (hints.studio ? '<div>' + esc(hints.studio) + '</div>' : '') +
                (hints.sourceHint ? '<div>' + esc(hints.sourceHint) + '</div>' : '') +
                (hints.eps ? '<div>' + hints.eps + ' 话</div>' : '') +
                (hints.extraClue ? '<div class="muted" style="margin-top:4px;">' + formatClueHtml(hints.extraClue) + '</div>' : '') +
              '</div></div></div>'
        );
      }
      if (hintLevel >= 3 && hints.maskedTitle) {
        boxes.push(
          '<div class="hint-box"><strong>💡 提示 3</strong>' +
            '<div style="font-size:17px;font-weight:900;letter-spacing:1px;margin-top:4px;">' + esc(hints.maskedTitle) + '</div></div>'
        );
      }
      return '<div class="hints-grid">' + boxes.join("") + '</div>';
    }

    function renderRevealCardHtml(reveal, isSuccess, extraActionsHtml, extraBodyHtml) {
      const tagsHtml = (reveal.tags || []).map(function(tg) { return '<span class="tag-badge">#' + esc(tg) + '</span>'; }).join(" ");
      const ar = reveal.audioReveal;
      const er = reveal.emojiReveal;
      const musicBar = ar
        ? '<div class="music-credit">' +
            '<span>🎵 ' + esc(ar.relationLabel) + '：《' + esc(ar.songTitle) + '》' + (ar.artist ? ' · ' + esc(ar.artist) : '') + '</span>' +
            '<a class="btn btn-xs btn-purple" href="' + esc(ar.ytMusicUrl) + '" target="_blank" rel="noopener">' + esc(t("listenYtm")) + '</a>' +
          '</div>'
        : '';
      const emojiBar = er
        ? '<div class="emoji-decode">' +
            '<span>' + esc(t("emojiDecodeLabel")) + '</span> ' +
            '<span style="font-size:17px;letter-spacing:2px;margin-right:6px;">' + esc((er.icons || []).join(" ")) + '</span>' +
            (er.explain ? '<span>' + esc(er.explain) + '</span>' : '') +
          '</div>'
        : '';
      const revPrimary = (currentLang === "ja" && reveal.originalTitle) ? reveal.originalTitle : reveal.displayTitle;
      const revSub = (currentLang === "ja" && reveal.originalTitle && reveal.displayTitle !== reveal.originalTitle)
        ? reveal.displayTitle
        : (reveal.originalTitle && reveal.originalTitle !== reveal.displayTitle ? reveal.originalTitle : "");
      return (
        '<div class="reveal-card ' + (isSuccess ? '' : 'missed') + '">' +
          (reveal.coverProxyUrl
            ? '<img class="reveal-cover" src="' + esc(reveal.coverProxyUrl) + '" alt="' + esc(revPrimary) + '" />'
            : '<div class="reveal-cover" style="display:flex;align-items:center;justify-content:center;font-weight:800;">N/A</div>') +
          '<div>' +
            '<div class="reveal-title">' + esc(revPrimary) + '</div>' +
            (revSub ? '<div class="reveal-orig">' + esc(revSub) + '</div>' : '') +
            '<div class="chip-row" style="margin:8px 0;">' +
              '<span class="tag-badge tag-blue">📅 ' + esc(reveal.year) + '</span>' +
              (reveal.score ? '<span class="tag-badge tag-gold">★ ' + reveal.score + (reveal.rank ? ' · #' + reveal.rank : '') + '</span>' : '') +
              (reveal.studio ? '<span class="tag-badge">' + esc(reveal.studio) + '</span>' : '') +
              tagsHtml +
            '</div>' +
            musicBar + emojiBar + (extraBodyHtml || '') +
            '<div class="reveal-summary">' + esc(reveal.fullSummary || reveal.shortClue) + '</div>' +
            '<div class="chip-row mt-12">' +
              '<a class="btn btn-sm btn-soft" href="' + esc(reveal.bgmUrl) + '" target="_blank" rel="noopener">' + esc(t("goBangumi")) + '</a>' +
              (extraActionsHtml || '') +
            '</div>' +
          '</div>' +
        '</div>'
      );
    }

    // --- Application State ---
    const app = {
      view: "home", // home | daily | solo | join | room
      daily: {
        loading: false, error: "", dateKey: (BOOTSTRAP.dailyMeta && BOOTSTRAP.dailyMeta.dateKey) || "",
        dayNumber: (BOOTSTRAP.dailyMeta && BOOTSTRAP.dailyMeta.dayNumber) || 1,
        rounds: [], idx: 0, hintLevel: 0, hints: {}, reveal: null, feedback: null,
        results: [], score: 0, finished: false,
      },
      solo: {
        gameType: BOOTSTRAP.initialGameType || (BOOTSTRAP.defaults && BOOTSTRAP.defaults.gameType) || "synopsis",
        difficulty: BOOTSTRAP.initialDifficulty || (BOOTSTRAP.defaults && BOOTSTRAP.defaults.difficulty) || "easy",
        pool: "popular", tag: "", customTag: "", era: "", format: "", source: "", region: "", studio: "", minRating: "",
        username: "", userColType: "2", advOpen: false,
        mode: (BOOTSTRAP.defaults && BOOTSTRAP.defaults.answerMode) || "choice",
        survival: false, lives: 3, survivalOver: false,
        score: 0, streak: 0, solved: 0, seenIds: [], seenAnswerTitles: [], seenChoiceTitles: [], history: [],
        loading: false, error: "", question: null, hintLevel: 0, hints: {},
        attempts: 0, feedback: null, reveal: null, challengeId: BOOTSTRAP.initialChallenge || "",
        prefetch: null, // { filterKey, data, promise }
      },
      room: {
        code: "", preview: null, ws: null, state: null, clockOffsetMs: 0,
        localFeedback: null, pickedChoiceId: null, timerInterval: null,
        pingInterval: null, reconnectTimer: null, manualLeave: false, advOpen: false,
      },
      search: { selected: null },
    };

    function getSavedDaily(dateKey) {
      if (!dateKey) return null;
      try { return JSON.parse(localStorage.getItem("bgm_v2_daily_" + dateKey) || "null"); } catch (e) { return null; }
    }

    const root = document.getElementById("appRoot");
    if (BOOTSTRAP.announcement) {
      const annSlot = document.getElementById("announceBannerSlot");
      if (annSlot) annSlot.innerHTML = '<div class="announce-banner"><span>📢</span><span>' + esc(BOOTSTRAP.announcement) + '</span></div>';
    }

    function updateTopbarTexts() {
      document.documentElement.lang = currentLang;
      const customTitle = BOOTSTRAP.siteTitle && BOOTSTRAP.siteTitle !== "一句话猜番 Pro";
      const displayTitle = customTitle ? BOOTSTRAP.siteTitle : t("siteDefaultTitle");
      document.getElementById("siteTitleText").textContent = displayTitle;
      document.title = displayTitle + t("docTitleSuffix");
      document.getElementById("navDailyBtn").textContent = t("navDaily");
      document.getElementById("navSoloBtn").textContent = t("navSolo");
      document.getElementById("navCreateRoomBtn").textContent = t("navCreate");
      document.getElementById("navStatsBtn").textContent = t("navStats");
      document.getElementById("soundToggleBtn").textContent = soundEnabled ? "🔊" : "🔇";
    }

    // --- Modals (Stats / QR Code / Solo Config) ---
    let onModalClose = null;
    function closeModal() {
      const cb = onModalClose;
      onModalClose = null;
      document.getElementById("modalSlot").innerHTML = "";
      if (cb) cb();
    }
    function openStatsModal() {
      onModalClose = null;
      const s = careerStats;
      const acc = s.total > 0 ? Math.round((s.correct / s.total) * 100) : 0;
      const TM = getTypeMeta();
      const modeBars = ["synopsis", "bgm", "emoji", "cover"].map(function(k) {
        const pair = (s.byMode && s.byMode[k]) || [0, 0];
        const pct = pair[0] > 0 ? Math.round((pair[1] / pair[0]) * 100) : 0;
        return '<div class="dist-row"><span>' + TM[k].label + ' (' + pair[1] + '/' + pair[0] + ')</span>' +
          '<div class="dist-track"><div class="dist-fill is-ans" style="width:' + pct + '%;"></div></div><span>' + pct + '%</span></div>';
      }).join("");
      document.getElementById("modalSlot").innerHTML =
        '<div class="modal-backdrop" id="modalBackdrop"><div class="modal-card">' +
          '<div class="modal-head"><h3 style="font-size:19px;font-weight:900;">' + esc(t("statsModalTitle")) + '</h3><button class="btn btn-xs" id="modalCloseBtn">✕</button></div>' +
          '<div class="stat-grid-2">' +
            '<div class="stat-tile"><div class="muted">累计答对 / 总题</div><div class="big">' + s.correct + ' / ' + s.total + '</div></div>' +
            '<div class="stat-tile"><div class="muted">综合命中率</div><div class="big">' + acc + '%</div></div>' +
            '<div class="stat-tile"><div class="muted">最高得分 / 生存最高</div><div class="big">' + s.bestScore + ' / ' + s.bestSurvival + '</div></div>' +
            '<div class="stat-tile"><div class="muted">最长连胜 / 每日打卡</div><div class="big">🔥' + s.bestStreak + ' / 📅' + s.dailyStreak + '</div></div>' +
          '</div>' +
          '<div class="dist-box"><strong style="font-size:13px;">各玩法命中率</strong>' + modeBars + '</div>' +
          '<div class="chip-row mt-16" style="justify-content:flex-end;">' +
            '<button class="btn btn-sm btn-primary" id="modalOkBtn">关闭</button>' +
          '</div>' +
        '</div></div>';
      document.getElementById("modalCloseBtn").onclick = closeModal;
      document.getElementById("modalOkBtn").onclick = closeModal;
      document.getElementById("modalBackdrop").onclick = function(e) { if (e.target.id === "modalBackdrop") closeModal(); };
    }

    function openQrModal(urlStr, code) {
      onModalClose = null;
      const svg = MiniQR.makeSvg(urlStr);
      document.getElementById("modalSlot").innerHTML =
        '<div class="modal-backdrop" id="modalBackdrop"><div class="modal-card" style="text-align:center;">' +
          '<div class="modal-head"><h3 style="font-size:18px;font-weight:900;">' + esc(t("qrModalTitle")) + '</h3><button class="btn btn-xs" id="modalCloseBtn">✕</button></div>' +
          svg +
          '<div class="mt-12"><span class="room-code-big">' + esc(code) + '</span></div>' +
          '<p class="muted mt-12" style="word-break:break-all;font-size:12px;">' + esc(urlStr) + '</p>' +
          '<div class="chip-row mt-16" style="justify-content:center;">' +
            '<button class="btn btn-sm btn-primary" id="qrCopyBtn">' + esc(t("copyInviteBtn")) + '</button>' +
            '<button class="btn btn-sm" id="modalOkBtn">关闭</button>' +
          '</div>' +
        '</div></div>';
      document.getElementById("qrCopyBtn").onclick = function() { copyText(urlStr, "房间链接已复制！"); };
      document.getElementById("modalCloseBtn").onclick = closeModal;
      document.getElementById("modalOkBtn").onclick = closeModal;
      document.getElementById("modalBackdrop").onclick = function(e) { if (e.target.id === "modalBackdrop") closeModal(); };
    }

    // --- Topbar Bindings ---
    updateTopbarTexts();
    document.getElementById("themeToggleBtn").onclick = function() { applyTheme(currentTheme === "dark" ? "light" : "dark"); };
    document.getElementById("soundToggleBtn").onclick = function() {
      soundEnabled = !soundEnabled;
      localStorage.setItem("bgm_v2_sound", soundEnabled ? "1" : "0");
      document.getElementById("soundToggleBtn").textContent = soundEnabled ? "🔊" : "🔇";
      if (soundEnabled) SFX.hint();
    };
    document.getElementById("navStatsBtn").onclick = openStatsModal;
    document.getElementById("brandHomeBtn").onclick = function() { goHome(); };
    document.getElementById("navDailyBtn").onclick = function() { startDailyView(); };
    document.getElementById("navSoloBtn").onclick = function() { startSoloView("", null); };
    document.getElementById("navCreateRoomBtn").onclick = function() { createAndEnterRoom(); };

    function setUrlPath(p) { try { window.history.pushState({}, "", p); } catch (e) {} }

    function disconnectRoom(manual) {
      app.room.manualLeave = manual !== false;
      clearInterval(app.room.timerInterval);
      clearInterval(app.room.pingInterval);
      clearTimeout(app.room.reconnectTimer);
      if (app.room.ws) { try { app.room.ws.close(1000, "leave"); } catch (e) {} app.room.ws = null; }
      if (manual !== false) {
        BGM.stop(); app.room.state = null; app.room.code = ""; app.room.localFeedback = null;
      }
    }

    function goHome() {
      BGM.stop(); disconnectRoom(true); app.view = "home"; setUrlPath("/"); render();
    }

    // --- Home View (Balanced Rich-Clean) ---
    function renderHome() {
      const dm = BOOTSTRAP.dailyMeta || { dateKey: "", dayNumber: 1 };
      const savedDaily = getSavedDaily(dm.dateKey);
      root.innerHTML =
        '<section class="card hero">' +
          '<div class="hero-pill">' + esc(t("heroPill")) + '</div>' +
          '<h1>' + t("heroH1") + '</h1>' +
          '<p>' + esc(t("heroDesc")) + '</p>' +
        '</section>' +
        '<section class="card daily-banner">' +
          '<div>' +
            '<h2>' + esc(t("dailyTitle")) + ' <span class="tag-badge tag-pink">#' + dm.dayNumber + ' · ' + esc(dm.dateKey) + '</span>' +
              (savedDaily ? '<span class="tag-badge tag-green">✅ ' + savedDaily.hits + '/5 · ' + savedDaily.score + '分</span>' : '') +
            '</h2>' +
            '<div class="daily-sub">' + esc(t("dailySub")) + '</div>' +
          '</div>' +
          '<button class="btn btn-primary btn-lg" id="homeDailyBtn">' + esc(savedDaily ? t("dailyDoneBtn") : t("dailyBtn")) + '</button>' +
        '</section>' +
        '<div class="mode-grid-4">' +
          '<section class="mode-card">' +
            '<div><div class="mode-card-head"><h2>' + esc(t("card1Title")) + '</h2><span class="tag-badge tag-blue">三档难度</span></div><p class="mode-desc mt-12">' + esc(t("card1Desc")) + '</p></div>' +
            '<button class="btn btn-blue btn-block" id="homeSynopsisBtn">' + esc(t("card1Btn")) + '</button>' +
          '</section>' +
          '<section class="mode-card">' +
            '<div><div class="mode-card-head"><h2>' + esc(t("card2Title")) + '</h2><span class="tag-badge tag-purple">原版 OP/ED</span></div><p class="mode-desc mt-12">' + esc(t("card2Desc")) + '</p></div>' +
            '<button class="btn btn-purple btn-block" id="homeBgmBtn">' + esc(t("card2Btn")) + '</button>' +
          '</section>' +
          '<section class="mode-card">' +
            '<div><div class="mode-card-head"><h2>' + esc(t("cardEmojiTitle")) + '</h2><span class="tag-badge tag-green">150+ 题库</span></div><p class="mode-desc mt-12">' + esc(t("cardEmojiDesc")) + '</p></div>' +
            '<button class="btn btn-green btn-block" id="homeEmojiBtn">' + esc(t("cardEmojiBtn")) + '</button>' +
          '</section>' +
          '<section class="mode-card">' +
            '<div><div class="mode-card-head"><h2>' + esc(t("cardCoverTitle")) + '</h2><span class="tag-badge tag-teal">像素渐清</span></div><p class="mode-desc mt-12">' + esc(t("cardCoverDesc")) + '</p></div>' +
            '<button class="btn btn-teal btn-block" id="homeCoverBtn">' + esc(t("cardCoverBtn")) + '</button>' +
          '</section>' +
        '</div>' +
        '<section class="card party-banner">' +
          '<div>' +
            '<h2 style="font-size:21px;font-weight:900;">' + esc(t("card3Title")) + '</h2>' +
            '<div class="daily-sub">' + esc(t("card3Desc")) + '</div>' +
          '</div>' +
          '<div class="party-controls">' +
            '<div class="join-row">' +
              '<input class="input" id="homeJoinCode" placeholder="' + esc(t("joinCodePh")) + '" maxlength="10" style="text-transform:uppercase;letter-spacing:1.5px;" />' +
              '<button class="btn btn-blue" id="homeJoinBtn">' + esc(t("joinBtn")) + '</button>' +
            '</div>' +
            '<button class="btn btn-gold btn-lg" id="homeCreateRoomBtn">' + esc(BOOTSTRAP.allowRoomCreate === false ? t("createBtnAdminOnly") : t("createBtn")) + '</button>' +
          '</div>' +
        '</section>';

      document.getElementById("homeDailyBtn").onclick = startDailyView;
      document.getElementById("homeSynopsisBtn").onclick = function() { startSoloView("", "synopsis"); };
      document.getElementById("homeBgmBtn").onclick = function() { startSoloView("", "bgm"); };
      document.getElementById("homeEmojiBtn").onclick = function() { startSoloView("", "emoji"); };
      document.getElementById("homeCoverBtn").onclick = function() { startSoloView("", "cover"); };
      document.getElementById("homeCreateRoomBtn").onclick = createAndEnterRoom;
      const codeInput = document.getElementById("homeJoinCode");
      function doJoin() {
        const code = codeInput.value.trim().toUpperCase();
        if (!code || code.length < 4) { showToast(t("invalidRoomCode")); return; }
        openRoomJoin(code);
      }
      document.getElementById("homeJoinBtn").onclick = doJoin;
      codeInput.addEventListener("keydown", function(e) { if (e.key === "Enter") doJoin(); });
    }

    // --- V2 Daily 5-Round Challenge View ---
    async function startDailyView() {
      BGM.stop(); disconnectRoom(true);
      app.view = "daily"; setUrlPath("/daily");
      const dm = BOOTSTRAP.dailyMeta || { dateKey: "", dayNumber: 1 };
      const saved = getSavedDaily(dm.dateKey);
      if (saved && saved.finished) {
        app.daily = Object.assign({}, app.daily, saved, { loading: false, error: "" });
        render(); return;
      }
      app.daily = {
        loading: true, error: "", dateKey: dm.dateKey, dayNumber: dm.dayNumber,
        rounds: [], idx: 0, hintLevel: 0, hints: {}, reveal: null, feedback: null,
        results: [], score: 0, finished: false,
      };
      render();
      try {
        const resp = await fetch("/api/daily");
        const data = await resp.json();
        if (!resp.ok) throw new Error(data.error || "加载每日挑战失败");
        app.daily.dateKey = data.dateKey;
        app.daily.dayNumber = data.dayNumber;
        app.daily.rounds = data.rounds || [];
        app.daily.loading = false;
        prepareDailyRound(0);
      } catch (err) {
        app.daily.loading = false; app.daily.error = err.message || "加载失败";
        render();
      }
    }

    function prepareDailyRound(index) {
      BGM.stop();
      app.daily.idx = index;
      app.daily.hintLevel = 0;
      app.daily.hints = {};
      app.daily.reveal = null;
      app.daily.feedback = null;
      const r = app.daily.rounds[index];
      if (r && r.kind === "bgm" && r.audio) {
        BGM.prepareTrack("daily:" + app.daily.dateKey + ":" + index, r.audio, false);
      }
      render();
    }

    async function unlockDailyHint(level) {
      const r = app.daily.rounds[app.daily.idx];
      if (!r || app.daily.reveal || app.daily.hintLevel >= level) return;
      try {
        const resp = await fetch("/api/single/hint", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ qToken: r.qToken, level: level }) });
        const data = await resp.json();
        if (!resp.ok) throw new Error(data.error || "获取提示失败");
        app.daily.hintLevel = data.hintLevel;
        app.daily.hints = Object.assign({}, app.daily.hints, data.hints || {});
        if (data.cover) r.cover = data.cover;
        SFX.hint(); render();
      } catch (err) { showToast(err.message); }
    }

    async function submitDailyChoice(title) {
      const r = app.daily.rounds[app.daily.idx];
      if (!r || app.daily.reveal) return;
      try {
        const resp = await fetch("/api/single/guess", {
          method: "POST", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ qToken: r.qToken, title: title, revealOnWrong: true }),
        });
        const data = await resp.json();
        if (!resp.ok) throw new Error(data.error || "提交失败");
        const pen = app.daily.hintLevel === 0 ? 0 : app.daily.hintLevel === 1 ? 20 : 45;
        const earned = data.correct ? Math.round(Math.max(30, 100 - pen) * (r.scoreMultiplier || 1)) : 0;
        app.daily.score += earned;
        app.daily.reveal = data.reveal;
        app.daily.results.push({
          kind: r.kind, difficulty: r.difficulty, correct: Boolean(data.correct),
          hintLevel: app.daily.hintLevel, earned: earned,
          title: data.reveal ? data.reveal.displayTitle : "",
          coverProxyUrl: data.reveal ? data.reveal.coverProxyUrl : "",
          bgmUrl: data.reveal ? data.reveal.bgmUrl : "",
        });
        recordAnswerStat(r.kind, Boolean(data.correct), 0);
        if (data.correct) {
          SFX.correct(); Confetti.burst(34);
          app.daily.feedback = { ok: true, text: "🎉 命中！+" + earned + " 分" };
        } else {
          SFX.wrong();
          app.daily.feedback = { ok: false, text: "😅 差一点！看看正确答案吧～" };
        }
        BGM.allowFullListen();
        render();
      } catch (err) { showToast(err.message); }
    }

    function advanceDaily() {
      if (app.daily.idx + 1 < app.daily.rounds.length) {
        prepareDailyRound(app.daily.idx + 1);
      } else {
        BGM.stop();
        app.daily.finished = true;
        const hits = app.daily.results.filter(function(x) { return x.correct; }).length;
        const summary = {
          dateKey: app.daily.dateKey, dayNumber: app.daily.dayNumber,
          score: app.daily.score, hits: hits, results: app.daily.results, finished: true,
        };
        localStorage.setItem("bgm_v2_daily_" + app.daily.dateKey, JSON.stringify(summary));
        if (careerStats.lastDailyDate !== app.daily.dateKey) {
          careerStats.dailyStreak += 1;
          careerStats.lastDailyDate = app.daily.dateKey;
          saveStats();
        }
        Confetti.burst(70);
        SFX.firstBlood();
        render();
      }
    }

    function buildDailyShareText() {
      const d = app.daily;
      const icons = { synopsis: "📖", bgm: "🎵", emoji: "🧩", cover: "🖼️" };
      const hits = d.results.filter(function(x) { return x.correct; }).length;
      const grid = d.results.map(function(r) {
        const mark = !r.correct ? "🟥" : r.hintLevel === 0 ? "🟩" : "🟨";
        return (icons[r.kind] || "🎬") + mark;
      }).join(" ");
      return [
        "📅 " + t("siteDefaultTitle") + " · 每日挑战 #" + d.dayNumber + " (" + d.dateKey + ")",
        grid,
        "⭐ 总分：" + d.score + " 分 · 🎯 命中：" + hits + "/" + d.results.length + " · 🔥 打卡 " + careerStats.dailyStreak + " 天",
        "👉 " + location.origin + "/daily",
      ].join(NL);
    }

    function renderDaily() {
      const d = app.daily;
      if (d.loading) {
        root.innerHTML = '<div class="card center-box"><span class="spinner"></span><p class="mt-12" style="font-weight:800;">正在加载今日全球同题 5 连战…</p></div>';
        return;
      }
      if (d.error) {
        root.innerHTML = '<div class="card center-box"><p style="font-weight:800;color:var(--red);">' + esc(d.error) + '</p><button class="btn btn-primary mt-12" id="dailyRetryBtn">' + esc(t("retryBtn")) + '</button></div>';
        document.getElementById("dailyRetryBtn").onclick = startDailyView;
        return;
      }

      const kindEmoji = { synopsis: "📖", bgm: "🎵", emoji: "🧩", cover: "🖼️" };
      if (d.finished) {
        const hits = d.results.filter(function(x) { return x.correct; }).length;
        const gridHtml = d.results.map(function(r, i) {
          const mark = !r.correct ? "🟥" : r.hintLevel === 0 ? "🟩" : "🟨";
          return '<div class="daily-dot ' + (r.correct ? 'ok' : 'miss') + '">#' + (i + 1) + ' ' + (kindEmoji[r.kind] || "🎬") + ' ' + mark + ' (+' + r.earned + ')</div>';
        }).join("");
        root.innerHTML =
          '<section class="card" style="text-align:center;">' +
            '<div class="hero-pill">📅 每日挑战 #' + d.dayNumber + ' · ' + esc(d.dateKey) + '</div>' +
            '<h2 style="font-size:28px;font-weight:900;">🏆 今日 5 连战完成！</h2>' +
            '<div style="font-size:40px;font-weight:900;color:var(--pink);margin:10px 0;">' + d.score + ' 分 <span style="font-size:20px;color:var(--ink);">(' + hits + '/' + d.results.length + ')</span></div>' +
            '<div class="daily-steps">' + gridHtml + '</div>' +
            '<div class="chip-row" style="justify-content:center;margin-top:16px;">' +
              '<button class="btn btn-gold btn-lg" id="copyDailyBtn">📋 一键复制无剧透战绩卡</button>' +
              '<button class="btn btn-primary" id="dailyGoSoloBtn">🎮 去玩单人无限模式</button>' +
              '<button class="btn btn-soft" id="dailyGoHomeBtn">🏠 返回首页</button>' +
            '</div>' +
            '<details class="history-drop" id="dailyHistoryDrop"' + (d.historyOpen ? ' open' : '') + '><summary><span>' + esc(t("historyTitle")) + ' (' + d.results.length + ')</span><span class="chev">▾</span></summary><div class="history-drop-body"><div class="history-list">' +
              d.results.map(function(r, idx) {
                return '<a class="history-card" href="' + esc(r.bgmUrl || "#") + '" target="_blank" rel="noopener" style="color:inherit;text-decoration:none;">' +
                  (r.coverProxyUrl ? '<img class="history-thumb" src="' + esc(r.coverProxyUrl) + '" alt="" />' : '') +
                  '<div style="min-width:0;"><div style="font-weight:800;font-size:14px;">#' + (idx + 1) + ' ' + (r.correct ? '✅ ' : '❌ ') + esc(r.title) + '</div>' +
                  '<div class="muted">' + (kindEmoji[r.kind] || '') + ' +' + r.earned + ' 分</div></div></a>';
              }).join("") +
            '</div></div></details>' +
          '</section>';
        document.getElementById("copyDailyBtn").onclick = function() { copyText(buildDailyShareText(), "今日战绩卡已复制，快发群里晒分！"); };
        const dailyHistEl = document.getElementById("dailyHistoryDrop");
        if (dailyHistEl) dailyHistEl.ontoggle = function() { d.historyOpen = dailyHistEl.open; };
        document.getElementById("dailyGoSoloBtn").onclick = function() { startSoloView("", "mixed"); };
        document.getElementById("dailyGoHomeBtn").onclick = goHome;
        return;
      }

      const r = d.rounds[d.idx];
      if (!r) return;
      const TM = getTypeMeta(), DM = getDiffMeta();
      const qDiff = DM[r.difficulty] || DM.normal;
      const qMeta = TM[r.kind] || TM.synopsis;

      const stepsHtml = d.rounds.map(function(item, i) {
        const res = d.results[i];
        const cls = res ? (res.correct ? "ok" : "miss") : i === d.idx ? "cur" : "";
        return '<div class="daily-dot ' + cls + '">' + (i + 1) + '. ' + (kindEmoji[item.kind] || "🎬") + (res ? (res.correct ? " ✅" : " ❌") : "") + '</div>';
      }).join("");

      const bodyHtml = r.kind === "bgm"
        ? renderBgmDeckHtml(r.audio)
        : r.kind === "emoji"
          ? renderEmojiStageHtml(r.emoji)
          : r.kind === "cover"
            ? renderCoverStageHtml(r.cover, Boolean(d.reveal))
            : '<div class="clue-quote">' + formatClueHtml(r.shortClue) + '</div>';

      const choicesHtml = !d.reveal
        ? '<div class="choices-grid">' + (r.choices || []).map(function(c, idx) {
            return '<button class="choice-btn daily-choice" data-title="' + esc(c.title) + '">' +
              '<span class="choice-main"><span>' + String.fromCharCode(65 + idx) + '. ' + esc(getChoicePrimary(c)) + '</span><span class="kbd">' + (idx + 1) + '</span></span>' +
              '<span class="choice-sub">' + esc(getChoiceSecondary(c)) + '</span></button>';
          }).join("") + '</div>'
        : '';

      root.innerHTML =
        '<div class="daily-steps">' + stepsHtml + '</div>' +
        '<div class="clue-stage">' +
          '<div class="clue-eyebrow">' +
            '<div class="chip-row">' +
              '<span class="tag-badge tag-pink">📅 每日 #' + d.dayNumber + ' · 第 ' + (d.idx + 1) + '/' + d.rounds.length + ' 题</span>' +
              '<span class="tag-badge ' + qMeta.badge + '">' + esc(qMeta.label) + '</span>' +
              '<span class="tag-badge ' + qDiff.badgeCls + '">' + esc(qDiff.shortLabel) + '</span>' +
            '</div>' +
            '<span class="stat-pill">' + esc(t("statScore")) + ' ' + d.score + '</span>' +
          '</div>' +
          bodyHtml +
          renderHintsHtml(d.hints, d.hintLevel, r.kind) +
          (!d.reveal
            ? '<div class="chip-row mt-16">' +
                '<button class="btn btn-sm btn-soft" id="dHint1" ' + (d.hintLevel >= 1 ? 'disabled' : '') + '>' + esc(t("hint1Btn")) + '</button>' +
                '<button class="btn btn-sm btn-soft" id="dHint2" ' + (d.hintLevel >= 2 ? 'disabled' : '') + '>' + esc(t("hint2Btn")) + '</button>' +
              '</div>'
            : '') +
          choicesHtml +
          (d.feedback ? '<div class="feedback-banner ' + (d.feedback.ok ? 'feedback-ok' : 'feedback-err') + '">' + esc(d.feedback.text) + '</div>' : '') +
          (d.reveal ? renderRevealCardHtml(d.reveal, Boolean(d.feedback && d.feedback.ok),
            '<button class="btn btn-sm btn-primary" id="dailyNextBtn">' + (d.idx + 1 < d.rounds.length ? esc(t("nextBtn")) : '🏆 查看每日总成绩') + '</button>') : '') +
        '</div>';

      bindBgmDeckControls();
      if (r.kind === "cover" && r.cover) renderCoverCanvas(r.cover, Boolean(d.reveal));
      if (document.getElementById("dHint1")) document.getElementById("dHint1").onclick = function() { unlockDailyHint(1); };
      if (document.getElementById("dHint2")) document.getElementById("dHint2").onclick = function() { unlockDailyHint(2); };
      if (document.getElementById("dailyNextBtn")) document.getElementById("dailyNextBtn").onclick = advanceDaily;
      document.querySelectorAll(".daily-choice").forEach(function(btn) {
        btn.onclick = function() { submitDailyChoice(btn.dataset.title); };
      });
    }
`;
