// OpenCC-powered Traditional -> Simplified Chinese converter (TW/HK/Trad -> Simplified)
// Loads official BYVoid/OpenCC dictionaries with Cloudflare Edge Cache + built-in instant fallback.

const OPENCC_URLS = [
  "https://cdn.jsdelivr.net/gh/BYVoid/OpenCC@master/data/dictionary/",
  "https://raw.githubusercontent.com/BYVoid/OpenCC/master/data/dictionary/",
];

const BUILTIN_PHRASES = [
  ["鍊金", "炼金"],
  ["鍊成", "炼成"],
  ["煉金", "炼金"],
  ["煉成", "炼成"],
  ["計畫", "计划"],
  ["計劃", "计划"],
  ["企劃", "企划"],
  ["網路", "网络"],
  ["螢幕", "屏幕"],
  ["軟體", "软件"],
  ["硬體", "硬件"],
  ["資訊", "信息"],
  ["計程車", "出租车"],
  ["頭髮", "头发"],
  ["金髮", "金发"],
  ["黑髮", "黑发"],
  ["銀髮", "银发"],
  ["白髮", "白发"],
  ["紅髮", "红发"],
  ["長髮", "长发"],
  ["短髮", "短发"],
  ["髮型", "发型"],
  ["理髮", "理发"],
  ["假髮", "假发"],
  ["毛髮", "毛发"],
  ["家夥", "家伙"],
  ["傢伙", "家伙"],
  ["夥伴", "伙伴"],
  ["同夥", "同伙"],
  ["皇后", "皇后"],
  ["王后", "王后"],
  ["太后", "太后"],
  ["天后", "天后"],
  ["乾坤", "乾坤"],
  ["乾淨", "干净"],
  ["乾燥", "干燥"],
  ["乾脆", "干脆"],
  ["餅乾", "饼干"],
  ["麵條", "面条"],
  ["拉麵", "拉面"],
  ["麵包", "面包"],
  ["泡麵", "泡面"],
  ["臺灣", "台湾"],
  ["台灣", "台湾"],
  ["颱風", "台风"],
  ["舞臺", "舞台"],
  ["平臺", "平台"],
  ["天臺", "天台"],
  ["陽臺", "阳台"],
  ["櫃檯", "柜台"],
  ["電視臺", "电视台"],
  ["複數", "复数"],
  ["複雜", "复杂"],
  ["複製", "复制"],
  ["恢復", "恢复"],
  ["回復", "回复"],
  ["答覆", "答复"],
  ["覆蓋", "覆盖"],
  ["顛覆", "颠覆"],
  ["反覆", "反复"],
  ["製作", "制作"],
  ["製造", "制造"],
  ["繪製", "绘制"],
  ["錄製", "录制"],
  ["特製", "特制"],
  ["自製", "自制"],
  ["衝擊", "冲击"],
  ["衝突", "冲突"],
  ["衝動", "冲动"],
  ["歷史", "历史"],
  ["經歷", "经历"],
  ["日曆", "日历"],
  ["西曆", "西历"],
  ["鐘錶", "钟表"],
  ["手錶", "手表"],
  ["醜陋", "丑陋"],
  ["戰鬥", "战斗"],
  ["決鬥", "决斗"],
  ["奮鬥", "奋斗"],
  ["格鬥", "格斗"],
  ["打鬥", "打斗"],
  ["搏鬥", "搏斗"],
  ["鬥爭", "斗争"],
  ["沈默", "沉默"],
  ["沈重", "沉重"],
  ["沈睡", "沉睡"],
  ["沈迷", "沉迷"],
  ["沈浸", "沉浸"],
  ["象徵", "象征"],
  ["特徵", "特征"],
  ["徵兆", "征兆"],
  ["症狀", "症状"],
  ["後遺症", "后遗症"],
  ["合併", "合并"],
  ["一併", "一并"],
  ["並且", "并且"],
  ["輪迴", "轮回"],
  ["迴避", "回避"],
  ["迴響", "回响"],
  ["輕鬆", "轻松"],
  ["放鬆", "放松"],
  ["鬆開", "松开"],
  ["佈置", "布置"],
  ["佈滿", "布满"],
  ["宣佈", "宣布"],
  ["公佈", "公布"],
  ["發佈", "发布"],
  ["分佈", "分布"],
  ["註定", "注定"],
  ["關注", "关注"],
  ["專注", "专注"],
  ["註冊", "注册"],
  ["範圍", "范围"],
  ["模範", "模范"],
  ["典範", "典范"],
  ["規範", "规范"],
  ["聯繫", "联系"],
  ["關係", "关系"],
  ["維繫", "维系"],
  ["聯盟", "联盟"],
  ["聯合", "联合"],
  ["聯手", "联手"],
  ["關聯", "关联"],
  ["佔領", "占领"],
  ["佔據", "占据"],
  ["佔有", "占有"],
  ["讚美", "赞美"],
  ["稱讚", "称赞"],
  ["準確", "准确"],
  ["準備", "准备"],
  ["標準", "标准"],
  ["儘量", "尽量"],
  ["儘管", "尽管"],
  ["儘快", "尽快"],
  ["盡頭", "尽头"],
  ["無盡", "无尽"],
  ["捲入", "卷入"],
  ["捲起", "卷起"],
  ["席捲", "席卷"],
  ["開啟", "开启"],
  ["啟動", "启动"],
  ["啟程", "启程"],
  ["啟發", "启发"],
  ["憑藉", "凭借"],
  ["藉口", "借口"],
  ["藉此", "借此"],
  ["隻身", "只身"],
  ["一隻", "一只"],
  ["兩隻", "两只"],
  ["幾隻", "几只"],
  ["祇是", "只是"],
  ["餘生", "余生"],
  ["剩餘", "剩余"],
  ["其餘", "其余"],
  ["多餘", "多余"],
  ["遊戲", "游戏"],
  ["旅遊", "旅游"],
  ["漫遊", "漫游"],
  ["週末", "周末"],
  ["週年", "周年"],
  ["週圍", "周围"],
  ["雲朵", "云朵"],
  ["烏雲", "乌云"],
  ["時鐘", "时钟"],
  ["鐘聲", "钟声"],
  ["鬍子", "胡子"],
  ["鬍鬚", "胡须"],
  ["觸鬚", "触须"],
  ["稻穀", "稻谷"],
  ["山穀", "山谷"],
  ["峽穀", "峡谷"],
  ["多采多姿", "多彩多姿"],
];

