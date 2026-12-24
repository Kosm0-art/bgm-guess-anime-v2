// Auto-split UI module: ui_core.js
export const UI_CORE = `    const BOOTSTRAP = __BOOTSTRAP_JSON__;
    const AVATARS = ["🦊","🐱","🐰","🐼","🐸","🦉","🐙","🦄","🐧","🐯","🐨","🐹","🦋","🌸"];
    const PARTY_REACTIONS = ["🔥","😂","😱","👏","💀","⚡"];
    const NL = String.fromCharCode(10);

    // --- 5-Language i18n Dictionary (zh-CN / zh-TW / en / ja / es) ---
    const LANG_OPTIONS = [
      { code: "zh-CN", flag: "🇨🇳", name: "简体中文", short: "简中" },
      { code: "zh-TW", flag: "🇨🇳", name: "繁體中文", short: "繁體" },
      { code: "en",    flag: "🇺🇸", name: "English",  short: "EN" },
      { code: "ja",    flag: "🇯🇵", name: "日本語",    short: "日本語" },
      { code: "es",    flag: "🇪🇸", name: "Español",  short: "ES" },
    ];

    const I18N = {
      "zh-CN": {
        langMenuTitle: "🌐 语言", switchedMsg: "已切换简体中文",
        siteDefaultTitle: "猜番 Pro", docTitleSuffix: " · 动漫猜番",
        navDaily: "📅 每日挑战", navSolo: "🎮 单人闯关", navCreate: "⚡ 联机开房", navStats: "📊 战绩",
        heroPill: "✨ 4 大玩法 · 每日同题 · 实时联机",
        heroH1: "<span>看简介 · 听 BGM · 看 Emoji · 看像素图</span> 猜动漫！",
        heroDesc: "直连 Bangumi 与 AnimeThemes 原版曲库，支持单人闯关与扫码团建",
        dailyTitle: "📅 今日每日 5 题", dailySub: "每天全站同一套 5 题，打完生成无剧透战绩卡", dailyBtn: "🚀 开始每日挑战", dailyDoneBtn: "🏆 查看今日战绩", dailyDoneBadge: "今日已完成",
        card1Title: "📖 看简介猜番", card1Desc: "智能隐去剧透与主角名，支持三档难度与 3 命生存", card1Btn: "玩简介猜番 →",
        card2Title: "🎵 听 BGM 猜番", card2Desc: "AnimeThemes 原版 90 秒 OP/ED，全平台原声盲听", card2Btn: "玩听歌猜番 →",
        cardEmojiTitle: "🧩 看 Emoji 猜番", cardEmojiDesc: "150+ 精制脑洞表情组合，揭晓附带趣味解读", cardEmojiBtn: "玩 Emoji 猜番 →",
        cardCoverTitle: "🖼️ 看像素图猜番", cardCoverDesc: "Canvas 马赛克封面渐清挑战，解锁线索逐步去码", cardCoverBtn: "玩看图猜番 →",
        card3Title: "⚡ 实时联机团建房", card3Desc: "4 合 1 混合派对 · 扫码秒进房 · 飘屏表情互动", joinCodePh: "输入房间码", joinBtn: "加入房间", createBtn: "✨ 创建联机房", createBtnAdminOnly: "🔒 仅管理员",
        invalidRoomCode: "请输入有效房间码",
        typeSynopsis: "📖 简介", typeBgm: "🎵 BGM", typeEmoji: "🧩 Emoji", typeCover: "🖼️ 看图", typeMixed: "🎲 混合",
        diffEasy: "🟢 简单", diffNormal: "🟡 普通", diffHard: "🔴 困难",
        modeEndless: "♾️ 无限", modeSurvival: "❤️ 3命",
        statScore: "⭐ 得分", statStreak: "🔥 连胜", statSolved: "✅ 答对", statBest: "🏆 最高",
        lblType: "玩法", lblDiff: "难度",
        lblMode: "作答", optChoice: "四选一", optInput: "自由输入", optChoiceParty: "四选一", optInputHard: "自由输入",
        lblPool: "题库", lblTag: "标签", optAnyTag: "不限", lblUser: "班友 ID", userPh: "如 sai", applyBtn: "应用",
        loadingQ: "加载中…", retryBtn: "换一题", inputPh: "输入番名 / 别名…", submitBtn: "提交", buzzBtn: "抢答",
        potentialPts: "+", ptsUnit: "分",
        hint1Btn: "💡 提示1 (-20)", hint2Btn: "💡 提示2 (-25)", hint3Btn: "💡 提示3 (-20)",
        coverClarity: "清晰度",
        emojiBonusLabel: "🎁 追加：", emojiDecodeLabel: "💡 解读：",
        skipBtn: "跳过", shareQBtn: "🔗 分享", nextBtn: "下一题 →", nextReadyTag: "⚡",
        bgmTitlePrefix: "🎵 ", bgmTitleSuffix: "",
        bgmPlay: "▶ 播放", bgmPause: "⏸ 暂停", bgmLoading: "⏳ 加载", bgmTapUnlock: "🔊 点我播放",
        bgmReplay: "🔁", bgmChorus: "⏩ 副歌", bgmIntro: "⏮ 前段", bgmSwitch: "🔄 换源",
        bgmReadyMsg: "点击播放", bgmPlayingMsg: "播放中", bgmChorusTag: " · 副歌", bgmPausedMsg: "已暂停", bgmEndedMsg: "片段完毕",
        bgmBufferingMsg: "缓冲中…", bgmFailMsg: "暂不可用，可换源",
        goBangumi: "↗ Bangumi", listenYtm: "↗ 原曲", historyTitle: "📚 番单",
        enterRoomTitle: "🚪 加入房间", nickLabel: "昵称", nickPh: "输入昵称", avatarLabel: "头像", enterRoomBtn: "进入房间",
        roomCodeLabel: "房间", copyInviteBtn: "🔗 链接", qrBtn: "📱 扫码", leaveRoomBtn: "退出",
        lobbyHost: "👑 房主设置", lobbyWait: "⏳ 等待房主", onlineSuffix: " 人在线",
        lblRounds: "题数", lblSeconds: "限时", startMatchBtn: "🚀 开始游戏", waitHostStart: "等待房主…",
        boardTitle: "🏅 排行", chatTitle: "💬 聊天", chatPh: "聊两句…", sendBtn: "发送",
        podiumTitle: "🏆 颁奖台", copyReportBtn: "📋 战报", rematchBtn: "🔁 再来一局",
        hostSkipBtn: "⏭️ 揭晓", hostNextBtn: "下一题 →",
        statsModalTitle: "📊 我的战绩", qrModalTitle: "📱 扫码入房",
        survivalOverTitle: "💔 挑战结束", survivalRetry: "🔥 再来一局", survivalCopy: "📋 复制战绩",
        advFilterBtn: "🎚️ 筛选", advFilterHide: "🔼 收起", resetFiltersBtn: "重置", quickThemeLabel: "快捷专场：",
        lblEra: "年代", lblFormat: "形式", lblSource: "原作", lblRegion: "地区",
        lblStudio: "制作公司", lblRating: "最低分", lblCustomTag: "自定义标签/年", customTagPh: "高达 / 2022",
        lblUserCol: "状态",
        poolLabels: {
          curated: "⭐ 管理员精选专场", popular: "🔥 全站综合题库", top: "🏆 Top 300 经典神作",
          new2024: "🆕 2024–2026 当季最新", recent: "✨ 2018+ 近年热门", golden2010: "🌟 2010–2017 黄金年代",
          classic: "📼 2000–2009 怀旧经典", retro90: "📺 1999 以前古早神作", movie: "🎬 剧场版动画电影",
          original: "💡 原创动画专场", donghua: "🐉 国创 / 国漫专场", western: "🌍 欧美动画专场",
        },
        tagLabels: {},
      },
      "zh-TW": {
        langMenuTitle: "🌐 語言", switchedMsg: "已切換繁體中文",
        siteDefaultTitle: "猜番 Pro", docTitleSuffix: " · 動漫猜番",
        navDaily: "📅 每日挑戰", navSolo: "🎮 單人闖關", navCreate: "⚡ 連線開房", navStats: "📊 戰績",
        heroPill: "✨ 4 大玩法 · 每日同題 · 即時連線",
        heroH1: "<span>看簡介 · 聽 BGM · 看 Emoji · 看像素圖</span> 猜動漫！",
        heroDesc: "直連 Bangumi 與 AnimeThemes 原版曲庫，支援單人與掃碼團建",
        dailyTitle: "📅 今日每日 5 題", dailySub: "每天全站同一套 5 題，打完生成無劇透戰績卡", dailyBtn: "🚀 開始每日挑戰", dailyDoneBtn: "🏆 查看今日戰績", dailyDoneBadge: "已完成",
        card1Title: "📖 看簡介猜番", card1Desc: "智慧屏蔽劇透與主角名，三檔難度自由切換", card1Btn: "玩簡介猜番 →",
        card2Title: "🎵 聽 BGM 猜番", card2Desc: "AnimeThemes 原版 90 秒 OP/ED，全平台原聲盲聽", card2Btn: "玩聽歌猜番 →",
        cardEmojiTitle: "🧩 看 Emoji 猜番", cardEmojiDesc: "150+ 精製腦洞表情組合，揭曉附帶趣味解讀", cardEmojiBtn: "玩 Emoji 猜番 →",
        cardCoverTitle: "🖼️ 看像素圖猜番", cardCoverDesc: "Canvas 馬賽克封面漸清挑戰，解鎖線索逐步去碼", cardCoverBtn: "玩看圖猜番 →",
        card3Title: "⚡ 即時連線團建房", card3Desc: "4 合 1 混合派對 · 掃碼秒進房 · 飄屏表情互動", joinCodePh: "輸入房間碼", joinBtn: "加入房間", createBtn: "✨ 建立連線房", createBtnAdminOnly: "🔒 僅管理員",
        invalidRoomCode: "請輸入有效房間碼",
        typeSynopsis: "📖 簡介", typeBgm: "🎵 BGM", typeEmoji: "🧩 Emoji", typeCover: "🖼️ 看圖", typeMixed: "🎲 混合",
        diffEasy: "🟢 簡單", diffNormal: "🟡 普通", diffHard: "🔴 困難",
        modeEndless: "♾️ 無限", modeSurvival: "❤️ 3命",
        statScore: "⭐ 得分", statStreak: "🔥 連勝", statSolved: "✅ 答對", statBest: "🏆 最高",
        lblType: "玩法", lblDiff: "難度",
        lblMode: "作答", optChoice: "四選一", optInput: "自由輸入", optChoiceParty: "四選一", optInputHard: "自由輸入",
        lblPool: "題庫", lblTag: "標籤", optAnyTag: "不限", lblUser: "班友 ID", userPh: "如 sai", applyBtn: "套用",
        loadingQ: "載入中…", retryBtn: "換一題", inputPh: "輸入番名 / 別名…", submitBtn: "提交", buzzBtn: "搶答",
        potentialPts: "+", ptsUnit: "分",
        hint1Btn: "💡 提示1 (-20)", hint2Btn: "💡 提示2 (-25)", hint3Btn: "💡 提示3 (-20)",
        coverClarity: "清晰度",
        emojiBonusLabel: "🎁 追加：", emojiDecodeLabel: "💡 解讀：",
        skipBtn: "跳過", shareQBtn: "🔗 分享", nextBtn: "下一題 →", nextReadyTag: "⚡",
        bgmTitlePrefix: "🎵 ", bgmTitleSuffix: "",
        bgmPlay: "▶ 播放", bgmPause: "⏸ 暫停", bgmLoading: "⏳ 載入", bgmTapUnlock: "🔊 點我播放",
        bgmReplay: "🔁", bgmChorus: "⏩ 副歌", bgmIntro: "⏮ 前段", bgmSwitch: "🔄 換源",
        bgmReadyMsg: "點擊播放", bgmPlayingMsg: "播放中", bgmChorusTag: " · 副歌", bgmPausedMsg: "已暫停", bgmEndedMsg: "片段完畢",
        bgmBufferingMsg: "緩衝中…", bgmFailMsg: "暫不可用，可換源",
        goBangumi: "↗ Bangumi", listenYtm: "↗ 原曲", historyTitle: "📚 番單",
        enterRoomTitle: "🚪 加入房間", nickLabel: "暱稱", nickPh: "輸入暱稱", avatarLabel: "頭像", enterRoomBtn: "進入房間",
        roomCodeLabel: "房間", copyInviteBtn: "🔗 連結", qrBtn: "📱 掃碼", leaveRoomBtn: "退出",
        lobbyHost: "👑 房主設定", lobbyWait: "⏳ 等待房主", onlineSuffix: " 人在線",
        lblRounds: "題數", lblSeconds: "限時", startMatchBtn: "🚀 開始遊戲", waitHostStart: "等待房主…",
        boardTitle: "🏅 排行", chatTitle: "💬 聊天", chatPh: "聊兩句…", sendBtn: "發送",
        podiumTitle: "🏆 頒獎台", copyReportBtn: "📋 戰報", rematchBtn: "🔁 再來一局",
        hostSkipBtn: "⏭️ 揭曉", hostNextBtn: "下一題 →",
        statsModalTitle: "📊 我的戰績", qrModalTitle: "📱 掃碼入房",
        survivalOverTitle: "💔 挑戰結束", survivalRetry: "🔥 再來一局", survivalCopy: "📋 複製戰績",
        advFilterBtn: "🎚️ 篩選", advFilterHide: "🔼 收起", resetFiltersBtn: "重設", quickThemeLabel: "快捷專場：",
        lblEra: "年代", lblFormat: "形式", lblSource: "原作", lblRegion: "地區",
        lblStudio: "製作公司", lblRating: "最低分", lblCustomTag: "自訂標籤/年", customTagPh: "高達 / 2022",
        lblUserCol: "狀態",
        poolLabels: {
          curated: "⭐ 管理員精選專場", popular: "🔥 全站綜合題庫", top: "🏆 Top 300 經典神作",
          new2024: "🆕 2024–2026 當季最新", recent: "✨ 2018+ 近年熱門", golden2010: "🌟 2010–2017 黃金年代",
          classic: "📼 2000–2009 懷舊經典", retro90: "📺 1999 以前古早神作", movie: "🎬 劇場版動畫電影",
          original: "💡 原創動畫專場", donghua: "🐉 國創 / 國漫專場", western: "🌍 歐美動畫專場",
        },
        tagLabels: {},
      },
      "en": {
        langMenuTitle: "🌐 Language", switchedMsg: "English",
        siteDefaultTitle: "Anime Quiz Pro", docTitleSuffix: "",
        navDaily: "📅 Daily 5", navSolo: "🎮 Solo", navCreate: "⚡ Party Room", navStats: "📊 Stats",
        heroPill: "✨ 4 Modes · Daily 5 · Live Party",
        heroH1: "Guess Anime by <span>Plot · BGM · Emoji · Pixels</span>!",
        heroDesc: "Powered by Bangumi & AnimeThemes original OP/ED — solo or QR party.",
        dailyTitle: "📅 Daily 5 Challenge", dailySub: "Same 5 mixed rounds worldwide each day with a spoiler-free share card.", dailyBtn: "🚀 Play Daily 5", dailyDoneBtn: "🏆 Today's Score", dailyDoneBadge: "Done",
        card1Title: "📖 Plot Synopsis", card1Desc: "Spoiler-free plot clues across 3 difficulties & 3-Life Survival.", card1Btn: "Play Plot →",
        card2Title: "🎵 Blind BGM", card2Desc: "Original 90s TV OP/ED from AnimeThemes with live visualizer.", card2Btn: "Play BGM →",
        cardEmojiTitle: "🧩 Emoji Riddles", cardEmojiDesc: "150+ hand-crafted anime emoji combos with fun reveal decodes.", cardEmojiBtn: "Play Emoji →",
        cardCoverTitle: "🖼️ Pixel Cover", cardCoverDesc: "Canvas mosaic posters that progressively clear with each hint.", cardCoverBtn: "Play Pixels →",
        card3Title: "⚡ Multiplayer Party Room", card3Desc: "4-in-1 Mixed Party · QR Instant Join · Live Emoji Reactions", joinCodePh: "Room code", joinBtn: "Join", createBtn: "✨ Create Room", createBtnAdminOnly: "🔒 Admin Only",
        invalidRoomCode: "Invalid code",
        typeSynopsis: "📖 Plot", typeBgm: "🎵 BGM", typeEmoji: "🧩 Emoji", typeCover: "🖼️ Cover", typeMixed: "🎲 Mixed",
        diffEasy: "🟢 Easy", diffNormal: "🟡 Normal", diffHard: "🔴 Hard",
        modeEndless: "♾️ Endless", modeSurvival: "❤️ 3-Life",
        statScore: "⭐ Score", statStreak: "🔥 Streak", statSolved: "✅ Correct", statBest: "🏆 Best",
        lblType: "Game", lblDiff: "Level",
        lblMode: "Mode", optChoice: "4 Choices", optInput: "Type", optChoiceParty: "4 Choices", optInputHard: "Type",
        lblPool: "Pool", lblTag: "Tag", optAnyTag: "Any", lblUser: "User", userPh: "sai", applyBtn: "Apply",
        loadingQ: "Loading…", retryBtn: "Retry", inputPh: "Anime title…", submitBtn: "Submit", buzzBtn: "Buzz",
        potentialPts: "+", ptsUnit: " pts",
        hint1Btn: "💡 Hint 1 (-20)", hint2Btn: "💡 Hint 2 (-25)", hint3Btn: "💡 Hint 3 (-20)",
        coverClarity: "Clarity",
        emojiBonusLabel: "🎁 Bonus:", emojiDecodeLabel: "💡 Meaning:",
        skipBtn: "Skip", shareQBtn: "🔗 Share", nextBtn: "Next →", nextReadyTag: "⚡",
        bgmTitlePrefix: "🎵 ", bgmTitleSuffix: "",
        bgmPlay: "▶ Play", bgmPause: "⏸ Pause", bgmLoading: "⏳ Loading", bgmTapUnlock: "🔊 Tap to Play",
        bgmReplay: "🔁", bgmChorus: "⏩ Chorus", bgmIntro: "⏮ Intro", bgmSwitch: "🔄 Source",
        bgmReadyMsg: "Tap Play", bgmPlayingMsg: "Playing", bgmChorusTag: " · Chorus", bgmPausedMsg: "Paused", bgmEndedMsg: "Clip ended",
        bgmBufferingMsg: "Buffering…", bgmFailMsg: "Unavailable · Switch",
        goBangumi: "↗ Bangumi", listenYtm: "↗ Track", historyTitle: "📚 History",
        enterRoomTitle: "🚪 Join Room", nickLabel: "Nickname", nickPh: "Your name", avatarLabel: "Avatar", enterRoomBtn: "Enter",
        roomCodeLabel: "Room", copyInviteBtn: "🔗 Link", qrBtn: "📱 QR", leaveRoomBtn: "Leave",
        lobbyHost: "👑 Host", lobbyWait: "⏳ Waiting", onlineSuffix: " online",
        lblRounds: "Rounds", lblSeconds: "Time", startMatchBtn: "🚀 Start", waitHostStart: "Waiting…",
        boardTitle: "🏅 Scores", chatTitle: "💬 Chat", chatPh: "Say hi…", sendBtn: "Send",
        podiumTitle: "🏆 Podium", copyReportBtn: "📋 Copy", rematchBtn: "🔁 Rematch",
        hostSkipBtn: "⏭️ Reveal", hostNextBtn: "Next →",
        statsModalTitle: "📊 Stats", qrModalTitle: "📱 Scan QR",
        survivalOverTitle: "💔 Game Over", survivalRetry: "🔥 Retry", survivalCopy: "📋 Copy",
        advFilterBtn: "🎚️ Filters", advFilterHide: "🔼 Hide", resetFiltersBtn: "Reset", quickThemeLabel: "Quick:",
        lblEra: "Era", lblFormat: "Format", lblSource: "Source", lblRegion: "Region",
        lblStudio: "Studio", lblRating: "Score", lblCustomTag: "Tag / Year", customTagPh: "高达 / 2022",
        lblUserCol: "List",
        poolLabels: {
          curated: "⭐ Admin Curated", popular: "🔥 All-Time Popular", top: "🏆 Top 300 Classics",
          new2024: "🆕 2024–2026 New", recent: "✨ 2018+ Modern Hits", golden2010: "🌟 2010–2017 Golden Era",
          classic: "📼 2000–2009 Classics", retro90: "📺 Pre-1999 Retro", movie: "🎬 Anime Movies",
          original: "💡 Original Anime", donghua: "🐉 Donghua (CN)", western: "🌍 Western Animation",
        },
        tagLabels: {
          "科幻": "Sci-Fi", "悬疑": "Mystery", "恋爱": "Romance", "搞笑": "Comedy", "校园": "School",
          "奇幻": "Fantasy", "治愈": "Healing", "战斗": "Action", "日常": "Slice of Life", "催泪": "Drama",
          "青春": "Youth", "原创": "Original", "热血": "Shonen / Hype", "异世界": "Isekai", "冒险": "Adventure",
          "推理": "Detective", "音乐": "Music", "乐队": "Band", "偶像": "Idol", "运动": "Sports",
          "机战": "Mecha", "百合": "Yuri", "后宫": "Harem", "纯爱": "Pure Romance", "美食": "Gourmet",
          "职场": "Workplace", "历史": "Historical", "黑暗": "Dark", "猎奇": "Thriller", "赛博朋克": "Cyberpunk",
          "萌": "Moe", "泡面番": "Shorts",
        },
      },
      "ja": {
        langMenuTitle: "🌐 言語", switchedMsg: "日本語",
        siteDefaultTitle: "アニメクイズ Pro", docTitleSuffix: "",
        navDaily: "📅 デイリー5", navSolo: "🎮 ソロ", navCreate: "⚡ 対戦ルーム", navStats: "📊 戦績",
        heroPill: "✨ 4つのモード · 毎日共通5問 · オンライン対戦",
        heroH1: "<span>あらすじ · BGM · 絵文字 · 表紙</span> でアニメ当て！",
        heroDesc: "Bangumi＆AnimeThemes原曲対応、ソロでもQR参加の対戦でも楽しめる",
        dailyTitle: "📅 今日のデイリー5問", dailySub: "毎日全員共通の5問に挑戦して戦績カードをシェア", dailyBtn: "🚀 今日の5問へ", dailyDoneBtn: "🏆 今日の結果", dailyDoneBadge: "クリア",
        card1Title: "📖 あらすじクイズ", card1Desc: "ネタバレ自動マスク＆3段階難易度、3ライフ挑戦対応", card1Btn: "あらすじで遊ぶ →",
        card2Title: "🎵 BGM イントロ当て", card2Desc: "AnimeThemes 原曲90秒OP/ED＆リアルタイム波形", card2Btn: "BGMで遊ぶ →",
        cardEmojiTitle: "🧩 絵文字クイズ", cardEmojiDesc: "150作品以上の厳選絵文字パズル＆楽しい解説付き", cardEmojiBtn: "絵文字で遊ぶ →",
        cardCoverTitle: "🖼️ モザイク表紙", cardCoverDesc: "ヒント解放で徐々に鮮明になるピクセル表紙当て", cardCoverBtn: "モザイクで遊ぶ →",
        card3Title: "⚡ リアルタイム対戦ルーム", card3Desc: "4種ミックス · QR参加 · リアルタイム絵文字リアクション", joinCodePh: "ルームコード", joinBtn: "参加", createBtn: "✨ 部屋を作る", createBtnAdminOnly: "🔒 管理者限定",
        invalidRoomCode: "コードを入力",
        typeSynopsis: "📖 あらすじ", typeBgm: "🎵 BGM", typeEmoji: "🧩 絵文字", typeCover: "🖼️ 表紙", typeMixed: "🎲 混合",
        diffEasy: "🟢 初級", diffNormal: "🟡 中級", diffHard: "🔴 上級",
        modeEndless: "♾️ 無限", modeSurvival: "❤️ 3ライフ",
        statScore: "⭐ スコア", statStreak: "🔥 連勝", statSolved: "✅ 正解", statBest: "🏆 最高",
        lblType: "出題", lblDiff: "難易度",
        lblMode: "回答", optChoice: "4択", optInput: "入力", optChoiceParty: "4択", optInputHard: "入力",
        lblPool: "プール", lblTag: "タグ", optAnyTag: "すべて", lblUser: "ID", userPh: "sai", applyBtn: "適用",
        loadingQ: "読込中…", retryBtn: "別の問題", inputPh: "タイトルを入力…", submitBtn: "回答", buzzBtn: "早押し",
        potentialPts: "+", ptsUnit: "点",
        hint1Btn: "💡 ヒント1 (-20)", hint2Btn: "💡 ヒント2 (-25)", hint3Btn: "💡 ヒント3 (-20)",
        coverClarity: "鮮明度",
        emojiBonusLabel: "🎁 追加：", emojiDecodeLabel: "💡 解説：",
        skipBtn: "スキップ", shareQBtn: "🔗 シェア", nextBtn: "次へ →", nextReadyTag: "⚡",
        bgmTitlePrefix: "🎵 ", bgmTitleSuffix: "",
        bgmPlay: "▶ 再生", bgmPause: "⏸ 停止", bgmLoading: "⏳ 読込", bgmTapUnlock: "🔊 タップ再生",
        bgmReplay: "🔁", bgmChorus: "⏩ サビ", bgmIntro: "⏮ 最初", bgmSwitch: "🔄 切替",
        bgmReadyMsg: "再生を押す", bgmPlayingMsg: "再生中", bgmChorusTag: " · サビ", bgmPausedMsg: "停止中", bgmEndedMsg: "再生終了",
        bgmBufferingMsg: "読込中…", bgmFailMsg: "切替か次へ",
        goBangumi: "↗ Bangumi", listenYtm: "↗ 音源", historyTitle: "📚 履歴",
        enterRoomTitle: "🚪 ルーム参加", nickLabel: "名前", nickPh: "名前を入力", avatarLabel: "アイコン", enterRoomBtn: "入室",
        roomCodeLabel: "部屋", copyInviteBtn: "🔗 コピー", qrBtn: "📱 QR", leaveRoomBtn: "退出",
        lobbyHost: "👑 ホスト", lobbyWait: "⏳ 待機中", onlineSuffix: " 人",
        lblRounds: "問題数", lblSeconds: "時間", startMatchBtn: "🚀 開始", waitHostStart: "待機中…",
        boardTitle: "🏅 順位", chatTitle: "💬 チャット", chatPh: "メッセージ…", sendBtn: "送信",
        podiumTitle: "🏆 結果", copyReportBtn: "📋 コピー", rematchBtn: "🔁 もう一戦",
        hostSkipBtn: "⏭️ 正解", hostNextBtn: "次へ →",
        statsModalTitle: "📊 戦績", qrModalTitle: "📱 QR参加",
        survivalOverTitle: "💔 終了", survivalRetry: "🔥 再挑戦", survivalCopy: "📋 コピー",
        advFilterBtn: "🎚️ 絞込", advFilterHide: "🔼 閉じる", resetFiltersBtn: "リセット", quickThemeLabel: "特集：",
        lblEra: "年代", lblFormat: "形式", lblSource: "原作", lblRegion: "地域",
        lblStudio: "制作", lblRating: "評価", lblCustomTag: "タグ / 年", customTagPh: "高达 / 2022",
        lblUserCol: "リスト",
        poolLabels: {
          curated: "⭐ 管理者厳選", popular: "🔥 人気総合", top: "🏆 名作 Top 300",
          new2024: "🆕 2024–2026 最新", recent: "✨ 2018年以降", golden2010: "🌟 2010–2017 黄金期",
          classic: "📼 2000–2009 名作", retro90: "📺 1999年以前", movie: "🎬 劇場版アニメ",
          original: "💡 オリジナルアニメ", donghua: "🐉 中国アニメ", western: "🌍 海外アニメ",
        },
        tagLabels: {
          "科幻": "SF", "悬疑": "サスペンス", "恋爱": "恋愛", "搞笑": "コメディ", "校园": "学園",
          "奇幻": "ファンタジー", "治愈": "日常・癒し", "战斗": "バトル", "日常": "日常", "催泪": "感動",
          "青春": "青春", "原创": "オリジナル", "热血": "熱血", "异世界": "異世界", "冒险": "冒険",
          "推理": "推理", "音乐": "音楽", "乐队": "バンド", "偶像": "アイドル", "运动": "スポーツ",
          "机战": "ロボット", "百合": "百合", "后宫": "ハーレム", "纯爱": "純愛", "美食": "グルメ",
          "职场": "お仕事", "历史": "歴史", "黑暗": "ダーク", "猎奇": "サイコ", "赛博朋克": "サイバーパンク",
          "萌": "萌え", "泡面番": "ショート",
        },
      },
      "es": {
        langMenuTitle: "🌐 Idioma", switchedMsg: "Español",
        siteDefaultTitle: "Anime Quiz Pro", docTitleSuffix: "",
        navDaily: "📅 Diario 5", navSolo: "🎮 Solo", navCreate: "⚡ Sala", navStats: "📊 Stats",
        heroPill: "✨ 4 Modos · Reto Diario · Multijugador",
        heroH1: "¡Adivina por <span>Sinopsis · BGM · Emoji · Píxeles</span>!",
        heroDesc: "Con Bangumi y OP/ED originales de AnimeThemes, solo o con amigos.",
        dailyTitle: "📅 Reto Diario 5", dailySub: "Las mismas 5 preguntas cada día con tarjeta de resultados sin spoilers.", dailyBtn: "🚀 Jugar Diario", dailyDoneBtn: "🏆 Ver Resultado", dailyDoneBadge: "Hecho",
        card1Title: "📖 Sinopsis", card1Desc: "Sin spoilers en 3 dificultades y modo Supervivencia.", card1Btn: "Jugar Sinopsis →",
        card2Title: "🎵 Audio BGM", card2Desc: "OP/ED originales de 90s con visualizador de espectro.", card2Btn: "Jugar BGM →",
        cardEmojiTitle: "🧩 Quiz Emoji", cardEmojiDesc: "+150 acertijos curados con explicación al revelar.", cardEmojiBtn: "Jugar Emoji →",
        cardCoverTitle: "🖼️ Portada Pixelada", cardCoverDesc: "Mosaico Canvas que se aclara con cada pista.", cardCoverBtn: "Jugar Portadas →",
        card3Title: "⚡ Sala Multijugador", card3Desc: "4 modos mixtos · Acceso QR · Reacciones en vivo", joinCodePh: "Código", joinBtn: "Entrar", createBtn: "✨ Crear Sala", createBtnAdminOnly: "🔒 Solo Admin",
        invalidRoomCode: "Código inválido",
        typeSynopsis: "📖 Sinopsis", typeBgm: "🎵 BGM", typeEmoji: "🧩 Emoji", typeCover: "🖼️ Portada", typeMixed: "🎲 Mixto",
        diffEasy: "🟢 Fácil", diffNormal: "🟡 Normal", diffHard: "🔴 Difícil",
        modeEndless: "♾️ Infinito", modeSurvival: "❤️ 3 Vidas",
        statScore: "⭐ Puntos", statStreak: "🔥 Racha", statSolved: "✅ Aciertos", statBest: "🏆 Récord",
        lblType: "Juego", lblDiff: "Nivel",
        lblMode: "Modo", optChoice: "4 Opciones", optInput: "Escribir", optChoiceParty: "4 Opciones", optInputHard: "Escribir",
        lblPool: "Catálogo", lblTag: "Tag", optAnyTag: "Todos", lblUser: "Usuario", userPh: "sai", applyBtn: "Aplicar",
        loadingQ: "Cargando…", retryBtn: "Otra", inputPh: "Título del anime…", submitBtn: "Enviar", buzzBtn: "Responder",
        potentialPts: "+", ptsUnit: " pts",
        hint1Btn: "💡 Pista 1 (-20)", hint2Btn: "💡 Pista 2 (-25)", hint3Btn: "💡 Pista 3 (-20)",
        coverClarity: "Nitidez",
        emojiBonusLabel: "🎁 Extra:", emojiDecodeLabel: "💡 Significado:",
        skipBtn: "Saltar", shareQBtn: "🔗 Compartir", nextBtn: "Siguiente →", nextReadyTag: "⚡",
        bgmTitlePrefix: "🎵 ", bgmTitleSuffix: "",
        bgmPlay: "▶ Play", bgmPause: "⏸ Pausa", bgmLoading: "⏳ Carga", bgmTapUnlock: "🔊 Toca",
        bgmReplay: "🔁", bgmChorus: "⏩ Coro", bgmIntro: "⏮ Inicio", bgmSwitch: "🔄 Fuente",
        bgmReadyMsg: "Pulsa Play", bgmPlayingMsg: "Sonando", bgmChorusTag: " · Coro", bgmPausedMsg: "En pausa", bgmEndedMsg: "Fin del clip",
        bgmBufferingMsg: "Cargando…", bgmFailMsg: "Cambia fuente",
        goBangumi: "↗ Bangumi", listenYtm: "↗ Fuente", historyTitle: "📚 Historial",
        enterRoomTitle: "🚪 Entrar", nickLabel: "Apodo", nickPh: "Tu nombre", avatarLabel: "Avatar", enterRoomBtn: "Entrar",
        roomCodeLabel: "Sala", copyInviteBtn: "🔗 Enlace", qrBtn: "📱 QR", leaveRoomBtn: "Salir",
        lobbyHost: "👑 Anfitrión", lobbyWait: "⏳ Esperando", onlineSuffix: " en línea",
        lblRounds: "Rondas", lblSeconds: "Tiempo", startMatchBtn: "🚀 Empezar", waitHostStart: "Esperando…",
        boardTitle: "🏅 Podio", chatTitle: "💬 Chat", chatPh: "Mensaje…", sendBtn: "Enviar",
        podiumTitle: "🏆 Final", copyReportBtn: "📋 Copiar", rematchBtn: "🔁 Revancha",
        hostSkipBtn: "⏭️ Revelar", hostNextBtn: "Siguiente →",
        statsModalTitle: "📊 Stats", qrModalTitle: "📱 QR",
        survivalOverTitle: "💔 Fin", survivalRetry: "🔥 Reintentar", survivalCopy: "📋 Copiar",
        advFilterBtn: "🎚️ Filtros", advFilterHide: "🔼 Ocultar", resetFiltersBtn: "Reiniciar", quickThemeLabel: "Rápido:",
        lblEra: "Década", lblFormat: "Formato", lblSource: "Origen", lblRegion: "Región",
        lblStudio: "Estudio", lblRating: "Nota", lblCustomTag: "Tag / Año", customTagPh: "高达 / 2022",
        lblUserCol: "Lista",
        poolLabels: {
          curated: "⭐ Selección Admin", popular: "🔥 Populares", top: "🏆 Top 300",
          new2024: "🆕 2024–2026 Nuevos", recent: "✨ 2018+", golden2010: "🌟 2010–2017",
          classic: "📼 2000–2009", retro90: "📺 Clásicos (<1999)", movie: "🎬 Películas",
          original: "💡 Originales", donghua: "🐉 Donghua (CN)", western: "🌍 Occidentales",
        },
        tagLabels: {
          "科幻": "Sci-Fi", "悬疑": "Misterio", "恋爱": "Romance", "搞笑": "Comedia", "校园": "Escolar",
          "奇幻": "Fantasía", "治愈": "Relajante", "战斗": "Acción", "日常": "Recuentos", "催泪": "Drama",
          "青春": "Juventud", "原创": "Original", "热血": "Shonen", "异世界": "Isekai", "冒险": "Aventura",
          "推理": "Detective", "音乐": "Música", "乐队": "Bandas", "偶像": "Idols", "运动": "Deportes",
          "机战": "Mecha", "百合": "Yuri", "后宫": "Harem", "纯爱": "Romance Puro", "美食": "Cocina",
          "职场": "Trabajo", "历史": "Histórico", "黑暗": "Oscuro", "猎奇": "Suspense", "赛博朋克": "Cyberpunk",
          "萌": "Moe", "泡面番": "Cortos",
        },
      },
    };

    let currentLang = "zh-CN";
    function t(key) { return (I18N[currentLang] && I18N[currentLang][key] !== undefined) ? I18N[currentLang][key] : (I18N["zh-CN"][key] || key); }
    function getPoolLabel(poolObj) {
      const base = (I18N[currentLang] && I18N[currentLang].poolLabels && I18N[currentLang].poolLabels[poolObj.id]) || poolObj.label;
      if (poolObj.id === "curated") {
        const m = String(poolObj.label || "").match(/（(\\d+)部）/);
        if (m) return base + " (" + m[1] + ")";
      }
      return base;
    }
    function getTagLabel(tag) { return (I18N[currentLang] && I18N[currentLang].tagLabels && I18N[currentLang].tagLabels[tag]) || tag; }
    function getChoicePrimary(c) { return (currentLang === "ja" && c.originalTitle) ? c.originalTitle : (c.title || c.originalTitle || ""); }
    function getChoiceSecondary(c) {
      if (currentLang === "ja" && c.originalTitle && c.title && c.title !== c.originalTitle) return c.title;
      return (c.originalTitle && c.originalTitle !== c.title) ? c.originalTitle : "";
    }
    function getTypeMeta() {
      return {
        synopsis: { label: t("typeSynopsis"), badge: "tag-blue" },
        bgm:      { label: t("typeBgm"), badge: "tag-purple" },
        emoji:    { label: t("typeEmoji"), badge: "tag-green" },
        cover:    { label: t("typeCover"), badge: "tag-teal" },
        mixed:    { label: t("typeMixed"), badge: "tag-gold" },
      };
    }
    function getDiffMeta() {
      return {
        easy:   { shortLabel: t("diffEasy"), badgeCls: "tag-green", mult: 1.0 },
        normal: { shortLabel: t("diffNormal"), badgeCls: "tag-gold", mult: 1.25 },
        hard:   { shortLabel: t("diffHard"), badgeCls: "tag-pink", mult: 1.5 },
      };
    }

    // --- Theme Toggle (Light / Dark) ---
    let currentTheme = localStorage.getItem("bgm_v2_theme") || "light";
    function applyTheme(theme) {
      currentTheme = theme === "dark" ? "dark" : "light";
      document.documentElement.dataset.theme = currentTheme;
      localStorage.setItem("bgm_v2_theme", currentTheme);
      const btn = document.getElementById("themeToggleBtn");
      if (btn) btn.textContent = currentTheme === "dark" ? "☀️" : "🌙";
    }
    applyTheme(currentTheme);

    // --- Confetti Engine ---
    const Confetti = {
      canvas: document.getElementById("confettiCanvas"),
      particles: [], raf: null,
      burst: function(count) {
        const c = Confetti.canvas; if (!c) return;
        c.width = window.innerWidth; c.height = window.innerHeight;
        const colors = ["#F06478","#F59E0B","#10B981","#3B82F6","#8B5CF6","#EC4899","#2DD4BF"];
        const n = count || 44;
        for (let i = 0; i < n; i++) {
          const angle = (Math.PI * 1.15) + Math.random() * (Math.PI * 0.7);
          const speed = 5 + Math.random() * 9;
          Confetti.particles.push({
            x: window.innerWidth * (0.25 + Math.random() * 0.5),
            y: window.innerHeight * 0.55,
            vx: Math.cos(angle) * speed + (Math.random() - 0.5) * 6,
            vy: Math.sin(angle) * speed - Math.random() * 5,
            size: 6 + Math.random() * 6,
            rot: Math.random() * 6.28, vrot: (Math.random() - 0.5) * 0.25,
            color: colors[i % colors.length], life: 1,
          });
        }
        if (!Confetti.raf) Confetti.loop();
      },
      loop: function() {
        const c = Confetti.canvas; if (!c) return;
        const ctx = c.getContext("2d");
        ctx.clearRect(0, 0, c.width, c.height);
        for (let i = Confetti.particles.length - 1; i >= 0; i--) {
          const p = Confetti.particles[i];
          p.x += p.vx; p.y += p.vy; p.vy += 0.32; p.rot += p.vrot; p.life -= 0.016;
          if (p.life <= 0 || p.y > c.height + 20) { Confetti.particles.splice(i, 1); continue; }
          ctx.save(); ctx.globalAlpha = Math.max(0, p.life);
          ctx.translate(p.x, p.y); ctx.rotate(p.rot);
          ctx.fillStyle = p.color; ctx.fillRect(-p.size / 2, -p.size / 3, p.size, p.size * 0.65);
          ctx.restore();
        }
        if (Confetti.particles.length > 0) Confetti.raf = requestAnimationFrame(Confetti.loop);
        else { ctx.clearRect(0, 0, c.width, c.height); Confetti.raf = null; }
      },
    };

    // --- Floating Multiplayer Reaction Bubble ---
    function spawnFloatingReaction(emoji, senderName) {
      const layer = document.getElementById("reactionLayer");
      if (!layer) return;
      const el = document.createElement("div");
      el.className = "float-react";
      el.style.left = (12 + Math.random() * 72) + "%";
      el.innerHTML = '<span style="font-size:22px;">' + esc(emoji) + '</span>' + (senderName ? '<span style="font-size:12px;opacity:0.85;">' + esc(senderName) + '</span>' : '');
      layer.appendChild(el);
      setTimeout(function() { el.remove(); }, 2350);
    }

    // --- Pure Embedded ISO/IEC 18004 Byte-Mode QR SVG Generator (Zero external network calls!) ---
    const MiniQR = (function() {
      const EXP = new Uint8Array(512), LOG = new Uint8Array(256);
      let x = 1;
      for (let i = 0; i < 255; i++) { EXP[i] = x; LOG[x] = i; x <<= 1; if (x & 256) x ^= 0x11d; }
      for (let i = 255; i < 512; i++) EXP[i] = EXP[i - 255];
      function rsPoly(deg) {
        let p = [1];
        for (let i = 0; i < deg; i++) {
          const next = new Array(p.length + 1).fill(0);
          for (let j = 0; j < p.length; j++) {
            next[j] ^= p[j];
            next[j + 1] ^= p[j] ? EXP[LOG[p[j]] + i] : 0;
          }
          p = next;
        }
        return p;
      }
      function rsRemainder(data, ecLen) {
        const gen = rsPoly(ecLen);
        const res = new Uint8Array(data.length + ecLen);
        res.set(data, 0);
        for (let i = 0; i < data.length; i++) {
          const coef = res[i];
          if (coef !== 0) {
            const lc = LOG[coef];
            for (let j = 0; j < gen.length; j++) if (gen[j] !== 0) res[i + j] ^= EXP[LOG[gen[j]] + lc];
          }
        }
        return res.slice(data.length);
      }
      // Version 1..6 Level L specs: [size, totalDataCodewords, ecPerBlock, numBlocks, alignPos[]]
      const SPECS = [
        null,
        [21, 19, 7, 1, []],
        [25, 34, 10, 1, [18]],
        [29, 55, 15, 1, [22]],
        [33, 80, 20, 1, [26]],
        [37, 108, 26, 1, [30]],
        [41, 136, 18, 2, [34]],
      ];
      function makeSvg(text) {
        const bytes = new TextEncoder().encode(String(text || ""));
        let ver = 1;
        while (ver <= 6 && bytes.length + 2 > SPECS[ver][1]) ver++;
        if (ver > 6) return "";
        const [size, dataCap, ecPer, blocks, aligns] = SPECS[ver];
        const bits = [];
        function pushBits(v, n) { for (let i = n - 1; i >= 0; i--) bits.push((v >>> i) & 1); }
        pushBits(0b0100, 4); pushBits(bytes.length, 8);
        for (let i = 0; i < bytes.length; i++) pushBits(bytes[i], 8);
        pushBits(0, Math.min(4, dataCap * 8 - bits.length));
        while (bits.length % 8 !== 0) bits.push(0);
        const data = [];
        for (let i = 0; i < bits.length; i += 8) {
          let b = 0; for (let j = 0; j < 8; j++) b = (b << 1) | bits[i + j]; data.push(b);
        }
        const pads = [0xec, 0x11];
        for (let p = 0; data.length < dataCap; p++) data.push(pads[p & 1]);

        const blockSize = dataCap / blocks;
        const dBlocks = [], eBlocks = [];
        for (let b = 0; b < blocks; b++) {
          const slice = data.slice(b * blockSize, (b + 1) * blockSize);
          dBlocks.push(slice); eBlocks.push(Array.from(rsRemainder(slice, ecPer)));
        }
        const codewords = [];
        for (let i = 0; i < blockSize; i++) for (let b = 0; b < blocks; b++) codewords.push(dBlocks[b][i]);
        for (let i = 0; i < ecPer; i++) for (let b = 0; b < blocks; b++) codewords.push(eBlocks[b][i]);

        const m = Array.from({ length: size }, function() { return new Int8Array(size); }); // 0=unset, 1=white, 2=black
        const fn = Array.from({ length: size }, function() { return new Uint8Array(size); });
        function setF(r, c, dark) { if (r >= 0 && r < size && c >= 0 && c < size) { m[r][c] = dark ? 2 : 1; fn[r][c] = 1; } }
        function drawFinder(r0, c0) {
          for (let r = -1; r <= 7; r++) for (let c = -1; c <= 7; c++) {
            const dark = (r >= 0 && r <= 6 && c >= 0 && c <= 6) && (r === 0 || r === 6 || c === 0 || c === 6 || (r >= 2 && r <= 4 && c >= 2 && c <= 4));
            setF(r0 + r, c0 + c, dark);
          }
        }
        drawFinder(0, 0); drawFinder(0, size - 7); drawFinder(size - 7, 0);
        for (let i = 8; i < size - 8; i++) { setF(6, i, i % 2 === 0); setF(i, 6, i % 2 === 0); }
        for (let a = 0; a < aligns.length; a++) {
          const pos = aligns[a];
          for (let r = -2; r <= 2; r++) for (let c = -2; c <= 2; c++) {
            setF(pos + r, pos + c, Math.max(Math.abs(r), Math.abs(c)) !== 1);
          }
        }
        setF(size - 8, 8, true);
        // Reserve format areas
        for (let i = 0; i < 9; i++) { if (!fn[8][i]) fn[8][i] = 1; if (!fn[i][8]) fn[i][8] = 1; }
        for (let i = size - 8; i < size; i++) { fn[8][i] = 1; fn[i][8] = 1; }

        let bitIdx = 0;
        const totalBits = codewords.length * 8;
        for (let right = size - 1; right >= 1; right -= 2) {
          if (right === 6) right = 5;
          const upward = ((right + 1) & 2) === 0;
          for (let v = 0; v < size; v++) {
            const r = upward ? size - 1 - v : v;
            for (let j = 0; j < 2; j++) {
              const c = right - j;
              if (fn[r][c]) continue;
              let bit = 0;
              if (bitIdx < totalBits) { bit = (codewords[bitIdx >>> 3] >>> (7 - (bitIdx & 7))) & 1; bitIdx++; }
              // Mask pattern 0: (r + c) % 2 === 0
              const masked = ((r + c) % 2 === 0) ? (bit ^ 1) : bit;
              m[r][c] = masked ? 2 : 1;
            }
          }
        }
        // Format info for EC Level L (01) + Mask 0 (000) -> 01000 -> BCH+XOR = 0x77C4 (15 bits: 111011111000100)
        const fmt = 0x77c4;
        const fmtCoords1 = [[8,0],[8,1],[8,2],[8,3],[8,4],[8,5],[8,7],[8,8],[7,8],[5,8],[4,8],[3,8],[2,8],[1,8],[0,8]];
        const fmtCoords2 = [[size-1,8],[size-2,8],[size-3,8],[size-4,8],[size-5,8],[size-6,8],[size-7,8],[8,size-8],[8,size-7],[8,size-6],[8,size-5],[8,size-4],[8,size-3],[8,size-2],[8,size-1]];
        for (let i = 0; i < 15; i++) {
          const dark = ((fmt >>> (14 - i)) & 1) === 1;
          m[fmtCoords1[i][0]][fmtCoords1[i][1]] = dark ? 2 : 1;
          m[fmtCoords2[i][0]][fmtCoords2[i][1]] = dark ? 2 : 1;
        }
        let paths = "";
        for (let r = 0; r < size; r++) {
          for (let c = 0; c < size; c++) {
            if (m[r][c] === 2) paths += "M" + (c + 2) + "," + (r + 2) + "h1v1h-1z";
          }
        }
        const vb = size + 4;
        return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + vb + ' ' + vb + '" style="width:220px;height:220px;display:block;margin:0 auto;border-radius:12px;border:2.5px solid #1C1924;background:#fff;"><rect width="' + vb + '" height="' + vb + '" fill="#fff"/><path d="' + paths + '" fill="#1C1924"/></svg>';
      }
      return { makeSvg: makeSvg };
    })();

    // --- Sound FX ---
    let soundEnabled = localStorage.getItem("bgm_v2_sound") !== "0";
    let audioCtx = null;
    function playTone(freqs, duration, type, gainVal) {
      if (!soundEnabled) return;
      try {
        const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
        if (!audioCtx) audioCtx = new AC();
        if (audioCtx.state === "suspended") audioCtx.resume();
        const now = audioCtx.currentTime;
        freqs.forEach(function(f, idx) {
          const osc = audioCtx.createOscillator();
          const gain = audioCtx.createGain();
          osc.type = type || "triangle";
          osc.frequency.setValueAtTime(f, now + idx * 0.08);
          gain.gain.setValueAtTime(gainVal || 0.12, now + idx * 0.08);
          gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.08 + (duration || 0.14));
          osc.connect(gain); gain.connect(audioCtx.destination);
          osc.start(now + idx * 0.08); osc.stop(now + idx * 0.08 + (duration || 0.14) + 0.02);
        });
      } catch (e) {}
    }
    const SFX = {
      correct: function() { playTone([523.25, 659.25, 783.99], 0.16, "triangle", 0.14); },
      firstBlood: function() { playTone([523.25, 659.25, 783.99, 1046.5], 0.18, "triangle", 0.16); },
      wrong: function() { playTone([220, 175], 0.14, "sawtooth", 0.07); },
      hint: function() { playTone([440, 554.37], 0.1, "sine", 0.08); },
      start: function() { playTone([392, 523.25, 659.25], 0.14, "triangle", 0.12); },
    };

    // --- Career Stats Persistence ---
    function loadStats() {
      try {
        const raw = JSON.parse(localStorage.getItem("bgm_v2_stats") || "{}");
        return {
          total: Number(raw.total || 0),
          correct: Number(raw.correct || 0),
          bestScore: Number(raw.bestScore || localStorage.getItem("bgm_guess_best") || 0),
          bestSurvival: Number(raw.bestSurvival || 0),
          bestStreak: Number(raw.bestStreak || 0),
          dailyStreak: Number(raw.dailyStreak || 0),
          lastDailyDate: raw.lastDailyDate || "",
          byMode: raw.byMode || { synopsis: [0,0], bgm: [0,0], emoji: [0,0], cover: [0,0] },
        };
      } catch (e) {
        return { total: 0, correct: 0, bestScore: 0, bestSurvival: 0, bestStreak: 0, dailyStreak: 0, lastDailyDate: "", byMode: { synopsis: [0,0], bgm: [0,0], emoji: [0,0], cover: [0,0] } };
      }
    }
    const careerStats = loadStats();
    function saveStats() { localStorage.setItem("bgm_v2_stats", JSON.stringify(careerStats)); }
    function recordAnswerStat(kind, isCorrect, curStreak) {
      careerStats.total += 1;
      if (isCorrect) careerStats.correct += 1;
      if (curStreak && curStreak > careerStats.bestStreak) careerStats.bestStreak = curStreak;
      const k = careerStats.byMode[kind] ? kind : "synopsis";
      careerStats.byMode[k][0] += 1;
      if (isCorrect) careerStats.byMode[k][1] += 1;
      saveStats();
    }
`;
