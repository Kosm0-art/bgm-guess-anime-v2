// Auto-split UI module: ui_bgm.js
export const UI_BGM = `    // --- V2 Bulletproof Triple-Engine Blind BGM Controller (Desktop OGG + iPad Apple M4A + WASM Ogg-Opus + Live Visualizer) ---
    const BGM_NON_ORIG_RE = /\\b(español|espanol|latino|castellano|fandub|cover|versión|english\\s+ver|english\\s+cover|spanish|karaoke|instrumental|off\\s*vocal|music\\s*box|lullaby|8-?bit|chiptune|piano|guitar|violin|orchestra|acoustic|lo-?fi|remix|nightcore|slowed|medley|tribute|dub|amalee|pellek|raon|vocaloid|miku)\\b|オルゴール|カラオケ|伴奏|ピアノ|カバー|アレンジ|メドレー|弾いてみた|歌ってみた|翻唱|中文版/i;
    function bgmNorm(str) {
      return String(str || "").toLowerCase().replace(/[\\s\\-_—–·・.,，。!！?？:：;；'"“”‘’《》〈〉「」『』()（）【】\\[\\]~～+＋/\\\\☆★♪♥♡]/g, "");
    }

    const BGM = {
      ytReady: false, ytLoading: false, player: null,
      audioEl: document.getElementById("directAudioEl"),
      wasmCtx: null, wasmGain: null, wasmAnalyser: null, wasmNode: null, wasmBuffers: {},
      wasmLibPromise: null, wasmStartedAtCtx: 0, wasmOffsetSec: 0, wasmLoadId: 0, wasmUnlocked: false,
      m4aPending: null, m4aCache: {},
      autoplayBlocked: false, pendingPlay: false, trackKey: "", sources: [], candIdx: 0,
      startSec: 12, chorusMode: false, clipSeconds: 30, unlimitedPlayback: false,
      status: "idle", statusMsg: "", elapsedSec: 0, totalDurationSec: 90,
      volume: Number(localStorage.getItem("bgm_music_vol") || 75),
      pollTimer: null, watchdogTimer: null, vizRaf: null, vizFreqBuf: null,

      canPlayOggNative: function() {
        try {
          if (!BGM.audioEl || typeof BGM.audioEl.canPlayType !== "function") return false;
          const v = BGM.audioEl.canPlayType('audio/ogg; codecs="opus"') || BGM.audioEl.canPlayType("audio/ogg");
          return v === "probably" || v === "maybe";
        } catch (e) { return false; }
      },

      ensureWebAudio: function() {
        try {
          const AC = window.AudioContext || window.webkitAudioContext;
          if (!AC) return null;
          if (!BGM.wasmCtx) {
            BGM.wasmCtx = new AC();
            BGM.wasmGain = BGM.wasmCtx.createGain();
            BGM.wasmGain.gain.value = Math.max(0, Math.min(1, BGM.volume / 100));
            BGM.wasmAnalyser = BGM.wasmCtx.createAnalyser();
            BGM.wasmAnalyser.fftSize = 64;
            BGM.vizFreqBuf = new Uint8Array(BGM.wasmAnalyser.frequencyBinCount);
            BGM.wasmGain.connect(BGM.wasmAnalyser);
            BGM.wasmAnalyser.connect(BGM.wasmCtx.destination);
          }
          if (BGM.wasmCtx.state === "suspended") BGM.wasmCtx.resume().catch(function() {});
          // Play 1-sample silent buffer once on user tap for strict iPadOS/iOS Safari unlock
          if (!BGM.wasmUnlocked) {
            try {
              const sb = BGM.wasmCtx.createBuffer(1, 1, 22050);
              const sn = BGM.wasmCtx.createBufferSource();
              sn.buffer = sb; sn.connect(BGM.wasmCtx.destination); sn.start(0);
              BGM.wasmUnlocked = true;
            } catch (e) {}
          }
          return BGM.wasmCtx;
        } catch (e) { return null; }
      },

      ensureOggWasmLib: function() {
        if (window["ogg-opus-decoder"] && window["ogg-opus-decoder"].OggOpusDecoder) {
          return Promise.resolve(window["ogg-opus-decoder"].OggOpusDecoder);
        }
        if (BGM.wasmLibPromise) return BGM.wasmLibPromise;
        BGM.wasmLibPromise = new Promise(function(resolve, reject) {
          const sc = document.createElement("script");
          sc.src = "https://cdn.jsdelivr.net/npm/ogg-opus-decoder/dist/ogg-opus-decoder.min.js";
          sc.async = true;
          sc.onload = function() {
            const Cls = window["ogg-opus-decoder"] && window["ogg-opus-decoder"].OggOpusDecoder;
            if (Cls) resolve(Cls); else reject(new Error("OggOpusDecoder missing"));
          };
          sc.onerror = function() { BGM.wasmLibPromise = null; reject(new Error("WASM load failed")); };
          document.head.appendChild(sc);
        });
        return BGM.wasmLibPromise;
      },

      fetchClientAppleM4a: async function(hints) {
        if (!Array.isArray(hints) || hints.length === 0) return [];
        const cacheKey = hints.map(function(x) { return (x.s || "") + "|" + (x.a || ""); }).join(";");
        if (BGM.m4aCache[cacheKey]) return BGM.m4aCache[cacheKey];
        const found = [];
        for (let i = 0; i < Math.min(hints.length, 2); i++) {
          const h = hints[i]; if (!h || !h.s) continue;
          const primaryArtist = String(h.a || "").split("/")[0].trim();
          const term = primaryArtist ? (h.s + " " + primaryArtist) : h.s;
          try {
            const ctrl = new AbortController();
            const tmr = setTimeout(function() { ctrl.abort(); }, 3400);
            const resp = await fetch("https://itunes.apple.com/search?term=" + encodeURIComponent(term) + "&country=jp&media=music&entity=song&limit=8", { signal: ctrl.signal });
            clearTimeout(tmr);
            if (!resp.ok) continue;
            const data = await resp.json();
            const rows = Array.isArray(data && data.results) ? data.results : [];
            const sNorm = bgmNorm(h.s), aNorm = bgmNorm(primaryArtist);
            let bestUrl = "", bestScore = -1;
            for (let j = 0; j < rows.length; j++) {
              const r = rows[j];
              if (!r || typeof r.previewUrl !== "string" || !r.previewUrl.startsWith("https://")) continue;
              const meta = (r.trackName || "") + " " + (r.collectionName || "") + " " + (r.artistName || "");
              if (BGM_NON_ORIG_RE.test(meta)) continue;
              const tN = bgmNorm(r.trackName || ""), aN = bgmNorm(r.artistName || "");
              if (!tN || !sNorm) continue;
              const aMatch = Boolean(aNorm && aN && (aN.indexOf(aNorm) >= 0 || aNorm.indexOf(aN) >= 0));
              const tMatch = tN === sNorm || (sNorm.length >= 2 && (tN.indexOf(sNorm) >= 0 || sNorm.indexOf(tN) >= 0));
              if (!tMatch && !aMatch) continue;
              const sc = (tMatch ? 50 : 10) + (tN === sNorm ? 35 : 0) + (aMatch ? 45 : 0);
              if (sc > bestScore) { bestScore = sc; bestUrl = r.previewUrl; }
            }
            if (bestUrl && found.indexOf(bestUrl) < 0) found.push(bestUrl);
          } catch (e) {}
          if (found.length >= 1) break;
        }
        BGM.m4aCache[cacheKey] = found;
        return found;
      },

      initDirectAudio: function() {
        const el = BGM.audioEl; if (!el || el._bound) return;
        el._bound = true;
        el.addEventListener("playing", function() {
          if (BGM.currentEngine() !== "direct") return;
          clearTimeout(BGM.watchdogTimer);
          BGM.autoplayBlocked = false;
          BGM.status = "playing";
          BGM.totalDurationSec = (el.duration && isFinite(el.duration)) ? el.duration : 90;
          BGM.statusMsg = t("bgmPlayingMsg") + (BGM.chorusMode ? t("bgmChorusTag") : "");
          BGM.startPolling(); BGM.startVisualizer(); BGM.updateDom();
        });
        el.addEventListener("waiting", function() {
          if (BGM.currentEngine() !== "direct") return;
          BGM.status = "loading"; BGM.statusMsg = t("bgmBufferingMsg"); BGM.updateDom();
        });
        el.addEventListener("pause", function() {
          if (BGM.currentEngine() !== "direct") return;
          if (BGM.status !== "ended" && BGM.status !== "idle") { BGM.status = "paused"; BGM.statusMsg = t("bgmPausedMsg"); }
          BGM.stopPolling(); BGM.stopVisualizer(); BGM.updateDom();
        });
        el.addEventListener("ended", function() {
          if (BGM.currentEngine() !== "direct") return;
          BGM.status = "ended"; BGM.statusMsg = t("bgmEndedMsg"); BGM.stopPolling(); BGM.stopVisualizer(); BGM.updateDom();
        });
        el.addEventListener("error", function() {
          if (BGM.currentEngine() !== "direct") return;
          clearTimeout(BGM.watchdogTimer); BGM.tryNextCandidate();
        });
      },

      currentSource: function() { return BGM.sources[BGM.candIdx] || null; },
      currentEngine: function() { const s = BGM.currentSource(); return s ? s.engine : "none"; },
      currentEngineBadge: function() {
        const s = BGM.currentSource();
        if (!s) return "";
        if (s.engine === "ogg-wasm") return "⚡ AnimeThemes WASM";
        if (s.engine === "yt") return "▶ YouTube";
        if (/\\.ogg(\\?|$)/i.test(s.url || "")) return "🎧 AnimeThemes 原声";
        return "🍎 Apple 原唱 AAC";
      },

      ensureApi: function() {
        BGM.initDirectAudio();
        if (BGM.ytReady || BGM.ytLoading) return;
        BGM.ytLoading = true;
        window.onYouTubeIframeAPIReady = function() { BGM.ytReady = true; BGM.mountPlayer(); };
        if (window.YT && window.YT.Player) { BGM.ytReady = true; BGM.mountPlayer(); return; }
        const tag = document.createElement("script"); tag.src = "https://www.youtube.com/iframe_api"; tag.async = true; document.head.appendChild(tag);
      },

      mountPlayer: function() {
        if (BGM.player || !window.YT || !window.YT.Player) return;
        BGM.player = new YT.Player("ytPlayerMount", {
          height: "180", width: "240",
          playerVars: { autoplay: 0, controls: 0, disablekb: 1, fs: 0, modestbranding: 1, playsinline: 1, rel: 0, origin: location.origin },
          events: {
            onReady: function() {
              try { BGM.player.setVolume(BGM.volume); } catch (e) {}
              if (BGM.pendingPlay && BGM.currentEngine() === "yt") { BGM.pendingPlay = false; BGM.loadCurrentCandidate(true); }
            },
            onStateChange: function(ev) {
              if (BGM.currentEngine() !== "yt") return;
              const st = ev.data;
              if (st === 1) { clearTimeout(BGM.watchdogTimer); BGM.autoplayBlocked = false; BGM.status = "playing"; BGM.statusMsg = t("bgmPlayingMsg") + (BGM.chorusMode ? t("bgmChorusTag") : ""); BGM.startPolling(); BGM.startVisualizer(); BGM.updateDom(); }
              else if (st === 2) { if (BGM.status !== "ended") { BGM.status = "paused"; BGM.statusMsg = t("bgmPausedMsg"); } BGM.stopPolling(); BGM.stopVisualizer(); BGM.updateDom(); }
              else if (st === 0) { BGM.status = "ended"; BGM.statusMsg = t("bgmEndedMsg"); BGM.stopPolling(); BGM.stopVisualizer(); BGM.updateDom(); }
              else if (st === 3) { BGM.status = "loading"; BGM.statusMsg = t("bgmBufferingMsg"); BGM.updateDom(); }
            },
            onError: function() { if (BGM.currentEngine() !== "yt") return; clearTimeout(BGM.watchdogTimer); BGM.tryNextCandidate(); },
          },
        });
      },

      prepareTrack: function(key, audio, autoTryPlay) {
        BGM.ensureApi();
        if (BGM.trackKey === key) { BGM.updateDom(); return; }
        BGM.stop();
        BGM.trackKey = key;
        const list = [];
        const vids = (audio && Array.isArray(audio.videoIds)) ? audio.videoIds : [];
        const previews = (audio && Array.isArray(audio.previewUrls)) ? audio.previewUrls : [];
        const canOgg = BGM.canPlayOggNative();
        vids.forEach(function(id) { if (id) list.push({ engine: "yt", videoId: id }); });
        if (canOgg) {
          previews.forEach(function(u) { if (u) list.push({ engine: "direct", url: u }); });
        } else {
          previews.forEach(function(u) { if (u && !/\\.ogg(\\?|$)/i.test(u)) list.push({ engine: "direct", url: u }); });
          previews.forEach(function(u) { if (u && /\\.ogg(\\?|$)/i.test(u)) list.push({ engine: "ogg-wasm", url: u }); });
        }
        BGM.sources = list;
        BGM.candIdx = 0;
        BGM.startSec = (audio && Number(audio.startSec)) || 0;
        BGM.clipSeconds = (audio && Number(audio.clipSeconds)) || 30;
        BGM.chorusMode = false;
        BGM.unlimitedPlayback = false;
        BGM.autoplayBlocked = false;
        BGM.elapsedSec = 0;
        BGM.totalDurationSec = 90;
        BGM.status = "idle";
        BGM.statusMsg = t("bgmReadyMsg");
        BGM.updateDom();

        if (!canOgg && audio && Array.isArray(audio.m4aHints) && audio.m4aHints.length > 0) {
          const myKey = key;
          BGM.m4aPending = BGM.fetchClientAppleM4a(audio.m4aHints).then(function(urls) {
            if (BGM.trackKey !== myKey || !urls || urls.length === 0) return;
            const added = urls.map(function(u) { return { engine: "direct", url: u }; });
            if (BGM.status === "idle") {
              BGM.sources = added.concat(BGM.sources);
              BGM.candIdx = 0;
            } else {
              BGM.sources = BGM.sources.concat(added);
            }
            BGM.updateDom();
          }).catch(function() {});
        } else {
          BGM.m4aPending = null;
        }

        if (autoTryPlay && BGM.sources.length > 0) {
          BGM.play();
        }
      },

      getEffectiveStart: function() {
        const src = BGM.currentSource();
        if (src && src.engine === "ogg-wasm") return BGM.chorusMode ? 48 : 12;
        if (src && src.engine === "direct") {
          const isFullOgg = /\\.ogg(\\?|$)/i.test(src.url || "");
          if (isFullOgg) return BGM.chorusMode ? 48 : 12;
          return BGM.chorusMode ? 10 : 0;
        }
        return BGM.chorusMode ? BGM.startSec + 35 : BGM.startSec;
      },

      stopWasmNode: function() {
        if (BGM.wasmNode) {
          try { BGM.wasmNode.onended = null; BGM.wasmNode.stop(); BGM.wasmNode.disconnect(); } catch (e) {}
          BGM.wasmNode = null;
        }
      },

      stopOtherEngines: function() {
        BGM.wasmLoadId += 1;
        BGM.stopWasmNode();
        BGM.stopVisualizer();
        if (BGM.player && typeof BGM.player.stopVideo === "function") { try { BGM.player.stopVideo(); } catch (e) {} }
        if (BGM.audioEl) { try { BGM.audioEl.pause(); BGM.audioEl.removeAttribute("src"); BGM.audioEl.load(); } catch (e) {} }
      },

      startWasmBuffer: function(buf, offsetSec) {
        const ctx = BGM.ensureWebAudio();
        if (!ctx || !buf) { BGM.tryNextCandidate(); return; }
        BGM.stopWasmNode();
        BGM.totalDurationSec = buf.duration || 90;
        const safeStart = Math.max(0, Math.min(offsetSec, Math.max(0, buf.duration - 2)));
        const myLoadId = BGM.wasmLoadId;
        function beginPlay() {
          if (myLoadId !== BGM.wasmLoadId) return;
          if (BGM.wasmNode) BGM.stopWasmNode();
          const node = ctx.createBufferSource();
          node.buffer = buf;
          node.connect(BGM.wasmGain);
          BGM.wasmNode = node;
          BGM.wasmOffsetSec = safeStart;
          BGM.wasmStartedAtCtx = ctx.currentTime;
          node.onended = function() {
            if (BGM.wasmNode !== node) return;
            BGM.wasmNode = null;
            if (BGM.status === "playing") {
              BGM.status = "ended"; BGM.statusMsg = t("bgmEndedMsg"); BGM.stopPolling(); BGM.stopVisualizer(); BGM.updateDom();
            }
          };
          try {
            node.start(0, safeStart);
            clearTimeout(BGM.watchdogTimer);
            BGM.autoplayBlocked = false;
            BGM.status = "playing";
            BGM.statusMsg = t("bgmPlayingMsg") + (BGM.chorusMode ? t("bgmChorusTag") : "");
            BGM.startPolling(); BGM.startVisualizer(); BGM.updateDom();
          } catch (e) {
            BGM.autoplayBlocked = true;
            BGM.status = "paused"; BGM.statusMsg = t("bgmReadyMsg"); BGM.updateDom();
          }
        }
        function markBlocked() {
          if (myLoadId !== BGM.wasmLoadId) return;
          clearTimeout(BGM.watchdogTimer);
          BGM.autoplayBlocked = true;
          BGM.status = "paused"; BGM.statusMsg = t("bgmReadyMsg"); BGM.updateDom();
        }
        if (ctx.state === "suspended") {
          let settled = false;
          const tmr = setTimeout(function() {
            if (settled) return; settled = true;
            if (ctx.state === "running") beginPlay(); else markBlocked();
          }, 450);
          ctx.resume().then(function() {
            if (settled) return; settled = true; clearTimeout(tmr);
            if (ctx.state === "running") beginPlay(); else markBlocked();
          }).catch(function() {
            if (settled) return; settled = true; clearTimeout(tmr); markBlocked();
          });
        } else {
          beginPlay();
        }
      },

      loadOggWasm: async function(url, autoplay) {
        const myLoadId = ++BGM.wasmLoadId;
        const ctx = BGM.ensureWebAudio();
        if (!ctx) { BGM.tryNextCandidate(); return; }
        BGM.status = "loading";
        BGM.statusMsg = t("bgmBufferingMsg") + " (" + (BGM.candIdx + 1) + "/" + BGM.sources.length + ")";
        BGM.updateDom();
        try {
          let audioBuf = BGM.wasmBuffers[url];
          if (!audioBuf) {
            const DecoderCls = await BGM.ensureOggWasmLib();
            if (myLoadId !== BGM.wasmLoadId) return;
            const resp = await fetch("/api/audio?url=" + encodeURIComponent(url));
            if (!resp.ok) throw new Error("Audio proxy " + resp.status);
            const ab = await resp.arrayBuffer();
            if (myLoadId !== BGM.wasmLoadId) return;
            const dec = new DecoderCls();
            await dec.ready;
            const decoded = await dec.decodeFile(new Uint8Array(ab));
            try { dec.free(); } catch (e) {}
            if (myLoadId !== BGM.wasmLoadId) return;
            if (!decoded || !decoded.samplesDecoded || !decoded.channelData || !decoded.channelData.length) {
              throw new Error("Empty OGG decode");
            }
            audioBuf = ctx.createBuffer(decoded.channelData.length, decoded.samplesDecoded, decoded.sampleRate || 48000);
            for (let ch = 0; ch < decoded.channelData.length; ch++) {
              audioBuf.copyToChannel(decoded.channelData[ch], ch);
            }
            BGM.wasmBuffers[url] = audioBuf;
          }
          if (myLoadId !== BGM.wasmLoadId) return;
          if (autoplay) BGM.startWasmBuffer(audioBuf, BGM.getEffectiveStart());
          else { BGM.status = "paused"; BGM.statusMsg = t("bgmReadyMsg"); BGM.updateDom(); }
        } catch (e) {
          if (myLoadId !== BGM.wasmLoadId) return;
          BGM.tryNextCandidate();
        }
      },

      loadCurrentCandidate: function(autoplay) {
        const src = BGM.currentSource();
        if (!src) { BGM.status = "error"; BGM.statusMsg = t("bgmFailMsg"); BGM.updateDom(); return; }
        clearTimeout(BGM.watchdogTimer);
        BGM.stopPolling();
        BGM.elapsedSec = 0;

        if (src.engine === "ogg-wasm") {
          if (BGM.audioEl) { try { BGM.audioEl.pause(); } catch (e) {} }
          if (BGM.player && typeof BGM.player.stopVideo === "function") { try { BGM.player.stopVideo(); } catch (e) {} }
          BGM.loadOggWasm(src.url, autoplay);
          BGM.watchdogTimer = setTimeout(function() { if (BGM.status === "loading") BGM.tryNextCandidate(); }, 15000);
          return;
        }

        if (src.engine === "direct") {
          BGM.wasmLoadId += 1; BGM.stopWasmNode();
          if (BGM.player && typeof BGM.player.stopVideo === "function") { try { BGM.player.stopVideo(); } catch (e) {} }
          BGM.initDirectAudio();
          const el = BGM.audioEl;
          BGM.status = "loading";
          BGM.statusMsg = t("bgmBufferingMsg") + " (" + (BGM.candIdx + 1) + "/" + BGM.sources.length + ")";
          BGM.updateDom();
          try { el.volume = Math.max(0, Math.min(1, BGM.volume / 100)); } catch (e) {}
          el.src = src.url;
          const startAt = BGM.getEffectiveStart();
          let seekDone = false;
          function applyStartSeek() {
            if (el.duration && isFinite(el.duration)) BGM.totalDurationSec = el.duration;
            if (seekDone || startAt <= 0) return;
            if (el.duration && isFinite(el.duration) && startAt < el.duration - 3) {
              seekDone = true;
              try { el.currentTime = startAt; } catch (e) {}
            }
          }
          el.onloadedmetadata = applyStartSeek;
          el.oncanplay = applyStartSeek;
          if (autoplay) {
            const p = el.play();
            if (p && typeof p.catch === "function") {
              p.catch(function(err) {
                const nm = err && err.name ? String(err.name) : "";
                if (nm === "NotAllowedError") {
                  BGM.autoplayBlocked = true;
                  BGM.status = "paused"; BGM.statusMsg = t("bgmReadyMsg"); BGM.updateDom();
                } else {
                  BGM.tryNextCandidate();
                }
              });
            }
          }
          BGM.watchdogTimer = setTimeout(function() { if (BGM.status === "loading") BGM.tryNextCandidate(); }, 6500);
          return;
        }

        BGM.wasmLoadId += 1; BGM.stopWasmNode();
        if (BGM.audioEl) { try { BGM.audioEl.pause(); } catch (e) {} }
        if (!BGM.player || typeof BGM.player.loadVideoById !== "function") {
          BGM.pendingPlay = autoplay;
          BGM.status = "loading"; BGM.statusMsg = t("bgmBufferingMsg"); BGM.updateDom();
          BGM.ensureApi();
          BGM.watchdogTimer = setTimeout(function() { if (BGM.status === "loading") BGM.tryNextCandidate(); }, 4500);
          return;
        }
        BGM.status = "loading";
        BGM.statusMsg = t("bgmBufferingMsg") + " (" + (BGM.candIdx + 1) + "/" + BGM.sources.length + ")";
        BGM.updateDom();
        try {
          BGM.player.setVolume(BGM.volume);
          BGM.player.loadVideoById({ videoId: src.videoId, startSeconds: BGM.getEffectiveStart() });
          if (autoplay) BGM.player.playVideo();
        } catch (e) {}
        BGM.watchdogTimer = setTimeout(function() { if (BGM.status === "loading") BGM.tryNextCandidate(); }, 5500);
      },

      tryNextCandidate: function() {
        if (BGM.candIdx + 1 < BGM.sources.length) {
          BGM.candIdx += 1;
          BGM.loadCurrentCandidate(true);
        } else {
          BGM.status = "error"; BGM.statusMsg = t("bgmFailMsg"); BGM.stopPolling(); BGM.stopVisualizer(); BGM.updateDom();
        }
      },

      play: function() {
        if (!BGM.sources.length) return;
        if (!BGM.canPlayOggNative()) BGM.ensureWebAudio();
        BGM.autoplayBlocked = false;
        if (BGM.status === "paused") {
          const eng = BGM.currentEngine();
          if (eng === "ogg-wasm") {
            const src = BGM.currentSource();
            const buf = src && BGM.wasmBuffers[src.url];
            if (buf) { BGM.startWasmBuffer(buf, BGM.getEffectiveStart() + BGM.elapsedSec); return; }
          } else if (eng === "direct" && BGM.audioEl && BGM.audioEl.src) {
            const p = BGM.audioEl.play();
            if (p && typeof p.catch === "function") p.catch(function() { BGM.loadCurrentCandidate(true); });
            return;
          } else if (eng === "yt" && BGM.player && typeof BGM.player.playVideo === "function") {
            try { BGM.player.playVideo(); return; } catch (e) {}
          }
        }
        BGM.loadCurrentCandidate(true);
      },

      pause: function() {
        const eng = BGM.currentEngine();
        if (eng === "ogg-wasm") {
          if (BGM.wasmCtx && BGM.wasmNode) {
            BGM.elapsedSec = Math.max(0, (BGM.wasmCtx.currentTime - BGM.wasmStartedAtCtx) + (BGM.wasmOffsetSec - BGM.getEffectiveStart()));
          }
          BGM.stopWasmNode();
          BGM.status = "paused"; BGM.statusMsg = t("bgmPausedMsg"); BGM.stopPolling(); BGM.stopVisualizer(); BGM.updateDom();
        } else if (eng === "direct" && BGM.audioEl) {
          BGM.audioEl.pause();
        } else if (eng === "yt" && BGM.player && typeof BGM.player.pauseVideo === "function") {
          try { BGM.player.pauseVideo(); } catch (e) {}
        }
      },

      togglePlay: function() {
        if (BGM.status === "playing") BGM.pause();
        else BGM.play();
      },

      replay: function() {
        if (!BGM.sources.length) return;
        if (!BGM.canPlayOggNative()) BGM.ensureWebAudio();
        BGM.elapsedSec = 0;
        const eng = BGM.currentEngine();
        if (eng === "ogg-wasm") {
          const src = BGM.currentSource();
          const buf = src && BGM.wasmBuffers[src.url];
          if (buf) { BGM.startWasmBuffer(buf, BGM.getEffectiveStart()); return; }
          BGM.loadCurrentCandidate(true);
        } else if (eng === "direct" && BGM.audioEl && BGM.audioEl.src) {
          try { BGM.audioEl.currentTime = BGM.getEffectiveStart(); BGM.audioEl.play().catch(function() {}); } catch (e) { BGM.loadCurrentCandidate(true); }
        } else if (eng === "yt" && BGM.player && typeof BGM.player.seekTo === "function") {
          try { BGM.player.seekTo(BGM.getEffectiveStart(), true); BGM.player.playVideo(); } catch (e) { BGM.loadCurrentCandidate(true); }
        } else {
          BGM.loadCurrentCandidate(true);
        }
      },

      seekRatio: function(ratio) {
        if (!BGM.unlimitedPlayback) return;
        const clamped = Math.max(0, Math.min(0.98, ratio));
        const targetSec = clamped * (BGM.totalDurationSec || 90);
        const eng = BGM.currentEngine();
        if (eng === "ogg-wasm") {
          const src = BGM.currentSource();
          const buf = src && BGM.wasmBuffers[src.url];
          if (buf) { BGM.startWasmBuffer(buf, targetSec); }
        } else if (eng === "direct" && BGM.audioEl && BGM.audioEl.src) {
          try { BGM.audioEl.currentTime = targetSec; if (BGM.status !== "playing") BGM.audioEl.play().catch(function() {}); } catch (e) {}
        }
      },

      toggleChorus: function() { BGM.chorusMode = !BGM.chorusMode; BGM.replay(); },

      switchSource: function() {
        if (!BGM.canPlayOggNative()) BGM.ensureWebAudio();
        if (BGM.sources.length <= 1) { showToast(t("bgmSwitch") + " (1/1)"); return; }
        BGM.candIdx = (BGM.candIdx + 1) % BGM.sources.length;
        BGM.loadCurrentCandidate(true);
      },

      setVolume: function(v) {
        BGM.volume = Math.max(0, Math.min(100, Number(v) || 0));
        localStorage.setItem("bgm_music_vol", String(BGM.volume));
        if (BGM.wasmGain) BGM.wasmGain.gain.value = Math.max(0, Math.min(1, BGM.volume / 100));
        if (BGM.audioEl) { try { BGM.audioEl.volume = Math.max(0, Math.min(1, BGM.volume / 100)); } catch (e) {} }
        if (BGM.player && typeof BGM.player.setVolume === "function") { try { BGM.player.setVolume(BGM.volume); } catch (e) {} }
      },

      allowFullListen: function() { BGM.unlimitedPlayback = true; BGM.updateDom(); },

      stop: function() {
        clearTimeout(BGM.watchdogTimer);
        BGM.stopPolling();
        BGM.pendingPlay = false;
        BGM.autoplayBlocked = false;
        BGM.m4aPending = null;
        BGM.trackKey = "";
        BGM.status = "idle";
        BGM.elapsedSec = 0;
        BGM.stopOtherEngines();
      },

      startVisualizer: function() {
        if (BGM.vizRaf) return;
        function draw() {
          const cv = document.getElementById("bgmWaveCanvas");
          if (!cv || BGM.status !== "playing") { BGM.vizRaf = null; return; }
          const ctx = cv.getContext("2d");
          const w = cv.width, h = cv.height;
          ctx.clearRect(0, 0, w, h);
          const bars = 12;
          const bw = 5, gap = 3.5;
          const useReal = BGM.currentEngine() === "ogg-wasm" && BGM.wasmAnalyser && BGM.vizFreqBuf;
          if (useReal) BGM.wasmAnalyser.getByteFrequencyData(BGM.vizFreqBuf);
          const now = performance.now() / 170;
          const palette = ["#F06478", "#FB7185", "#FBBF24", "#34D399", "#60A5FA", "#A78BFA"];
          for (let i = 0; i < bars; i++) {
            let amp = 0.25;
            if (useReal) {
              amp = Math.max(0.15, (BGM.vizFreqBuf[i + 1] || 0) / 255);
            } else {
              amp = 0.25 + 0.65 * Math.abs(Math.sin(now * (0.9 + (i % 4) * 0.27) + i * 0.72));
            }
            const bh = Math.max(4, Math.round(amp * (h - 2)));
            ctx.fillStyle = palette[i % palette.length];
            ctx.fillRect(i * (bw + gap) + 2, h - bh, bw, bh);
          }
          BGM.vizRaf = requestAnimationFrame(draw);
        }
        BGM.vizRaf = requestAnimationFrame(draw);
      },

      stopVisualizer: function() {
        if (BGM.vizRaf) { cancelAnimationFrame(BGM.vizRaf); BGM.vizRaf = null; }
        const cv = document.getElementById("bgmWaveCanvas");
        if (cv) {
          const ctx = cv.getContext("2d");
          ctx.clearRect(0, 0, cv.width, cv.height);
          ctx.fillStyle = "rgba(255,255,255,0.28)";
          for (let i = 0; i < 12; i++) ctx.fillRect(i * 8.5 + 2, cv.height - 4, 5, 4);
        }
      },

      startPolling: function() {
        BGM.stopPolling();
        BGM.pollTimer = setInterval(function() {
          let cur = 0;
          const eng = BGM.currentEngine();
          if (eng === "ogg-wasm" && BGM.wasmCtx && BGM.wasmNode) {
            cur = BGM.wasmOffsetSec + Math.max(0, BGM.wasmCtx.currentTime - BGM.wasmStartedAtCtx);
          } else if (eng === "direct" && BGM.audioEl) {
            cur = BGM.audioEl.currentTime || 0;
          } else if (eng === "yt" && BGM.player && typeof BGM.player.getCurrentTime === "function") {
            cur = BGM.player.getCurrentTime() || 0;
          } else {
            return;
          }
          const elapsed = BGM.unlimitedPlayback ? cur : Math.max(0, cur - BGM.getEffectiveStart());
          BGM.elapsedSec = elapsed;
          if (!BGM.unlimitedPlayback && elapsed >= BGM.clipSeconds) {
            BGM.status = "ended"; BGM.statusMsg = t("bgmEndedMsg");
            if (eng === "ogg-wasm") BGM.stopWasmNode();
            else if (eng === "direct" && BGM.audioEl) BGM.audioEl.pause();
            else if (eng === "yt" && BGM.player && typeof BGM.player.pauseVideo === "function") { try { BGM.player.pauseVideo(); } catch (e) {} }
            BGM.stopPolling(); BGM.stopVisualizer();
          }
          BGM.updateDom();
        }, 200);
      },

      stopPolling: function() { clearInterval(BGM.pollTimer); BGM.pollTimer = null; },

      updateDom: function() {
        const playBtn = document.getElementById("bgmPlayBtn");
        const statusEl = document.getElementById("bgmStatusText");
        const fillEl = document.getElementById("bgmProgressFill");
        const trackEl = document.getElementById("bgmTrackBar");
        const timeEl = document.getElementById("bgmTimeText");
        const vinylEl = document.getElementById("bgmVinyl");
        const chorusBtn = document.getElementById("bgmChorusBtn");
        const engineEl = document.getElementById("bgmEngineBadge");
        const switchBtn = document.getElementById("bgmSwitchBtn");
        if (playBtn) {
          playBtn.textContent = BGM.autoplayBlocked ? t("bgmTapUnlock") : BGM.status === "playing" ? t("bgmPause") : BGM.status === "loading" ? t("bgmLoading") : t("bgmPlay");
          playBtn.classList.toggle("btn-pulse", Boolean(BGM.autoplayBlocked));
        }
        if (statusEl) statusEl.textContent = BGM.statusMsg || t("bgmReadyMsg");
        if (engineEl) engineEl.textContent = BGM.currentEngineBadge();
        if (switchBtn) {
          const n = BGM.sources.length;
          switchBtn.classList.toggle("hidden", n <= 1);
          switchBtn.textContent = t("bgmSwitch") + " (" + (BGM.candIdx + 1) + "/" + n + ")";
        }
        const denom = BGM.unlimitedPlayback ? Math.max(1, Math.floor(BGM.totalDurationSec || 90)) : Math.max(1, BGM.clipSeconds);
        if (fillEl) {
          const pct = Math.max(0, Math.min(100, (BGM.elapsedSec / denom) * 100));
          fillEl.style.width = pct + "%";
        }
        if (trackEl) trackEl.classList.toggle("scrubbable", Boolean(BGM.unlimitedPlayback));
        if (timeEl) {
          const sec = Math.min(denom, Math.floor(BGM.elapsedSec));
          const fmt = function(s) { return Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0"); };
          timeEl.textContent = fmt(sec) + " / " + fmt(denom);
        }
        if (vinylEl) vinylEl.classList.toggle("spinning", BGM.status === "playing");
        if (chorusBtn) chorusBtn.textContent = BGM.chorusMode ? t("bgmIntro") : t("bgmChorus");
      },
    };
    BGM.ensureApi();
    (function bindFirstGestureAudioUnlock() {
      function unlockOnce() {
        if (!BGM.canPlayOggNative()) BGM.ensureWebAudio();
      }
      document.addEventListener("touchstart", unlockOnce, { once: true, passive: true });
      document.addEventListener("pointerdown", unlockOnce, { once: true, passive: true });
    })();

    // --- V2 Canvas Pixelated Cover Renderer (Anti-CSS-Inspect!) ---
    const CoverCache = {};
    function renderCoverCanvas(coverObj, revealed) {
      const cv = document.getElementById("coverQuizCanvas");
      if (!cv || !coverObj || !coverObj.imageUrl) return;
      const ctx = cv.getContext("2d");
      const W = cv.width, H = cv.height;

      function paint(img) {
        if (!document.getElementById("coverQuizCanvas")) return;
        const step = revealed ? 3 : Number(coverObj.revealStep || 0);
        const baseBlock = Number(coverObj.pixelBlock || 16);
        const block = step >= 3 ? 1 : step === 2 ? Math.max(4, Math.round(baseBlock * 0.3)) : step === 1 ? Math.max(7, Math.round(baseBlock * 0.58)) : baseBlock;
        const baseZoom = Number(coverObj.zoom || 1.2);
        const zoom = step >= 2 ? 1.0 : step === 1 ? (1 + (baseZoom - 1) * 0.48) : baseZoom;
        const fx = Number(coverObj.focalX || 0.5), fy = Number(coverObj.focalY || 0.42);

        const iw = img.naturalWidth || img.width, ih = img.naturalHeight || img.height;
        const sw = iw / zoom, sh = ih / zoom;
        const sx = Math.max(0, Math.min(iw - sw, fx * iw - sw / 2));
        const sy = Math.max(0, Math.min(ih - sh, fy * ih - sh / 2));

        ctx.clearRect(0, 0, W, H);
        if (block <= 1) {
          ctx.imageSmoothingEnabled = true;
          ctx.drawImage(img, sx, sy, sw, sh, 0, 0, W, H);
          return;
        }
        const mw = Math.max(8, Math.round(W / block));
        const mh = Math.max(10, Math.round(H / block));
        const off = document.createElement("canvas");
        off.width = mw; off.height = mh;
        const octx = off.getContext("2d");
        octx.imageSmoothingEnabled = true;
        octx.drawImage(img, sx, sy, sw, sh, 0, 0, mw, mh);

        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(off, 0, 0, mw, mh, 0, 0, W, H);
      }

      if (CoverCache[coverObj.imageUrl]) { paint(CoverCache[coverObj.imageUrl]); return; }
      ctx.fillStyle = "#1F1A33"; ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = "#ABA4C4"; ctx.font = "bold 14px sans-serif"; ctx.textAlign = "center";
      ctx.fillText("Loading cover…", W / 2, H / 2);
      const img = new Image();
      img.crossOrigin = "anonymous";
      img.onload = function() { CoverCache[coverObj.imageUrl] = img; paint(img); };
      img.onerror = function() {
        ctx.fillStyle = "#2A1B2E"; ctx.fillRect(0, 0, W, H);
        ctx.fillStyle = "#FB7185"; ctx.fillText("Cover unavailable", W / 2, H / 2);
      };
      img.src = coverObj.imageUrl;
    }
`;
