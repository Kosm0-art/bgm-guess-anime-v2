# 猜番 Pro (`bgm-guess-anime-v2`)

一款基于 **Cloudflare Workers + Durable Objects (SQLite)** 打造的实时动漫猜番与团建派对游戏网站，直连 [Bangumi](https://bgm.tv/) 番剧数据库与 [AnimeThemes.moe](https://animethemes.moe/) 原版 OP/ED 音轨库。

- **在线体验**：https://bgm-guess-anime-v2.bgm-play-9eb5fe.workers.dev/

## 核心玩法

- **📖 看简介猜番**：自动隐去番名、别名与主角名，支持「简单 / 普通 / 困难」三档难度与简体中文转换
- **🎵 听 BGM 猜番**：直连 AnimeThemes 原版 90 秒 OP/ED（支持副歌跳转、实时频谱可视化，以及 iPad / iOS Safari WASM Ogg-Opus 兼容解码）
- **🧩 看 Emoji 猜番**：150+ 精制脑洞表情组合，揭晓后附带趣味解读
- **🖼️ 看像素图猜番**：Canvas 马赛克封面渐清挑战，解锁提示逐步提高清晰度
- **📅 每日挑战**：每天全站同一套 5 道混合题，完成后生成无剧透战绩分享卡
- **⚡ 实时联机团建房**：支持 4 合 1 混合派对、本地离线生成二维码扫码入房、实时排行榜、一血与连胜加分、选项分布统计与飘屏表情互动
- **🎚️ 全面番剧筛选**：12 个题库预设、31 个热门标签、10 个一键专场以及年代 / 形式 / 原作 / 地区 / 制作公司 / 最低评分 / 班友收藏列表等 8 维筛选

## 技术架构

- **运行时**：Cloudflare Workers（ES Modules，零构建直接部署）
- **实时联机与持久化**：Cloudflare Durable Objects（SQLite 后端，`GameRoom`）+ WebSocket
- **数据源**：Bangumi API v0、AnimeThemes.moe API
- **前端**：模块化内联 HTML / CSS / Vanilla JS（`src/ui_*.js`）+ 轻量暗夜 / 日间双主题

## 项目结构

```text
├── wrangler.jsonc       # Cloudflare Workers & Durable Objects 配置
├── package.json         # 本地开发与部署脚本
└── src/
    ├── worker.js        # Worker 入口、API 路由、每日挑战与安全代理
    ├── room.js          # Durable Object 实时联机房间与计分逻辑
    ├── bangumi.js       # Bangumi 题库拉取、去重、筛选、简介脱敏与干扰项生成
    ├── ytmusic.js       # AnimeThemes 原版 OP/ED 音轨检索与匹配
    ├── emoji.js         # 150+ 精制 Emoji 猜番题库
    ├── t2s.js           # 繁简转换映射
    ├── admin.js         # 管理后台（/admin）
    ├── ui.js            # 前端模板组装
    └── ui_*.js          # 前端模块（样式、核心逻辑、BGM 播放器、每日、单人、联机）
```

## 本地开发与部署

```bash
# 1. 安装依赖
npm install

# 2. 登录 Cloudflare
npx wrangler login

# 3. 配置管理员与会话密钥（切勿提交到仓库）
npx wrangler secret put ADMIN_SECRET
npx wrangler secret put SESSION_SECRET

# 4. 本地运行
npm run dev

# 5. 部署上线
npm run deploy
```

> 说明：管理后台默认隐藏顶栏入口，部署后直接访问 `/admin` 并使用 `ADMIN_SECRET` 即可登录。