// Core fallback single-character pairs (used immediately if external OpenCC CDN is unreachable)
const BUILTIN_CHAR_PAIRS =
  "為为無无這这個个們们來来時时間间國国際际機机关關系係電視视動动漫畫画遊游戲戏歷历戰战鬥斗夢梦愛爱戀恋記记憶忆靈灵魂命運运傳传異异師师騎骑夥伙學学說说话裏里裡里後后發发變变樣样種种條条應应該该當当書书寫写讀读聽听見见覺觉歡欢樂乐氣气風风飛飞鳥鸟魚鱼龍龙貓猫劍剑槍枪銀银鐵铁鋼钢鍊炼煉炼術术與与從从進进過过還还沒没點点讓让給给對对會会将將並并體体邊边頭头長长開开門门問问题題難难雖虽然總总结結經经現實实終终於于處处實实際际產产生業业組组織织員员領领导導論论議议決决斷断轉转換换選选择擇優优勝胜負负敗败極极點点線线圖图畫画聲声響响音韻韵歌謠谣舞臺台場场館馆園园校區区班級级師师長长輩辈親亲愛爱戀恋婚禮礼約约會会溫温柔軟软強强壯壮弱點点殘残酷壞坏惡恶魔鬼怪獸兽妖精靈灵神聖圣潔洁淨净純纯真誠诚實实虛虚偽伪謊谎言祕秘隱隐藏藏謎谜團团懸悬疑推理解釋释證证据據真偽伪案偵侦探警視视廳厅殺杀害死傷伤痛傷伤悲哀歎叹息淚泪哭泣歡欢笑臉脸龐庞眼淚泪瞳孔頭头发髮膚肤色身軀躯體体雙双手腳脚掌翼翅羽鱗鳞爪牙血脈脉骨骸靈灵識识腦脑海夢梦境幻覺觉異异界空際际宇宙星辰銀银河係系艦舰隊队機机甲裝装甲武裝装砲炮彈弹爆爆炸毀毁滅灭拯拯救護护衛卫守望希冀願愿望奇跡迹命數数輪轮迴回宿命契約束缚詛诅咒封印甦苏醒覺觉醒啟启動动開开始結结束續续篇前傳传外傳传劇剧場场版電电影視视頻频節节目播放送映連连載载原著改編编監监督導导演執执導导繪绘製制作社團团樂乐隊队演藝艺舞臺台燈灯光麥麦克風风錄录音唱歌唱響响旋律節节奏鋼钢琴吉它貝贝斯鼓點点競竞技賽赛場场冠亞亚軍军獎奖牌榮荣誉熱热血青澀涩校園园日常療疗癒愈溫温馨輕轻松搞搞笑幽幽默諷讽刺荒誕诞奇幻冒冒險险旅途夥伙伴羈羁絆绊信賴赖背叛陰阴謀谋權权力統统治帝國国皇族貴贵族騎士士團团傭佣兵公會会迷宮宫地下城寶宝藏財财富幣币商販贩旅店酒館馆料理廚厨師师餐餐廳厅咖啡廳厅甜點点麵面包拉麵面壽寿司茶葉叶櫻樱花楓枫葉叶雪飄飘雨晴霧雾雷電电閃闪爍烁光芒輝辉映照耀陰阴影黑暗深淵渊邊边缘盡尽頭头彼岸歸归途離离別别重逢相遇邂逅約约定諾诺言誓詞词記憶忆喪丧失遺遗忘尋寻找蹤踪跡迹追逐逃亡潛潜入偵侦察襲袭擊击防禦御反擊击絕绝境逆轉转奇襲袭勝胜利凱凯旋歸归來来歲岁月年華华童稚幼小時时候成長长蛻蜕變变獨独立堅坚強强勇氣气膽胆怯猶犹豫掙挣扎煩烦恼迷茫困惑執执念瘋疯狂偏執执病態态扭曲掙挣脫脱束縛缚自由解放獨立立獨独自孤獨独寂寞陪伴守護护珍視视懷怀念思念追憶忆往昔曾經曾今將将来未來来現现在此刻瞬間间剎刹那永恆恒無无限無无盡尽有限僅仅祇只卻却雖虽然儘尽管寧宁願愿與与其不如則则即既既然因爲为由於于為为了關於于對对于關关乎屬属于稱称为號号稱称謂谓之名為名被視视为認认为顯显示表表現现描繪绘講讲述圍围绕敘叙述展展開开捲卷入陷陷入遭遇面臨临面迎來来踏上邁迈向朝向奔赴前往來到达離离开離開开返返回歸归屬属存存在擁拥有喪丧失獲获得贏赢得奪夺取搶抢奪夺毀毁壞坏破破壞坏創创造建建立組组建參参加加加入退退出離离隊队解散複复活蘇苏醒轉转生穿越墜坠落跌落飛飞翔翱翔漂浮沉沒没燃燒烧熄滅灭凍結结融化綻绽放凋謝谢枯萎盛開开鮮鲜豔艳蒼苍白漆黑蔚藍蓝翠綠绿金黃黄銀银白赤紅红緋绯紅红深紫淺浅藍蓝透明朦朧胧模糊清晰銳锐利遲迟鈍钝敏捷迅猛緩缓慢停滯滞靜静止流動动旋轉转顛颠倒錯错亂乱交錯错重疊叠平行扭轉转崩潰溃瓦解碎裂破碎完整彌弥补修復复治癒愈緩缓解減减轻增增加擴扩大縮缩小延長长縮缩短提高降低升上升下降起伏波瀾澜平靜静喧囂嚣吵鬧闹安靜静寂靜静沉靜静冷清熱热闹繁華华荒涼凉廢废墟遺跡迹古蹟迹傳传统現代代過过去未來来世紀纪年年代曆历元舊旧新初終终始末極极點点巔巅峰頂顶点底端內内部外部表面裏里面周圍围附近遙遥遠远鄰邻近隔隔離离獨独特尋寻常普通平凡非凡奇特詭诡異异神祕秘不可思議议驚惊人駭骇人聽听聞闻轟轰動动矚瞩目耀眼奪夺目絢绚麗丽華华麗丽樸朴素簡简单複雜杂精緻致細细腻粗糙龐庞大微小巨型迷你廣广阔狹狭窄深邃淺浅薄厚重輕轻盈堅坚硬柔軟软鋒锋利鈍钝器熾炽熱热冰冷寒冷溫温暖炎熱热乾燥燥潮溼湿溼湿潤润清涼凉清爽悶闷熱热香甜苦澀涩酸辣鹹咸淡美味難难吃饑饥餓饿飽饱足疲憊惫睏困倦清醒迷糊昏迷甦苏醒健康虛虚弱生病受傷伤痊癒愈康復复";

