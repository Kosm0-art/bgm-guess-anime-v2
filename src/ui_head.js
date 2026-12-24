// Auto-split UI module: ui_head.js
export const UI_HEAD = `<!DOCTYPE html>
<html lang="zh-CN" data-theme="light">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0" />
  <title>一句话猜番 Pro · 全能动漫猜番社</title>
  <meta name="description" content="看简介、听 AnimeThemes 原版 BGM、看 Emoji、看像素封面猜动漫！支持每日全球同题挑战、3命生存模式与实时联机团建房。" />
  <style>
    :root {
      --bg: #FFF9F2; --dot: #E8D6C3; --paper: #FFFFFF; --paper-soft: #FFF2E6; --paper-alt: #FFFBF7;
      --ink: #1C1924; --ink-muted: #5A5568; --line: #EDE4DA;
      --pink: #F06478; --pink-dark: #D9485E; --pink-soft: #FFE4E8;
      --blue: #2563EB; --blue-soft: #DBEAFE;
      --purple: #7C3AED; --purple-soft: #EDE9FE;
      --gold: #F59E0B; --gold-soft: #FEF3C7;
      --green: #10B981; --green-soft: #D1FAE5;
      --teal: #0D9488; --teal-soft: #CCFBF1;
      --red: #EF4444; --red-soft: #FEE2E2;
      --hero-bg: linear-gradient(135deg, #FFFFFF 0%, #FFF0F3 52%, #EDE9FE 100%);
      --stage-bg: linear-gradient(180deg, #FFFFFF 0%, #FFFBF5 100%);
      --emoji-bg: linear-gradient(135deg, #FFFBEB 0%, #ECFDF5 55%, #EFF6FF 100%);
      --cover-bg: linear-gradient(135deg, #EFF6FF 0%, #F5F3FF 55%, #FFF1F2 100%);
      --daily-bg: linear-gradient(135deg, #FEF3C7 0%, #FFE4E8 55%, #EDE9FE 100%);
      --reveal-ok-bg: linear-gradient(135deg, #FFFFFF 0%, #ECFDF5 100%);
      --reveal-miss-bg: linear-gradient(135deg, #FFFFFF 0%, #FFF1F2 100%);
      --border: 2.5px solid #1C1924;
      --shadow: 4px 4px 0 #1C1924;
      --shadow-sm: 2.5px 2.5px 0 #1C1924;
      --radius: 16px;
    }
    html[data-theme="dark"] {
      --bg: #110F1A; --dot: #27223B; --paper: #1A1728; --paper-soft: #241F36; --paper-alt: #161322;
      --ink: #F5F2FF; --ink-muted: #ADA6C9; --line: #312B4A;
      --pink: #FB6F84; --pink-dark: #F43F5E; --pink-soft: #431B2A;
      --blue: #60A5FA; --blue-soft: #1B2C4D;
      --purple: #A78BFA; --purple-soft: #2E1F52;
      --gold: #FBBF24; --gold-soft: #3D2D12;
      --green: #34D399; --green-soft: #12382B;
      --teal: #2DD4BF; --teal-soft: #123836;
      --red: #F87171; --red-soft: #451B20;
      --hero-bg: linear-gradient(135deg, #1E1930 0%, #2D1A2E 52%, #241B40 100%);
      --stage-bg: linear-gradient(180deg, #1C182B 0%, #161324 100%);
      --emoji-bg: linear-gradient(135deg, #2B2418 0%, #152E28 55%, #1A2542 100%);
      --cover-bg: linear-gradient(135deg, #18233C 0%, #261C40 55%, #341A28 100%);
      --daily-bg: linear-gradient(135deg, #3A2A15 0%, #3F1C2A 55%, #2B1F4A 100%);
      --reveal-ok-bg: linear-gradient(135deg, #1A1728 0%, #113026 100%);
      --reveal-miss-bg: linear-gradient(135deg, #1A1728 0%, #381822 100%);
      --border: 2.5px solid #413961;
      --shadow: 4px 4px 0 #07050D;
      --shadow-sm: 2.5px 2.5px 0 #07050D;
    }
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      font-family: "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", "Noto Sans SC", -apple-system, BlinkMacSystemFont, sans-serif;
      background-color: var(--bg);
      background-image: radial-gradient(var(--dot) 1.25px, transparent 1.25px);
      background-size: 20px 20px;
      color: var(--ink);
      min-height: 100vh;
      line-height: 1.55;
      -webkit-font-smoothing: antialiased;
      transition: background-color 0.2s ease, color 0.2s ease;
    }
    a { color: var(--blue); text-decoration: none; }
    a:hover { text-decoration: underline; }
    #confettiCanvas { position: fixed; inset: 0; width: 100%; height: 100%; pointer-events: none; z-index: 950; }
    #reactionLayer { position: fixed; inset: 0; pointer-events: none; overflow: hidden; z-index: 920; }
    .float-react {
      position: absolute; bottom: 72px; display: inline-flex; align-items: center; gap: 5px;
      background: var(--paper); border: 2px solid var(--ink); border-radius: 999px;
      padding: 5px 12px; font-weight: 900; box-shadow: var(--shadow-sm);
      animation: floatUp 2.3s cubic-bezier(0.18, 0.85, 0.35, 1) forwards;
    }
    @keyframes floatUp {
      0% { opacity: 0; transform: translateY(18px) scale(0.75); }
      14% { opacity: 1; transform: translateY(-20px) scale(1.08); }
      82% { opacity: 1; transform: translateY(-210px) scale(1); }
      100% { opacity: 0; transform: translateY(-270px) scale(0.9); }
    }

    .app-shell { width: min(94vw, 1220px); max-width: 1220px; margin: 0 auto; padding: 18px 20px 64px; }
    .topbar {
      display: flex; align-items: center; justify-content: space-between; gap: 12px;
      background: var(--paper); border: var(--border); border-radius: var(--radius);
      box-shadow: var(--shadow); padding: 12px 20px; margin-bottom: 18px; flex-wrap: wrap;
    }
    .brand { display: flex; align-items: center; gap: 10px; cursor: pointer; user-select: none; }
    .brand-badge {
      background: linear-gradient(135deg, var(--pink), var(--purple)); color: #fff; font-weight: 900; font-size: 12px;
      padding: 4px 9px; border-radius: 8px; border: 2px solid var(--ink); box-shadow: 2px 2px 0 var(--ink); letter-spacing: 0.4px;
    }
    .brand-title { font-size: 20px; font-weight: 900; letter-spacing: -0.3px; }
    .topbar-actions { display: flex; align-items: center; gap: 7px; flex-wrap: wrap; }
    .announce-banner {
      background: var(--daily-bg); border: var(--border); border-radius: 14px; box-shadow: var(--shadow-sm);
      padding: 10px 16px; margin-bottom: 16px; font-size: 14px; font-weight: 800;
      display: flex; align-items: center; gap: 10px;
    }
    .btn {
      display: inline-flex; align-items: center; justify-content: center; gap: 6px;
      font-family: inherit; font-weight: 800; font-size: 14px; padding: 10px 16px;
      border-radius: 12px; border: var(--border); box-shadow: var(--shadow-sm);
      background: var(--paper); color: var(--ink); cursor: pointer;
      transition: transform 0.08s ease, box-shadow 0.08s ease, background 0.15s ease;
      user-select: none; white-space: nowrap;
    }
    .btn:hover:not(:disabled) { transform: translate(-1px, -1px); box-shadow: 4px 4px 0 var(--ink); }
    .btn:active:not(:disabled) { transform: translate(2px, 2px); box-shadow: 1px 1px 0 var(--ink); }
    .btn:disabled { opacity: 0.5; cursor: not-allowed; }
    .btn-primary { background: var(--pink); color: #fff; }
    .btn-primary:hover:not(:disabled) { background: var(--pink-dark); }
    .btn-blue { background: var(--blue); color: #fff; }
    .btn-purple { background: var(--purple); color: #fff; }
    .btn-teal { background: var(--teal); color: #fff; }
    .btn-gold { background: var(--gold); color: #1C1924; }
    .btn-green { background: var(--green); color: #fff; }
    .btn-red { background: var(--red); color: #fff; }
    .btn-soft { background: var(--paper-soft); }
    .btn-sm { padding: 7px 11px; font-size: 13px; border-radius: 10px; }
    .btn-xs { padding: 4px 8px; font-size: 11px; border-radius: 8px; border-width: 1.5px; box-shadow: 1.5px 1.5px 0 var(--ink); }
    .btn-lg { padding: 13px 22px; font-size: 16px; }
    .btn-block { width: 100%; }
    .btn-pulse { animation: pulseGlow 1.5s ease-in-out infinite; }
    @keyframes pulseGlow {
      0%, 100% { box-shadow: 0 0 0 0 rgba(240, 100, 120, 0.7), var(--shadow-sm); }
      50% { box-shadow: 0 0 0 9px rgba(240, 100, 120, 0), var(--shadow-sm); }
    }

    .card {
      background: var(--paper); border: var(--border); border-radius: var(--radius);
      box-shadow: var(--shadow); padding: 20px; animation: cardIn 0.22s ease-out;
    }
    @keyframes cardIn { from { opacity: 0; transform: translateY(6px); } to { opacity: 1; transform: translateY(0); } }
    .shake { animation: shakeAnim 0.36s ease; }
    @keyframes shakeAnim {
      0%, 100% { transform: translateX(0); }
      20% { transform: translateX(-6px); }
      40% { transform: translateX(6px); }
      60% { transform: translateX(-4px); }
      80% { transform: translateX(4px); }
    }

    .hero { text-align: center; padding: 28px 24px 24px; margin-bottom: 18px; background: var(--hero-bg); }
    .hero-pill {
      display: inline-flex; align-items: center; gap: 6px; background: var(--gold-soft);
      border: 2px solid var(--ink); border-radius: 999px; padding: 4px 14px;
      font-size: 13px; font-weight: 800; margin-bottom: 12px;
    }
    .hero h1 { font-size: clamp(28px, 4.4vw, 42px); font-weight: 900; letter-spacing: -0.6px; line-height: 1.22; margin-bottom: 10px; }
    .hero h1 span { color: var(--pink); text-decoration: underline wavy var(--gold); text-underline-offset: 6px; }
    .hero p { max-width: 680px; margin: 0 auto; color: var(--ink-muted); font-size: 15.5px; font-weight: 600; }

    .daily-banner {
      background: var(--daily-bg); display: flex; align-items: center; justify-content: space-between;
      gap: 16px; flex-wrap: wrap; margin-bottom: 18px; padding: 20px 24px;
    }
    .daily-banner h2 { font-size: 21px; font-weight: 900; display: flex; align-items: center; gap: 9px; flex-wrap: wrap; }
    .daily-sub { color: var(--ink-muted); font-size: 14px; font-weight: 700; margin-top: 4px; }

    .mode-grid-4 { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 16px; margin-bottom: 18px; }
    .mode-card {
      background: var(--paper); border: var(--border); border-radius: var(--radius); box-shadow: var(--shadow);
      padding: 22px 24px; display: flex; flex-direction: column; justify-content: space-between; gap: 14px;
      transition: transform 0.12s ease, box-shadow 0.12s ease;
    }
    .mode-card:hover { transform: translate(-2px, -2px); box-shadow: 6px 6px 0 var(--ink); }
    .mode-card-head { display: flex; align-items: center; justify-content: space-between; gap: 10px; flex-wrap: wrap; }
    .mode-card h2 { font-size: 20px; font-weight: 900; display: flex; align-items: center; gap: 8px; }
    .mode-desc { color: var(--ink-muted); font-size: 14.5px; font-weight: 600; }

    .party-banner {
      background: linear-gradient(135deg, var(--paper) 0%, var(--gold-soft) 100%);
      display: flex; align-items: center; justify-content: space-between; gap: 18px; flex-wrap: wrap;
      padding: 22px 24px;
    }
    .party-controls { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; flex: 1; justify-content: flex-end; }
    .join-row { display: flex; gap: 8px; max-width: 280px; flex: 1; min-width: 190px; }
    .field { display: flex; flex-direction: column; gap: 5px; }
    .field label { font-size: 12px; font-weight: 800; color: var(--ink-muted); }
    .input, .select {
      width: 100%; font-family: inherit; font-size: 14.5px; font-weight: 600;
      padding: 10px 12px; border-radius: 12px; border: var(--border);
      background: var(--paper); color: var(--ink); outline: none;
    }
    .input:focus, .select:focus { box-shadow: 0 0 0 3px var(--pink-soft); border-color: var(--pink); }

    .picker-row { display: flex; align-items: center; justify-content: space-between; gap: 12px; flex-wrap: wrap; margin-bottom: 12px; }
    .diff-pills { display: flex; flex-wrap: wrap; gap: 7px; }
    .diff-btn {
      font-family: inherit; font-weight: 800; font-size: 14px; padding: 8px 13px;
      border-radius: 11px; border: 2px solid var(--ink); background: var(--paper); color: var(--ink);
      cursor: pointer; transition: transform 0.08s, box-shadow 0.08s, background 0.12s;
      display: inline-flex; align-items: center; gap: 5px; white-space: nowrap;
    }
    .diff-btn:hover:not(:disabled) { transform: translate(-1px, -1px); box-shadow: 3px 3px 0 var(--ink); }
    .diff-btn:disabled { opacity: 0.55; cursor: not-allowed; }
    .diff-btn.active-easy, .diff-btn.active-emoji { background: var(--green-soft); box-shadow: 2.5px 2.5px 0 var(--ink); }
    .diff-btn.active-normal, .diff-btn.active-mixed { background: var(--gold-soft); box-shadow: 2.5px 2.5px 0 var(--ink); }
    .diff-btn.active-hard { background: var(--pink-soft); box-shadow: 2.5px 2.5px 0 var(--ink); }
    .diff-btn.active-synopsis { background: var(--blue-soft); box-shadow: 2.5px 2.5px 0 var(--ink); }
    .diff-btn.active-bgm { background: var(--purple-soft); box-shadow: 2.5px 2.5px 0 var(--ink); }
    .diff-btn.active-cover { background: var(--teal-soft); box-shadow: 2.5px 2.5px 0 var(--ink); }
    .solo-control-card { padding: 16px 18px; margin-bottom: 16px; }

    .chip-row { display: flex; flex-wrap: wrap; gap: 7px; align-items: center; }
    .tag-badge {
      display: inline-flex; align-items: center; gap: 4px; font-size: 12px; font-weight: 800;
      padding: 4px 10px; border-radius: 8px; border: 2px solid var(--ink); background: var(--paper-soft);
    }
    .tag-pink { background: var(--pink-soft); }
    .tag-blue { background: var(--blue-soft); }
    .tag-purple { background: var(--purple-soft); }
    .tag-teal { background: var(--teal-soft); }
    .tag-gold { background: var(--gold-soft); }
    .tag-green { background: var(--green-soft); }
    .kbd {
      display: inline-block; font-size: 10.5px; font-weight: 900; padding: 1px 5px;
      border-radius: 5px; border: 1.5px solid var(--ink); background: var(--paper-soft);
      font-family: ui-monospace, monospace; opacity: 0.85;
    }

    .clue-stage {
      position: relative; background: var(--stage-bg);
      border: var(--border); border-radius: 18px; box-shadow: var(--shadow);
      padding: 22px; margin-bottom: 16px;
    }
    .clue-eyebrow { display: flex; align-items: center; justify-content: space-between; gap: 10px; margin-bottom: 14px; flex-wrap: wrap; }
    .clue-quote {
      font-size: clamp(19px, 3vw, 24px); font-weight: 800; line-height: 1.65; color: var(--ink);
      letter-spacing: 0.2px; padding-left: 16px; border-left: 5px solid var(--pink);
    }
    .clue-quote.clue-long { font-size: clamp(16px, 2.2vw, 19px); line-height: 1.72; }
    .redacted {
      display: inline-block; background: var(--ink); color: var(--pink);
      padding: 0 7px; border-radius: 6px; font-size: 0.88em; letter-spacing: 1px; margin: 0 2px;
    }

    /* V2 Pro BGM Vinyl Deck + Live Spectrum Visualizer */
    .bgm-deck {
      display: grid; grid-template-columns: 112px 1fr; gap: 18px; align-items: center;
      background: linear-gradient(135deg, #171426 0%, #2C1F4A 60%, #1F1936 100%);
      color: #fff; border: var(--border); border-radius: 16px; padding: 18px 20px;
      box-shadow: var(--shadow-sm);
    }
    .vinyl-wrap { display: flex; flex-direction: column; align-items: center; gap: 8px; }
    .vinyl-disc {
      width: 92px; height: 92px; border-radius: 50%;
      background: radial-gradient(circle at center, #F06478 0 17px, #1C1924 18px 20px, #2A263A 21px 29px, #191624 30px 37px, #2C2840 38px 44px, #12101A 45px);
      border: 3px solid #FFF9F2; box-shadow: 0 4px 16px rgba(0,0,0,0.48);
      display: flex; align-items: center; justify-content: center;
      font-size: 11px; font-weight: 900; color: #fff; letter-spacing: 0.5px;
    }
    .vinyl-disc.spinning { animation: spin 3.2s linear infinite; }
    .bgm-wave-canvas { width: 102px; height: 26px; display: block; border-radius: 6px; }
    .bgm-head-row { display: flex; align-items: center; justify-content: space-between; gap: 8px; flex-wrap: wrap; margin-bottom: 4px; }
    .bgm-meta-title { font-size: 16.5px; font-weight: 900; }
    .bgm-engine-pill {
      font-size: 11.5px; font-weight: 800; padding: 2px 9px; border-radius: 999px;
      background: rgba(255,255,255,0.14); border: 1.5px solid rgba(255,255,255,0.35); color: #FDE68A;
    }
    .bgm-meta-sub { font-size: 13px; color: #D4CEE8; margin-bottom: 10px; }
    .bgm-progress-row { display: flex; align-items: center; gap: 10px; margin-bottom: 12px; font-size: 12px; font-weight: 800; font-variant-numeric: tabular-nums; color: #E2DCF5; }
    .bgm-track {
      flex: 1; height: 11px; background: rgba(255,255,255,0.18); border-radius: 999px;
      overflow: hidden; border: 1.5px solid rgba(255,255,255,0.45); position: relative;
    }
    .bgm-track.scrubbable { cursor: pointer; }
    .bgm-fill { height: 100%; width: 0%; background: linear-gradient(90deg, #F06478, #FBBF24, #34D399); transition: width 0.18s linear; }
    .bgm-controls { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
    .bgm-vol { display: inline-flex; align-items: center; gap: 6px; font-size: 12px; font-weight: 800; margin-left: auto; color: #E2DCF5; }
    .bgm-vol input { width: 76px; accent-color: #F06478; cursor: pointer; }

    /* Emoji Stage */
    .emoji-stage { background: var(--emoji-bg); border: var(--border); border-radius: 18px; padding: 24px 18px 20px; box-shadow: var(--shadow-sm); text-align: center; }
    .emoji-stage-title { font-size: 15px; font-weight: 900; color: var(--ink); margin-bottom: 16px; }
    .emoji-stage-sub { font-size: 12px; font-weight: 700; color: var(--ink-muted); margin-top: 14px; }
    .emoji-tiles { display: flex; flex-wrap: wrap; align-items: center; justify-content: center; gap: 10px; }
    .emoji-tile {
      width: clamp(62px, 10.5vw, 82px); height: clamp(62px, 10.5vw, 82px);
      border-radius: 18px; border: var(--border); background: var(--paper); box-shadow: 3px 3px 0 var(--ink);
      display: inline-flex; align-items: center; justify-content: center;
      font-size: clamp(32px, 5.5vw, 44px); line-height: 1; user-select: none;
      animation: emojiPop 0.34s cubic-bezier(0.22, 1.25, 0.36, 1) both;
      transition: transform 0.14s ease, box-shadow 0.14s ease;
    }
    .emoji-tile:hover { transform: translateY(-4px) rotate(-3deg) scale(1.06); box-shadow: 5px 6px 0 var(--ink); }
    .emoji-plus { font-size: 17px; font-weight: 900; color: var(--ink-muted); opacity: 0.45; user-select: none; }
    @keyframes emojiPop { from { opacity: 0; transform: translateY(10px) scale(0.76); } to { opacity: 1; transform: translateY(0) scale(1); } }

    /* V2 Canvas Pixelated Cover Stage */
    .cover-stage {
      background: var(--cover-bg); border: var(--border); border-radius: 18px;
      padding: 20px; box-shadow: var(--shadow-sm); text-align: center;
      display: flex; flex-direction: column; align-items: center; gap: 12px;
    }
    .cover-canvas-frame {
      position: relative; border: 3px solid var(--ink); border-radius: 14px;
      overflow: hidden; box-shadow: var(--shadow); background: #181426;
      width: 224px; height: 312px; display: flex; align-items: center; justify-content: center;
    }
    #coverQuizCanvas { width: 224px; height: 312px; display: block; image-rendering: pixelated; }
    .cover-clarity-bar { display: flex; align-items: center; gap: 8px; font-size: 12px; font-weight: 800; color: var(--ink-muted); }

    .music-credit {
      margin-top: 10px; padding: 9px 12px; border-radius: 10px;
      background: var(--purple-soft); border: 2px solid var(--ink);
      display: flex; align-items: center; justify-content: space-between; gap: 10px; flex-wrap: wrap;
      font-size: 13px; font-weight: 800;
    }
    .emoji-decode {
      margin-top: 10px; padding: 10px 13px; border-radius: 12px;
      background: var(--green-soft); border: 2px solid var(--ink);
      font-size: 13px; font-weight: 800; line-height: 1.55;
    }
    .bonus-emoji-pill {
      display: inline-flex; align-items: center; gap: 6px;
      background: var(--gold-soft); border: 2px solid var(--ink); border-radius: 10px;
      padding: 2px 10px; font-size: 13px; font-weight: 900;
    }

    .hints-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(210px, 1fr)); gap: 10px; margin-top: 14px; }
    .hint-box { background: var(--paper-soft); border: 2px dashed var(--ink); border-radius: 12px; padding: 11px 13px; font-size: 13px; }
    .hint-box strong { display: block; font-size: 12px; color: var(--pink); margin-bottom: 4px; }
    .blurred-cover-wrap { display: flex; align-items: center; gap: 12px; margin-top: 6px; }
    .blurred-cover { width: 68px; height: 92px; object-fit: cover; filter: blur(11px) saturate(1.1); transform: scale(1.06); background: #222; }
    .blurred-frame { overflow: hidden; border-radius: 10px; border: 2px solid var(--ink); width: 68px; height: 92px; flex-shrink: 0; }

    .choices-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 11px; margin-top: 14px; }
    .choice-btn {
      text-align: left; display: flex; flex-direction: column; gap: 3px; padding: 13px 15px;
      border-radius: 14px; border: var(--border); box-shadow: var(--shadow-sm); background: var(--paper);
      color: var(--ink); cursor: pointer; font-family: inherit;
      transition: transform 0.08s, box-shadow 0.08s, background 0.12s;
    }
    .choice-btn:hover:not(:disabled) { transform: translate(-1px, -1px); box-shadow: 4px 4px 0 var(--ink); background: var(--pink-soft); }
    .choice-btn:disabled { opacity: 0.65; cursor: not-allowed; }
    .choice-btn .choice-main { font-size: 15px; font-weight: 800; color: var(--ink); display: flex; align-items: center; justify-content: space-between; gap: 8px; }
    .choice-btn .choice-sub { font-size: 12px; color: var(--ink-muted); }
    .choice-btn.picked-wrong { background: var(--red-soft); border-color: var(--red); }

    .search-box { position: relative; margin-top: 14px; }
    .search-row { display: flex; gap: 8px; }
    .suggest-list {
      position: absolute; left: 0; right: 0; top: calc(100% + 6px); background: var(--paper);
      border: var(--border); border-radius: 14px; box-shadow: var(--shadow);
      z-index: 40; max-height: 290px; overflow-y: auto;
    }
    .suggest-item { padding: 10px 14px; cursor: pointer; border-bottom: 1.5px solid var(--line); display: flex; justify-content: space-between; align-items: center; gap: 10px; }
    .suggest-item:last-child { border-bottom: none; }
    .suggest-item:hover, .suggest-item.active { background: var(--pink-soft); }
    .suggest-title { font-weight: 800; font-size: 14px; }
    .suggest-sub { font-size: 12px; color: var(--ink-muted); }

    .reveal-card {
      display: grid; grid-template-columns: 142px 1fr; gap: 18px; align-items: start;
      background: var(--reveal-ok-bg); border: var(--border); border-radius: 18px;
      box-shadow: var(--shadow); padding: 18px; margin-top: 14px; animation: cardIn 0.24s ease-out;
    }
    .reveal-card.missed { background: var(--reveal-miss-bg); }
    .reveal-cover { width: 142px; height: 198px; object-fit: cover; border-radius: 12px; border: var(--border); box-shadow: var(--shadow-sm); background: #222; }
    .reveal-title { font-size: 22px; font-weight: 900; line-height: 1.25; }
    .reveal-orig { font-size: 13px; color: var(--ink-muted); margin-bottom: 8px; }
    .reveal-summary {
      font-size: 13px; color: var(--ink-muted); margin-top: 10px;
      background: var(--paper-alt); border: 1.5px solid var(--line);
      border-radius: 10px; padding: 10px 12px; max-height: 140px; overflow-y: auto;
    }

    /* Multiplayer Choice Distribution & Fastest Winners */
    .dist-box { margin-top: 12px; padding: 12px 14px; border-radius: 12px; background: var(--paper-soft); border: 2px solid var(--ink); }
    .dist-row { display: grid; grid-template-columns: minmax(90px, 160px) 1fr 42px; gap: 8px; align-items: center; font-size: 12px; font-weight: 800; margin-top: 6px; }
    .dist-track { height: 10px; background: var(--paper); border: 1.5px solid var(--ink); border-radius: 999px; overflow: hidden; }
    .dist-fill { height: 100%; background: var(--blue); border-radius: 999px; }
    .dist-fill.is-ans { background: var(--green); }

    .react-bar {
      display: flex; align-items: center; gap: 6px; flex-wrap: wrap;
      margin-top: 12px; padding-top: 10px; border-top: 1.5px dashed var(--line);
    }
    .react-btn {
      font-size: 18px; padding: 5px 10px; border-radius: 10px; border: 2px solid var(--ink);
      background: var(--paper-soft); cursor: pointer; transition: transform 0.1s;
    }
    .react-btn:hover { transform: scale(1.16) rotate(-4deg); background: var(--gold-soft); }

    /* Daily Challenge Stepper */
    .daily-steps { display: flex; gap: 8px; justify-content: center; flex-wrap: wrap; margin-bottom: 16px; }
    .daily-dot {
      display: inline-flex; align-items: center; gap: 5px; padding: 6px 12px; border-radius: 999px;
      border: 2px solid var(--ink); background: var(--paper); font-size: 13px; font-weight: 900;
    }
    .daily-dot.cur { background: var(--gold-soft); box-shadow: 2px 2px 0 var(--ink); transform: scale(1.05); }
    .daily-dot.ok { background: var(--green-soft); }
    .daily-dot.miss { background: var(--red-soft); }

    .timer-wrap { margin-bottom: 14px; }
    .timer-head { display: flex; justify-content: space-between; align-items: center; font-weight: 900; font-size: 14px; margin-bottom: 6px; font-variant-numeric: tabular-nums; }
    .timer-track { height: 12px; background: var(--paper-soft); border: 2px solid var(--ink); border-radius: 999px; overflow: hidden; }
    .timer-fill { height: 100%; background: linear-gradient(90deg, var(--green), var(--gold), var(--pink)); transition: width 0.12s linear; }

    .room-layout { display: grid; grid-template-columns: 1fr 336px; gap: 18px; align-items: start; }
    .room-code-banner {
      display: flex; align-items: center; justify-content: space-between; gap: 12px; flex-wrap: wrap;
      background: var(--gold-soft); border: var(--border); border-radius: 16px;
      box-shadow: var(--shadow-sm); padding: 12px 16px; margin-bottom: 16px;
    }
    .room-code-big {
      font-size: 23px; font-weight: 900; letter-spacing: 3px; font-variant-numeric: tabular-nums;
      background: var(--paper); padding: 3px 12px; border-radius: 10px; border: 2px solid var(--ink);
    }
    .player-list { display: flex; flex-direction: column; gap: 8px; }
    .player-row {
      display: flex; align-items: center; justify-content: space-between; gap: 6px;
      padding: 8px 10px; border-radius: 12px; border: 2px solid var(--ink); background: var(--paper); font-size: 13.5px;
    }
    .player-row.is-me { background: var(--blue-soft); }
    .player-row.status-correct { background: var(--green-soft); }
    .player-row.offline { opacity: 0.55; }
    .player-name { font-weight: 800; display: flex; align-items: center; gap: 5px; min-width: 0; }
    .player-score { font-weight: 900; font-variant-numeric: tabular-nums; white-space: nowrap; display: flex; align-items: center; gap: 5px; }

    .feed-box {
      height: 220px; overflow-y: auto; background: var(--paper-alt); border: 2px solid var(--ink);
      border-radius: 12px; padding: 10px; display: flex; flex-direction: column; gap: 6px; font-size: 13px; margin-bottom: 8px;
    }
    .feed-item { padding: 4px 8px; border-radius: 8px; word-break: break-word; }
    .feed-system { background: var(--paper-soft); color: var(--ink-muted); font-weight: 700; }
    .feed-correct { background: var(--green-soft); font-weight: 800; }
    .feed-hint { background: var(--gold-soft); font-weight: 800; }
    .feed-error { background: var(--red-soft); font-weight: 800; }
    .feed-chat { background: var(--paper); border: 1.5px solid var(--line); }

    .stats-bar { display: flex; gap: 9px; flex-wrap: wrap; align-items: center; margin-bottom: 14px; }
    .stat-pill {
      background: var(--paper); border: 2px solid var(--ink); box-shadow: 2px 2px 0 var(--ink);
      border-radius: 12px; padding: 6px 12px; font-size: 13px; font-weight: 800;
      display: inline-flex; align-items: center; gap: 6px; font-variant-numeric: tabular-nums;
    }
    .stat-pill.hot { background: var(--pink-soft); }
    .podium-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(160px, 1fr)); gap: 12px; margin: 16px 0; }
    .podium-card { text-align: center; padding: 18px 12px; border-radius: 16px; border: var(--border); box-shadow: var(--shadow-sm); background: var(--paper); }
    .podium-card.rank-1 { background: var(--gold-soft); }
    .podium-card.rank-2 { background: var(--blue-soft); }
    .podium-card.rank-3 { background: var(--pink-soft); }
    .podium-medal { font-size: 32px; }
    .podium-score { font-size: 22px; font-weight: 900; color: var(--pink); margin-top: 4px; }
    .history-list { display: grid; grid-template-columns: repeat(auto-fit, minmax(255px, 1fr)); gap: 10px; margin-top: 12px; }
    .history-drop { margin-top: 14px; text-align: left; }
    .history-drop summary {
      list-style: none; cursor: pointer; user-select: none;
      display: flex; align-items: center; justify-content: space-between; gap: 10px;
      font-size: 15px; font-weight: 900; padding: 12px 16px;
      background: var(--paper); border: var(--border); border-radius: var(--radius);
      box-shadow: var(--shadow-sm); transition: background 0.12s;
    }
    .history-drop summary::-webkit-details-marker { display: none; }
    .history-drop summary:hover { background: var(--paper-soft); }
    .history-drop .chev { font-size: 13px; opacity: 0.75; transition: transform 0.16s ease; }
    .history-drop[open] .chev { transform: rotate(180deg); }
    .history-drop[open] summary { border-bottom-left-radius: 0; border-bottom-right-radius: 0; }
    .history-drop-body {
      background: var(--paper); border: var(--border); border-top: none;
      border-bottom-left-radius: var(--radius); border-bottom-right-radius: var(--radius);
      box-shadow: var(--shadow-sm); padding: 12px 14px 14px;
    }
    .history-drop-body .history-list { margin-top: 0; }
    .history-card { display: flex; gap: 10px; padding: 10px; border-radius: 12px; border: 2px solid var(--ink); background: var(--paper); align-items: center; }
    .history-thumb { width: 48px; height: 66px; object-fit: cover; border-radius: 7px; border: 1.5px solid var(--ink); flex-shrink: 0; background: #222; }
    .avatar-grid { display: flex; flex-wrap: wrap; gap: 6px; }
    .avatar-opt { width: 38px; height: 38px; border-radius: 10px; border: 2px solid var(--ink); background: var(--paper); font-size: 20px; cursor: pointer; display: inline-flex; align-items: center; justify-content: center; }
    .avatar-opt.selected { background: var(--pink-soft); box-shadow: 2px 2px 0 var(--ink); transform: scale(1.08); }
    .settings-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(170px, 1fr)); gap: 12px; }
    .adv-bar {
      display: flex; align-items: center; justify-content: space-between; gap: 8px; flex-wrap: wrap;
      margin-top: 12px; padding-top: 10px; border-top: 1.5px dashed var(--line);
    }
    .adv-drawer {
      margin-top: 12px; padding: 14px; border-radius: 14px;
      background: var(--paper-soft); border: 2px dashed var(--ink);
      animation: cardIn 0.16s ease-out;
    }
    .quick-theme-row {
      display: flex; flex-wrap: wrap; gap: 6px; align-items: center;
      margin-bottom: 12px; padding-bottom: 10px; border-bottom: 1.5px solid var(--line);
    }
    .theme-pill {
      font-family: inherit; font-size: 12px; font-weight: 800; padding: 4px 10px;
      border-radius: 999px; border: 1.5px solid var(--ink); background: var(--paper);
      color: var(--ink); cursor: pointer; transition: transform 0.08s, background 0.12s;
    }
    .theme-pill:hover:not(:disabled) { transform: translateY(-1px); background: var(--gold-soft); }
    .theme-pill:disabled { opacity: 0.55; cursor: not-allowed; }
    .filter-chip {
      display: inline-flex; align-items: center; gap: 5px; font-size: 12px; font-weight: 800;
      padding: 3px 9px; border-radius: 999px; border: 2px solid var(--ink); background: var(--blue-soft);
    }
    .filter-chip button {
      border: none; background: transparent; color: inherit; font-weight: 900; cursor: pointer;
      padding: 0 2px; font-size: 13px; line-height: 1;
    }

    /* Modal (Stats / QR Code) */
    .modal-backdrop {
      position: fixed; inset: 0; background: rgba(12, 10, 22, 0.62); backdrop-filter: blur(4px);
      z-index: 800; display: flex; align-items: center; justify-content: center; padding: 16px;
    }
    .modal-card {
      background: var(--paper); border: var(--border); border-radius: 20px; box-shadow: var(--shadow);
      max-width: 480px; width: 100%; padding: 22px; max-height: 90vh; overflow-y: auto; animation: popIn 0.16s ease-out;
    }
    .modal-card-wide { max-width: 780px; }
    .modal-card-wide .settings-grid { grid-template-columns: repeat(auto-fit, minmax(195px, 1fr)); }
    .modal-head { display: flex; align-items: center; justify-content: space-between; margin-bottom: 14px; }
    .stat-grid-2 { display: grid; grid-template-columns: repeat(2, 1fr); gap: 10px; margin-bottom: 14px; }
    .stat-tile { background: var(--paper-soft); border: 2px solid var(--ink); border-radius: 12px; padding: 10px 12px; text-align: center; }
    .stat-tile .big { font-size: 24px; font-weight: 900; color: var(--pink); font-variant-numeric: tabular-nums; }

    .toast-wrap { position: fixed; bottom: 22px; left: 50%; transform: translateX(-50%); z-index: 999; display: flex; flex-direction: column; gap: 8px; pointer-events: none; }
    .toast { background: #1C1924; color: #fff; padding: 10px 18px; border-radius: 12px; font-size: 14px; font-weight: 700; border: 2px solid #F06478; box-shadow: 0 8px 24px rgba(0,0,0,0.3); animation: popIn 0.18s ease-out; }

    @keyframes popIn { from { opacity: 0; transform: translateY(10px) scale(0.95); } to { opacity: 1; transform: translateY(0) scale(1); } }
    .feedback-banner { margin-top: 12px; padding: 11px 14px; border-radius: 12px; border: 2px solid var(--ink); font-weight: 800; font-size: 14px; }
    .feedback-ok { background: var(--green-soft); }
    .feedback-err { background: var(--red-soft); }
    .shortcuts-bar { margin-top: 12px; font-size: 12px; color: var(--ink-muted); display: flex; flex-wrap: wrap; gap: 10px; align-items: center; }
    .hidden { display: none !important; }
    .mt-12 { margin-top: 12px; }
    .mt-16 { margin-top: 16px; }
    .mb-12 { margin-bottom: 12px; }
    .muted { color: var(--ink-muted); font-size: 13px; }
    .center-box { text-align: center; padding: 36px 20px; }
    .spinner { display: inline-block; width: 24px; height: 24px; border: 3px solid var(--pink-soft); border-top-color: var(--pink); border-radius: 50%; animation: spin 0.7s linear infinite; vertical-align: middle; }
    @keyframes spin { to { transform: rotate(360deg); } }

    @media (max-width: 820px) {
      .room-layout { grid-template-columns: 1fr; }
      .party-controls { justify-content: flex-start; width: 100%; }
    }
    @media (max-width: 660px) {
      .mode-grid-4 { grid-template-columns: 1fr; }
      .choices-grid { grid-template-columns: 1fr; }
      .reveal-card { grid-template-columns: 1fr; }
      .reveal-cover { width: 128px; height: 180px; margin: 0 auto; }
      .bgm-deck { grid-template-columns: 1fr; text-align: center; }
      .bgm-controls { justify-content: center; }
      .bgm-vol { margin-left: 0; }
    }
  </style>
</head>
<body>
  <canvas id="confettiCanvas"></canvas>
  <div id="reactionLayer"></div>

  <div class="app-shell">
    <header class="topbar">
      <div class="brand" id="brandHomeBtn" title="返回首页">
        <span class="brand-badge">V2</span>
        <span class="brand-title" id="siteTitleText">猜番 Pro</span>
      </div>
      <div class="topbar-actions">
        <button class="btn btn-sm btn-gold" id="navDailyBtn">📅 每日</button>
        <button class="btn btn-sm btn-soft" id="navSoloBtn">🎮 单人</button>
        <button class="btn btn-sm btn-primary" id="navCreateRoomBtn">⚡ 联机</button>
        <button class="btn btn-sm" id="navStatsBtn" title="个人战绩">📊</button>
        <button class="btn btn-sm" id="themeToggleBtn" title="切换暗夜/日间">🌙</button>
        <button class="btn btn-sm" id="soundToggleBtn" title="开关音效">🔊</button>
      </div>
    </header>
    <div id="announceBannerSlot"></div>
    <main id="appRoot"></main>
  </div>

  <!-- Offscreen Audio Host (iPad/iOS playsinline enabled) -->
  <div id="ytHiddenHost" aria-hidden="true" style="position:fixed;left:-9999px;top:-9999px;width:240px;height:180px;opacity:0.001;pointer-events:none;overflow:hidden;">
    <div id="ytPlayerMount"></div>
    <audio id="directAudioEl" preload="none" playsinline webkit-playsinline></audio>
  </div>

  <div id="modalSlot"></div>
  <div class="toast-wrap" id="toastWrap"></div>

  <script>
  (function() {`;