const ZHU_KEEP_RE =
  /(?:著(?:名|作|称|稱|述|录|錄|书|書|文|称)|(?:显|顯|卓|原|名|编|編|专|專|合|论|論|遗|遺|译|譯|巨|大|昭|彰|所|土)著)/;

let cachedDict = null;
let loadPromise = null;

function buildFallbackDict() {
  const chars = new Map();
  const arr = Array.from(BUILTIN_CHAR_PAIRS);
  for (let i = 0; i + 1 < arr.length; i += 2) {
    if (arr[i] !== arr[i + 1] && !chars.has(arr[i])) {
      chars.set(arr[i], arr[i + 1]);
    }
  }
  const phrases = new Map(BUILTIN_PHRASES);
  let maxPhraseLen = 0;
  for (const k of phrases.keys()) {
    if (k.length > maxPhraseLen) maxPhraseLen = k.length;
  }
  return {
    source: "fallback",
    twChars: new Map(),
    twPhrases: new Map(),
    maxTwPhraseLen: 0,
    phrases,
    maxPhraseLen,
    chars,
  };
}

function parseOpenCCLines(text, reverse = false) {
  const map = new Map();
  const lines = String(text || "").split(/\r?\n/);
  for (const line of lines) {
    if (!line || line.startsWith("#")) continue;
    const tab = line.indexOf("\t");
    if (tab <= 0) continue;
    const left = line.slice(0, tab).trim();
    const rightParts = line.slice(tab + 1).trim().split(/\s+/).filter(Boolean);
    if (!left || rightParts.length === 0) continue;
    if (!reverse) {
      if (!map.has(left)) map.set(left, rightParts[0]);
    } else {
      for (const r of rightParts) {
        if (r && r !== left && !map.has(r)) map.set(r, left);
      }
    }
  }
  return map;
}

async function fetchDictFile(filename) {
  let cacheReq = null;
  if (typeof caches !== "undefined" && caches.default) {
    cacheReq = new Request("https://cache.bgm-guess.internal/opencc/v1/" + filename, { method: "GET" });
    const cached = await caches.default.match(cacheReq);
    if (cached) return cached.text();
  }

  for (const base of OPENCC_URLS) {
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 3500);
      const resp = await fetch(base + filename, {
        headers: { "User-Agent": "antigravity/bgm-guess-anime" },
        signal: controller.signal,
      });
      clearTimeout(timer);
      if (resp.ok) {
        const text = await resp.text();
        if (text && text.length > 50) {
          if (cacheReq && typeof caches !== "undefined" && caches.default) {
            await caches.default
              .put(
                cacheReq,
                new Response(text, {
                  headers: {
                    "Content-Type": "text/plain; charset=utf-8",
                    "Cache-Control": "public, max-age=604800",
                  },
                })
              )
              .catch(() => {});
          }
          return text;
        }
      }
    } catch {
      // Try next mirror
    }
  }
  return null;
}

export async function ensureT2SDict() {
  if (cachedDict) return cachedDict;
  if (!loadPromise) {
    loadPromise = (async () => {
      try {
        const [tsCharsTxt, tsPhrasesTxt, twVariantsTxt, twRevPhrasesTxt] = await Promise.all([
          fetchDictFile("TSCharacters.txt"),
          fetchDictFile("TSPhrases.txt"),
          fetchDictFile("TWVariants.txt"),
          fetchDictFile("TWVariantsRevPhrases.txt"),
        ]);

        if (!tsCharsTxt) {
          cachedDict = buildFallbackDict();
          return cachedDict;
        }

        const chars = parseOpenCCLines(tsCharsTxt, false);
        const phrases = tsPhrasesTxt ? parseOpenCCLines(tsPhrasesTxt, false) : new Map();
        const twChars = twVariantsTxt ? parseOpenCCLines(twVariantsTxt, true) : new Map();
        const twPhrases = twRevPhrasesTxt ? parseOpenCCLines(twRevPhrasesTxt, false) : new Map();

        // Layer curated ACG & Taiwan-to-Mainland phrase overrides on top
        for (const [k, v] of BUILTIN_PHRASES) {
          phrases.set(k, v);
        }

        let maxPhraseLen = 0;
        for (const k of phrases.keys()) {
          if (k.length > maxPhraseLen) maxPhraseLen = k.length;
        }
        let maxTwPhraseLen = 0;
        for (const k of twPhrases.keys()) {
          if (k.length > maxTwPhraseLen) maxTwPhraseLen = k.length;
        }

        cachedDict = {
          source: "opencc",
          twChars,
          twPhrases,
          maxTwPhraseLen: Math.min(maxTwPhraseLen, 10),
          phrases,
          maxPhraseLen: Math.min(maxPhraseLen, 10),
          chars,
        };
        return cachedDict;
      } catch {
        cachedDict = buildFallbackDict();
        return cachedDict;
      } finally {
        loadPromise = null;
      }
    })();
  }
  return loadPromise;
}

function applyPass(text, phraseMap, maxPhraseLen, charMap) {
  let out = "";
  const len = text.length;
  let i = 0;
  while (i < len) {
    let matched = false;
    if (maxPhraseLen > 1 && phraseMap.size > 0) {
      const top = Math.min(maxPhraseLen, len - i);
      for (let l = top; l >= 2; l--) {
        const sub = text.slice(i, i + l);
        const rep = phraseMap.get(sub);
        if (rep !== undefined) {
          out += rep;
          i += l;
          matched = true;
          break;
        }
      }
    }
    if (!matched) {
      const ch = text[i];
      const rep = charMap.get(ch);
      out += rep !== undefined ? rep : ch;
      i += 1;
    }
  }
  return out;
}

// Convert Taiwan particle "著" -> "着" when not part of literary "著名/原著/著作/显著..."
function normalizeZhuToZhe(text) {
  if (!text.includes("著")) return text;
  let out = "";
  for (let i = 0; i < text.length; i++) {
    if (text[i] === "著") {
      const window2Before = text.slice(Math.max(0, i - 1), i + 1);
      const window2After = text.slice(i, Math.min(text.length, i + 2));
      if (ZHU_KEEP_RE.test(window2Before) || ZHU_KEEP_RE.test(window2After)) {
        out += "著";
      } else {
        out += "着";
      }
    } else {
      out += text[i];
    }
  }
  return out;
}

export function toSimplifiedSync(text) {
  if (!text || typeof text !== "string") return text || "";
  // Quick ASCII-only fast path
  if (!/[^\x00-\x7F]/.test(text)) return text;
  const dict = cachedDict || buildFallbackDict();
  let result = text;
  if (dict.twChars.size > 0 || dict.twPhrases.size > 0) {
    result = applyPass(result, dict.twPhrases, dict.maxTwPhraseLen, dict.twChars);
  }
  result = applyPass(result, dict.phrases, dict.maxPhraseLen, dict.chars);
  result = normalizeZhuToZhe(result);
  return result;
}

export async function toSimplified(text) {
  await ensureT2SDict();
  return toSimplifiedSync(text);
}

export function getT2SStatus() {
  if (!cachedDict) return { loaded: false, source: "uninitialized" };
  return {
    loaded: true,
    source: cachedDict.source,
    chars: cachedDict.chars.size,
    phrases: cachedDict.phrases.size,
    twChars: cachedDict.twChars.size,
  };
}
