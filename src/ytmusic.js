// V2 Turbo Authentic Original Japanese Anime OP/ED Resolver (v7 - Batch AnimeThemes.moe GraphQL)
// 1. Expanded 135+ iconic Bangumi Subject ID -> verified { malId, slug, op, opArtist, ed, edArtist }
// 2. Batch GraphQL aliasing (up to 5 anime resolved in ONE HTTP roundtrip!) for instant multiplayer & daily load
// 3. Direct Japanese title search via animePagination(search) with year + format + native title verification
// 4. Emits m4aHints so iPad/iOS Safari can fetch Apple Music JP native AAC directly from the user's device

import { toSimplifiedSync } from "./t2s.js";

const ANIMETHEMES_GQL_URL = "https://graphql.animethemes.moe/";
const API_UA =
  "bgm-guess-anime-v2/4.0 (https://bgm-guess-anime-v2.bgm-play-9eb5fe.workers.dev)";

const NON_ORIGINAL_RE =
  /\b(español|espanol|latino|castellano|fandub|cover|versión|version\s+espa|en\s+espa|english\s+ver|english\s+cover|spanish|português|portugues|pt-?br|français|francais|deutsch|italiano|russian|thai\s+ver|indo|viet|karaoke|instrumental|off\s*vocal|music\s*box|lullaby|8-?bit|chiptune|ringtone|piano|guitar|violin|orchestra|acoustic|lo-?fi|remix|nightcore|slowed|reverb|medley|tribute|parody|dub|strings|brass|jazz|bossa|chill|sleep|study|fanmade|amalee|pellek|raon|will\s+stetson|natewantstobattle|studio\s+yuraki|vocaloid|miku|utau)\b|オルゴール|カラオケ|伴奏|ピアノ|カバー|アレンジ|メドレー|弾いてみた|歌ってみた|翻唱|中文版|国语|スペイン語|西班牙/i;

export const BGM_CLIP_SECONDS = {
  easy: 30,
  normal: 22,
  hard: 15,
};

// 135+ Verified Bangumi Subject ID -> { malId, slug, op, opArtist, ed, edArtist }
export const BGM_EXACT_THEMES = {
  // === All-Time Classics & Bangumi Top ===
  265:    { malId: 30,    slug: "neon_genesis_evangelion", op: "残酷な天使のテーゼ", opArtist: "高橋洋子", ed: "FLY ME TO THE MOON", edArtist: "CLAIRE" },
  10380:  { malId: 9253,  slug: "steinsgate", op: "Hacking to the Gate", opArtist: "いとうかなこ", ed: "刻司ル十二ノ盟約", edArtist: "ファンタズム" },
  1428:   { malId: 5114,  slug: "fullmetal_alchemist_brotherhood", op: "again", opArtist: "YUI", ed: "嘘", edArtist: "シド" },
  315:    { malId: 121,   slug: "fullmetal_alchemist", op: "メリッサ", opArtist: "ポルノグラフィティ", ed: "消せない罪", edArtist: "北出菜奈" },
  9717:   { malId: 9756,  slug: "mahou_shoujo_madoka_magica", op: "コネクト", opArtist: "ClariS", ed: "Magia", edArtist: "Kalafina" },
  876:    { malId: 4181,  slug: "clannad_after_story", op: "時を刻む唄", opArtist: "Lia", ed: "TORCH", edArtist: "Lia" },
  51:     { malId: 2167,  slug: "clannad", op: "メグメル", opArtist: "eufonius", ed: "だんご大家族", edArtist: "茶太" },
  793:    { malId: 1575,  slug: "code_geass_hangyaku_no_lelouch", op: "COLORS", opArtist: "FLOW", ed: "勇侠青春謳", edArtist: "ALI PROJECT" },
  8:      { malId: 2904,  slug: "code_geass_hangyaku_no_lelouch_r2", op: "O2", opArtist: "ORANGE RANGE", ed: "シアワセネイロ", edArtist: "ORANGE RANGE" },
  253:    { malId: 1,     slug: "cowboy_bebop", op: "Tank!", opArtist: "シートベルツ", ed: "THE REAL FOLK BLUES", edArtist: "山根麻衣" },
  770:    { malId: 2001,  slug: "tengen_toppa_gurren_lagann", op: "空色デイズ", opArtist: "中川翔子", ed: "UNDERGROUND", edArtist: "HIGH VOLTAGE" },
  1773:   { malId: 1535,  slug: "death_note", op: "the WORLD", opArtist: "ナイトメア", ed: "アルミナ", edArtist: "ナイトメア" },
  1424:   { malId: 5680,  slug: "k_on", op: "Cagayake!GIRLS", opArtist: "桜高軽音部", ed: "Don't say lazy", edArtist: "桜高軽音部" },
  3774:   { malId: 7791,  slug: "k_on_2", op: "GO! GO! MANIAC", opArtist: "放課後ティータイム", ed: "Listen!!", edArtist: "放課後ティータイム" },
  485:    { malId: 849,   slug: "suzumiya_haruhi_no_yuuutsu", op: "冒険でしょでしょ?", opArtist: "平野綾", ed: "ハレ晴レユカイ", edArtist: "平野綾" },
  1671:   { malId: 5081,  slug: "bakemonogatari", op: "恋愛サーキュレーション", opArtist: "花澤香菜", ed: "君の知らない物語", edArtist: "supercell" },
  909:    { malId: 4224,  slug: "toradora", op: "プレパレード", opArtist: "釘宮理恵", ed: "バニラソルト", edArtist: "堀江由衣" },
  1851:   { malId: 6547,  slug: "angel_beats", op: "My Soul, Your Beats!", opArtist: "Lia", ed: "Brave Song", edArtist: "多田葵" },
  10440:  { malId: 9989,  slug: "ano_hi_mita_hana_no_namae_wo_bokutachi_wa_mada_shiranai", op: "青い栞", opArtist: "Galileo Galilei", ed: "secret base", edArtist: "茅野愛衣" },
  9912:   { malId: 10165, slug: "nichijou", op: "ヒャダインのカカカタ☆カタオモイ-C", opArtist: "ヒャダイン", ed: "Zzz", edArtist: "佐咲紗花" },
  10639:  { malId: 10087, slug: "fatezero", op: "oath sign", opArtist: "LiSA", ed: "MEMORIA", edArtist: "藍井エイル" },
  95225:  { malId: 22319, slug: "tokyo_ghoul", op: "unravel", opArtist: "TK from 凛として時雨", ed: "聖者たち", edArtist: "People In The Box" },
  27364:  { malId: 12189, slug: "hyouka", op: "優しさの理由", opArtist: "ChouCho", ed: "まどろみの約束", edArtist: "佐藤聡美" },
  247:    { malId: 918,   slug: "gintama", op: "Pray", opArtist: "Tommy heavenly6", ed: "曇天", edArtist: "DOES" },
  11834:  { malId: 9969,  slug: "gintama_2011", op: "桃源郷エイリアン", opArtist: "serial TV drama", ed: "サムライハート", edArtist: "SPYAIR" },
  23686:  { malId: 11757, slug: "sword_art_online", op: "crossing field", opArtist: "LiSA", ed: "ユメセカイ", edArtist: "戸松遥" },
  55770:  { malId: 16498, slug: "shingeki_no_kyojin", op: "紅蓮の弓矢", opArtist: "Linked Horizon", ed: "美しき残酷な世界", edArtist: "日笠陽子" },
  118335: { malId: 25777, slug: "shingeki_no_kyojin_season_2", op: "心臓を捧げよ!", opArtist: "Linked Horizon", ed: "夕暮れの鳥", edArtist: "神聖かまってちゃん" },
  217300: { malId: 35760, slug: "shingeki_no_kyojin_season_3", op: "Red Swan", opArtist: "YOSHIKI", ed: "暁の鎮魂歌", edArtist: "Linked Horizon" },
  285666: { malId: 40028, slug: "shingeki_no_kyojin_the_final_season", op: "僕の戦争", opArtist: "神聖かまってちゃん", ed: "衝撃", edArtist: "安藤裕子" },
  100444: { malId: 23273, slug: "shigatsu_wa_kimi_no_uso", op: "光るなら", opArtist: "Goose house", ed: "キラメキ", edArtist: "wacci" },
  127563: { malId: 30276, slug: "one_punch_man", op: "THE HERO !!", opArtist: "JAM Project", ed: "星より先に見つけてあげる", edArtist: "森口博子" },
  140001: { malId: 31240, slug: "rezero_kara_hajimeru_isekai_seikatsu", op: "Redo", opArtist: "鈴木このみ", ed: "STYX HELIX", edArtist: "MYTH & ROID" },
  278826: { malId: 39587, slug: "rezero_kara_hajimeru_isekai_seikatsu_2nd_season", op: "Realize", opArtist: "鈴木このみ", ed: "Memento", edArtist: "nonoc" },
  160209: { malId: 32281, slug: "kimi_no_na_wa", op: "前前前世", opArtist: "RADWIMPS", ed: "なんでもないや", edArtist: "RADWIMPS" },
  183878: { malId: 33352, slug: "violet_evergarden", op: "Sincerely", opArtist: "TRUE", ed: "みちしるべ", edArtist: "茅原実里" },
  203526: { malId: 34599, slug: "made_in_abyss", op: "Deep in Abyss", opArtist: "富田美憂", ed: "旅の左手、最果ての右手", edArtist: "富田美憂" },
  79227:  { malId: 19815, slug: "no_game_no_life", op: "This game", opArtist: "鈴木このみ", ed: "オラシオン", edArtist: "茅野愛衣" },
  37685:  { malId: 13601, slug: "psychopass", op: "abnormalize", opArtist: "凛として時雨", ed: "名前のない怪物", edArtist: "EGOIST" },
  54433:  { malId: 14813, slug: "yahari_ore_no_seishun_love_comedy_wa_machigatteiru", op: "ユキトキ", opArtist: "やなぎなぎ", ed: "Hello Alone", edArtist: "早見沙織" },
  102134: { malId: 23847, slug: "yahari_ore_no_seishun_love_comedy_wa_machigatteiru_zoku", op: "春擬き", opArtist: "やなぎなぎ", ed: "エブリデイワールド", edArtist: "早見沙織" },
  277954: { malId: 39547, slug: "yahari_ore_no_seishun_love_comedy_wa_machigatteiru_kan", op: "芽ぐみの雨", opArtist: "やなぎなぎ", ed: "ダイヤモンドの純度", edArtist: "早見沙織" },
  135275: { malId: 30831, slug: "kono_subarashii_sekai_ni_shukufuku_wo", op: "fantastic dreamer", opArtist: "Machico", ed: "ちいさな冒険者", edArtist: "雨宮天" },
  174043: { malId: 32937, slug: "kono_subarashii_sekai_ni_shukufuku_wo_2", op: "TOMORROW", opArtist: "Machico", ed: "おうちに帰りたい", edArtist: "雨宮天" },
  84386:  { malId: 20583, slug: "haikyuu", op: "イマジネーション", opArtist: "SPYAIR", ed: "天地ガエシ", edArtist: "NICO Touches the Walls" },
  158316: { malId: 32182, slug: "mob_psycho_100", op: "99", opArtist: "MOB CHOIR", ed: "リフレインボーイ", edArtist: "ALL OFF" },
  240799: { malId: 37510, slug: "mob_psycho_100_ii", op: "99.9", opArtist: "MOB CHOIR", ed: "メモセピア", edArtist: "sajou no hana" },
  137722: { malId: 31043, slug: "boku_dake_ga_inai_machi", op: "Re:Re:", opArtist: "ASIAN KUNG-FU GENERATION", ed: "それは小さな光のような", edArtist: "さユり" },
  18635:  { malId: 10793, slug: "guilty_crown", op: "My Dearest", opArtist: "supercell", ed: "Departures", edArtist: "EGOIST" },
  72941:  { malId: 18679, slug: "kill_la_kill", op: "シリウス", opArtist: "藍井エイル", ed: "ごめんね、いいコじゃいられない。", edArtist: "沢井美空" },
  43558:  { malId: 14719, slug: "jojo_no_kimyou_na_bouken", op: "ジョジョ〜その血の運命〜", opArtist: "富永TOMMY弘明", ed: "Roundabout", edArtist: "YES" },
  85631:  { malId: 20899, slug: "jojo_no_kimyou_na_bouken_stardust_crusaders", op: "STAND PROUD", opArtist: "橋本仁", ed: "Walk Like an Egyptian", edArtist: "The Bangles" },
  150490: { malId: 31933, slug: "jojo_no_kimyou_na_bouken_diamond_wa_kudakenai", op: "Crazy Noisy Bizarre Town", opArtist: "THE DU", ed: "I Want You", edArtist: "Savage Garden" },
  235128: { malId: 37991, slug: "jojo_no_kimyou_na_bouken_ougon_no_kaze", op: "Fighting Gold", opArtist: "Coda", ed: "Freek'n You", edArtist: "Jodeci" },
  891:    { malId: 4081,  slug: "natsume_yuujinchou", op: "一斉の声", opArtist: "喜多修平", ed: "夏夕空", edArtist: "中孝介" },
  3425:   { malId: 20,    slug: "naruto", op: "GO!!!", opArtist: "FLOW", ed: "Wind", edArtist: "Akeboshi" },
  2782:   { malId: 1735,  slug: "naruto_shippuuden", op: "ブルーバード", opArtist: "いきものがかり", ed: "シルエット", edArtist: "KANA-BOON" },
  975:    { malId: 21,    slug: "one_piece", op: "ウィーアー!", opArtist: "きただにひろし", ed: "memories", edArtist: "大槻マキ" },
  1600:   { malId: 269,   slug: "bleach", op: "＊〜アスタリスク〜", opArtist: "ORANGE RANGE", ed: "Life is Like a Boat", edArtist: "Rie fu" },
  21032:  { malId: 11061, slug: "hunter_x_hunter_2011", op: "departure!", opArtist: "小野正利", ed: "Just Awake", edArtist: "Fear, and Loathing in Las Vegas" },
  115908: { malId: 28851, slug: "koe_no_katachi", op: "恋をしたのは", opArtist: "aiko", ed: "My Generation", edArtist: "The Who" },
  290:    { malId: 170,   slug: "slam_dunk", op: "君が好きだと叫びたい", opArtist: "BAAD", ed: "世界が終るまでは…", edArtist: "WANDS" },
  899:    { malId: 235,   slug: "detective_conan", op: "胸がドキドキ", opArtist: "THE HIGH-LOWS", ed: "Secret of my heart", edArtist: "倉木麻衣" },
  276:    { malId: 1887,  slug: "lucky_star", op: "もってけ!セーラーふく", opArtist: "泉こなた", ed: "宇宙鉄人キョーダイン", edArtist: "泉こなた" },
  1014:   { malId: 6213,  slug: "toaru_kagaku_no_railgun", op: "only my railgun", opArtist: "fripSide", ed: "Dear My Friend", edArtist: "ELISA" },
  3128:   { malId: 552,   slug: "digimon_adventure", op: "Butter-Fly", opArtist: "和田光司", ed: "I wish", edArtist: "前田愛" },
  1940:   { malId: 232,   slug: "cardcaptor_sakura", op: "Catch You Catch Me", opArtist: "グミ", ed: "Groovy!", edArtist: "広瀬香美" },
  2783:   { malId: 249,   slug: "inuyasha", op: "CHANGE THE WORLD", opArtist: "V6", ed: "My will", edArtist: "dream" },
  8728:   { malId: 813,   slug: "dragon_ball_z", op: "CHA-LA HEAD-CHA-LA", opArtist: "影山ヒロノブ", ed: "でてこいとびきりZENKAIパワー!", edArtist: "MANNA" },
  3814:   { malId: 185,   slug: "initial_d_first_stage", op: "around the world", opArtist: "m.o.v.e", ed: "Rage your dream", edArtist: "m.o.v.e" },
  340:    { malId: 457,   slug: "mushishi", op: "The Sore Feet Song", opArtist: "Ally Kerr", ed: "緑の座", edArtist: "増田俊郎" },
  296:    { malId: 467,   slug: "ghost_in_the_shell_stand_alone_complex", op: "inner universe", opArtist: "Origa", ed: "lithium flower", edArtist: "Scott Matthew" },
  289:    { malId: 934,   slug: "higurashi_no_naku_koro_ni", op: "ひぐらしのなく頃に", opArtist: "島みやえい子", ed: "why, or why not", edArtist: "片霧烈火" },
  4019:   { malId: 7785,  slug: "yojouhan_shinwa_taikei", op: "迷子犬と雨のビート", opArtist: "ASIAN KUNG-FU GENERATION", ed: "神様のいうとおり", edArtist: "いしわたり淳治" },
  93739:  { malId: 22135, slug: "ping_pong_the_animation", op: "唯一人", opArtist: "爆弾ジョニー", ed: "僕らについて", edArtist: "メレンゲ" },
  88433:  { malId: 22535, slug: "kiseijuu_sei_no_kakuritsu", op: "Let Me Hear", opArtist: "Fear, and Loathing in Las Vegas", ed: "IT'S THE RIGHT TIME", edArtist: "三浦大知" },
  110467: { malId: 25835, slug: "shirobako", op: "COLORFUL BOX", opArtist: "石田燿子", ed: "Animetic Love Letter", edArtist: "木村珠莉" },
  115917: { malId: 27989, slug: "hibike_euphonium", op: "DREAM SOLISTER", opArtist: "TRUE", ed: "トゥッティ!", edArtist: "北宇治カルテット" },
  100449: { malId: 23289, slug: "gekkan_shoujo_nozaki_kun", op: "君じゃなきゃダメみたい", opArtist: "オーイシマサヨシ", ed: "ウラオモテ・フォーチュン", edArtist: "小澤亜李" },
  95224:  { malId: 22297, slug: "fatestay_night_unlimited_blade_works", op: "ideal white", opArtist: "綾野ましろ", ed: "believe", edArtist: "Kalafina" },
  112146: { malId: 29803, slug: "overlord", op: "Clattanoia", opArtist: "OxT", ed: "L.L.L.", edArtist: "MYTH & ROID" },
  106818: { malId: 24833, slug: "ansatsu_kyoushitsu", op: "青春サツバツ論", opArtist: "3年E組うた担", ed: "Hello, shooting-star", edArtist: "moumoon" },
  150955: { malId: 31964, slug: "boku_no_hero_academia", op: "THE DAY", opArtist: "ポルノグラフィティ", ed: "HEROES", edArtist: "Brian the Sun" },
  180894: { malId: 33255, slug: "saiki_kusuo_no_psi_nan", op: "青春は残酷じゃない", opArtist: "花江夏樹", ed: "Ψです I LIKE YOU", edArtist: "でんぱ組.inc" },
  144357: { malId: 31478, slug: "bungou_stray_dogs", op: "TRASH CANDY", opArtist: "GRANRODEO", ed: "名前を呼ぶよ", edArtist: "ラックライフ" },
  193373: { malId: 34572, slug: "black_clover", op: "ハルカミライ", opArtist: "感覚ピエロ", ed: "蒼い炎", edArtist: "イトヲカシ" },
  214272: { malId: 35507, slug: "youkoso_jitsuryoku_shijou_shugi_no_kyoushitsu_e", op: "カーストルーム", opArtist: "ZAQ", ed: "Beautiful Soldier", edArtist: "Minami" },
  207195: { malId: 34798, slug: "yuru_camp", op: "SHINY DAYS", opArtist: "亜咲花", ed: "ふゆびより", edArtist: "佐々木恵梨" },
  211567: { malId: 35839, slug: "sora_yori_mo_tooi_basho", op: "The Girls Are Alright!", opArtist: "saya", ed: "ここから、ここから", edArtist: "水瀬いのり" },
  212008: { malId: 35838, slug: "shoujo_shuumatsu_ryokou", op: "動く、動く", opArtist: "水瀬いのり", ed: "More One Night", edArtist: "水瀬いのり" },
  214265: { malId: 35557, slug: "houseki_no_kuni", op: "鏡面の波", opArtist: "YURiKA", ed: "煌めく浜辺", edArtist: "大原ゆい子" },
  238962: { malId: 37105, slug: "grand_blue", op: "Grand Blue", opArtist: "湘南乃風", ed: "紺碧のアル・フィーネ", edArtist: "伊豆乃風" },
  211936: { malId: 37141, slug: "hataraku_saibou", op: "ミッション! 健・康・第・イチ", opArtist: "花澤香菜", ed: "CheerS", edArtist: "ClariS" },
  129807: { malId: 30484, slug: "steinsgate_0", op: "ファティマ", opArtist: "いとうかなこ", ed: "LAST GAME", edArtist: "Zwei" },
  209412: { malId: 34933, slug: "kakegurui", op: "Deal with the devil", opArtist: "Tia", ed: "LAYon-theLINE", edArtist: "D-selections" },
  // === 2019–2026 Modern Hits & Fan Favorites ===
  245665: { malId: 38000, slug: "kimetsu_no_yaiba", op: "紅蓮華", opArtist: "LiSA", ed: "from the edge", edArtist: "FictionJunction" },
  248175: { malId: 37999, slug: "kaguya_sama_wa_kokurasetai_tensai_tachi_no_renai_zunousen", op: "ラブ・ドラマティック", opArtist: "鈴木雅之", ed: "センチメンタルクライシス", edArtist: "halca" },
  293049: { malId: 40591, slug: "kaguya_sama_wa_kokurasetai_tensai_tachi_no_renai_zunousen_2", op: "DADDY ! DADDY ! DO !", opArtist: "鈴木雅之", ed: "風に吹かれて", edArtist: "福原遥" },
  317613: { malId: 43608, slug: "kaguya_sama_wa_kokurasetai_ultra_romantic", op: "GIRI GIRI", opArtist: "鈴木雅之", ed: "ハートはお手上げ", edArtist: "鈴木愛理" },
  240038: { malId: 37450, slug: "seishun_buta_yarou_wa_bunny_girl_senpai_no_yume_wo_minai", op: "君のせい", opArtist: "the peggies", ed: "不可思議のカルテ", edArtist: "瀬戸麻沙美" },
  294993: { malId: 40748, slug: "jujutsu_kaisen", op: "廻廻奇譚", opArtist: "Eve", ed: "LOST IN PARADISE", edArtist: "ALI" },
  369304: { malId: 51009, slug: "jujutsu_kaisen_2nd_season", op: "青のすみか", opArtist: "キタニタツヤ", ed: "燈", edArtist: "崎山蒼志" },
  277554: { malId: 39535, slug: "mushoku_tensei_isekai_ittara_honki_dasu", op: "旅人の唄", opArtist: "大原ゆい子", ed: "オンリー", edArtist: "大原ゆい子" },
  302189: { malId: 41457, slug: "86", op: "3分29秒", opArtist: "ヒトリエ", ed: "Avid", edArtist: "SawanoHiroyuki[nZk]" },
  329906: { malId: 50265, slug: "spy_x_family", op: "ミックスナッツ", opArtist: "Official髭男dism", ed: "喜劇", edArtist: "星野源" },
  328609: { malId: 47917, slug: "bocchi_the_rock", op: "青春コンプレックス", opArtist: "結束バンド", ed: "Distortion!!", edArtist: "結束バンド" },
  321885: { malId: 44511, slug: "chainsaw_man", op: "KICK BACK", opArtist: "米津玄師", ed: "CHAINSAW BLOOD", edArtist: "Vaundy" },
  364450: { malId: 50709, slug: "lycoris_recoil", op: "ALIVE", opArtist: "ClariS", ed: "花の塔", edArtist: "さユり" },
  309311: { malId: 42310, slug: "cyberpunk_edgerunners", op: "This Fffire", opArtist: "Franz Ferdinand", ed: "I Really Want to Stay at Your House", edArtist: "Rosa Walton" },
  386809: { malId: 52034, slug: "oshi_no_ko", op: "アイドル", opArtist: "YOASOBI", ed: "メフィスト", edArtist: "女王蜂" },
  443428: { malId: 55791, slug: "oshi_no_ko_2nd_season", op: "ファタール", opArtist: "GEMN", ed: "Burning", edArtist: "羊文学" },
  400602: { malId: 52991, slug: "sousou_no_frieren", op: "勇者", opArtist: "YOASOBI", ed: "Anytime Anywhere", edArtist: "milet" },
  420628: { malId: 54492, slug: "kusuriya_no_hitorigoto", op: "花になって", opArtist: "緑黄色社会", ed: "アイコトバ", edArtist: "アイナ・ジ・エンド" },
  395378: { malId: 52701, slug: "dungeon_meshi", op: "Sleep Walking Orchestra", opArtist: "BUMP OF CHICKEN", ed: "Party!!", edArtist: "緑黄色社会" },
  428735: { malId: 54959, slug: "bang_dream_its_mygo", op: "壱雫空", opArtist: "MyGO!!!!!", ed: "栞", edArtist: "MyGO!!!!!" },
  464376: { malId: 57524, slug: "make_heroine_ga_oosugiru", op: "つよがるガール", opArtist: "ぼっちぼろまる", ed: "LOVE 2000", edArtist: "遠野ひかる" },
  467461: { malId: 57334, slug: "dandadan", op: "オトノケ", opArtist: "Creepy Nuts", ed: "TAIDADA", edArtist: "ずっと真夜中でいいのに。" },
  431767: { malId: 55102, slug: "girls_band_cry", op: "雑踏、僕らの街", opArtist: "トゲナシトゲアリ", ed: "誰にもなれない私だから", edArtist: "トゲナシトゲアリ" },
  333158: { malId: 48736, slug: "sono_bisque_doll_wa_koi_wo_suru", op: "燦々デイズ", opArtist: "スピラ・スピカ", ed: "恋ノ行方", edArtist: "あかせあかり" },
  315069: { malId: 42897, slug: "horimiya", op: "色香水", opArtist: "神山羊", ed: "約束", edArtist: "フレンズ" },
  240760: { malId: 37521, slug: "vinland_saga", op: "MUKANJYO", opArtist: "Survive Said The Prophet", ed: "Torches", edArtist: "Aimer" },
  266301: { malId: 38691, slug: "dr_stone", op: "Good Morning World!", opArtist: "BURNOUT SYNDROMES", ed: "LIFE", edArtist: "Rude-α" },
  239816: { malId: 37430, slug: "tensei_shitara_slime_datta_ken", op: "Nameless Story", opArtist: "寺島拓篤", ed: "Another colony", edArtist: "TRUE" },
  389756: { malId: 52299, slug: "ore_dake_level_up_na_ken", op: "LEveL", opArtist: "SawanoHiroyuki[nZk]", ed: "request", edArtist: "krage" },
  394623: { malId: 52588, slug: "kaijuu_8_gou", op: "Abyss", opArtist: "YUNGBLUD", ed: "Nobody", edArtist: "OneRepublic" },
  345251: { malId: 49596, slug: "blue_lock", op: "カオスが極まる", opArtist: "UNISON SQUARE GARDEN", ed: "WINNER", edArtist: "仲村宗悟" },
  247990: { malId: 37779, slug: "yakusoku_no_neverland", op: "Touch off", opArtist: "UVERworld", ed: "絶体絶命", edArtist: "Cö shu Nie" },
  325285: { malId: 46102, slug: "odd_taxi", op: "ODDTAXI", opArtist: "スカートとPUNPEE", ed: "シュガーレス・キッス", edArtist: "三森すずこ" },
  331886: { malId: 46095, slug: "vivy_fluorite_eyes_song", op: "Sing My Pleasure", opArtist: "ヴィヴィ", ed: "Fluorite Eye's Song", edArtist: "神前暁" },
  326895: { malId: 47194, slug: "summertime_render", op: "星が泳ぐ", opArtist: "マカロニえんぴつ", ed: "回夏", edArtist: "cadode" },
  292970: { malId: 40571, slug: "majo_no_tabitabi", op: "リテラチュア", opArtist: "上田麗奈", ed: "灰色のサーガ", edArtist: "ChouCho" },
  389474: { malId: 52211, slug: "mashle", op: "Knock Out", opArtist: "岡崎体育", ed: "シュークリーム・ファンク", edArtist: "フィロソフィーのダンス" },
  443828: { malId: 55813, slug: "mashle_shinkakusha_kouho_senbatsu_shiken_hen", op: "Bling-Bang-Bang-Born", opArtist: "Creepy Nuts", ed: "トーキョーズ・ウェイ!", edArtist: "私立恵比寿中学" },
  395497: { malId: 52578, slug: "boku_no_kokoro_no_yabai_yatsu", op: "斜陽", opArtist: "ヨルシカ", ed: "数センチメンタル", edArtist: "こはならむ" },
  349441: { malId: 49828, slug: "kidou_senshi_gundam_suisei_no_majo", op: "祝福", opArtist: "YOASOBI", ed: "君よ 気高くあれ", edArtist: "シユイ" },
  378862: { malId: 51678, slug: "oniichan_wa_oshimai", op: "アイデン貞貞メルトダウン", opArtist: "えなこ feat. P丸様。", ed: "ひめごと＊クライシスターズ", edArtist: "ONIMAI SISTERS" },
  308961: { malId: 42249, slug: "tokyo_revengers", op: "Cry Baby", opArtist: "Official髭男dism", ed: "ここで息をして", edArtist: "eill" },
  266794: { malId: 38671, slug: "enen_no_shouboutai", op: "インフェルノ", opArtist: "Mrs. GREEN APPLE", ed: "veil", edArtist: "須田景凪" },
  314169: { malId: 42941, slug: "uma_musume_pretty_derby_season_2", op: "ユメヲカケル!", opArtist: "トウカイテイオー", ed: "木漏れ日のエール", edArtist: "トウカイテイオー" },
  285776: { malId: 49220, slug: "isekai_ojisan", op: "story", opArtist: "前島麻由", ed: "一番星ソノリティ", edArtist: "井口裕香" },
  269235: { malId: 38826, slug: "tenki_no_ko", op: "愛にできることはまだあるかい", opArtist: "RADWIMPS", ed: "グランドエスケープ", edArtist: "RADWIMPS" },
  362577: { malId: 50594, slug: "suzume_no_tojimari", op: "すずめ", opArtist: "RADWIMPS feat. 十明", ed: "カナタハルカ", edArtist: "RADWIMPS" },
};

const ANIME_FIELDS_FRAGMENT = `
  id
  slug
  siteUrl
  year
  format
  title {
    romaji
    english
    native
  }
  animethemes {
    type
    sequence
    slug
    song {
      title {
        romaji
        native
      }
      performances {
        artist {
          name {
            main
            native
          }
        }
      }
    }
    animethemeentries {
      videos {
        nodes {
          overlap
          audio {
            link
          }
        }
      }
    }
  }
`;

export function hasKnownTheme(subjectId) {
  return Boolean(BGM_EXACT_THEMES[Number(subjectId)]);
}

function normMatch(str) {
  return String(str || "")
    .toLowerCase()
    .replace(/[\s\-_—–·・.,，。!！?？:：;；'"“”‘’《》〈〉「」『』()（）【】[\]~～+＋/\\☆★♪♥♡△]/g, "");
}

function cleanSearchTitle(raw) {
  return String(raw || "")
    .replace(/[～~][^～~]{2,}[～~]/g, " ")
    .replace(/\s*(?:第[一二三四五六七八九十\d]+(?:期|クール|シーズン|部|章)|Season\s*\d+|Part\s*\d+|Cour\s*\d+|The\s+Final\s+Season).*$/i, "")
    .replace(/^(?:映画|劇場版)\s*/, "")
    .replace(/\s+/g, " ")
    .trim();
}

async function fetchAnimeThemesGql(query, variables = {}, timeoutMs = 4500) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const resp = await fetch(ANIMETHEMES_GQL_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
        "User-Agent": API_UA,
      },
      body: JSON.stringify({ query, variables }),
      signal: controller.signal,
    });
    if (!resp.ok) return { ok: false, status: resp.status, data: null };
    const json = await resp.json().catch(() => null);
    return { ok: Boolean(json?.data), status: resp.status, data: json?.data || null };
  } catch (e) {
    return { ok: false, status: 0, error: String(e), data: null };
  } finally {
    clearTimeout(timer);
  }
}

async function fetchJsonWithStatus(url, timeoutMs = 2800) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const resp = await fetch(url, {
      method: "GET",
      headers: { Accept: "application/json", "User-Agent": API_UA },
      signal: controller.signal,
    });
    if (!resp.ok) return { ok: false, status: resp.status, data: null };
    const data = await resp.json().catch(() => null);
    return { ok: Boolean(data), status: resp.status, data };
  } catch (e) {
    return { ok: false, status: 0, error: String(e), data: null };
  } finally {
    clearTimeout(timer);
  }
}

function scoreGqlCandidate(animeObj, subject) {
  if (!animeObj) return -1;
  const targetOrig = normMatch(subject.name || "");
  const targetCn = normMatch(subject.name_cn || "");
  const targetClean = normMatch(cleanSearchTitle(subject.name || ""));
  const subjYear = subject.date ? Number(String(subject.date).slice(0, 4)) : 0;
  const subjPlatform = String(subject.platform || "").toUpperCase();

  const nativeN = normMatch(animeObj.title?.native || "");
  const romajiN = normMatch(animeObj.title?.romaji || "");
  const engN = normMatch(animeObj.title?.english || "");

  let score = 0;
  if (targetOrig && nativeN) {
    if (nativeN === targetOrig) score += 120;
    else if (nativeN.includes(targetOrig) || targetOrig.includes(nativeN)) score += 60;
  }
  if (score < 60 && targetClean && nativeN) {
    if (nativeN === targetClean) score += 75;
    else if (nativeN.includes(targetClean) || targetClean.includes(nativeN)) score += 45;
  }
  if (targetOrig && (romajiN === targetOrig || engN === targetOrig)) score += 90;
  if (targetCn && nativeN && nativeN === targetCn) score += 70;

  if (subjYear && animeObj.year) {
    const diff = Math.abs(Number(animeObj.year) - subjYear);
    if (diff === 0) score += 40;
    else if (diff === 1) score += 15;
    else if (diff >= 3) score -= 25;
  }

  const fmt = String(animeObj.format || "").toUpperCase();
  const isMovieSubj = /剧场版|劇場版|MOVIE|映画/.test(`${subjPlatform} ${subject.name || ""}`);
  if (isMovieSubj && fmt === "MOVIE") score += 25;
  else if (!isMovieSubj && fmt === "TV") score += 20;
  else if (!isMovieSubj && fmt === "MOVIE") score -= 25;

  return score;
}

function extractThemesFromGqlAnime(animeObj, difficulty = "easy", knownMeta = null) {
  if (!animeObj) return [];
  const themes = Array.isArray(animeObj.animethemes) ? animeObj.animethemes : [];
  const wantType = difficulty === "hard" ? "ED" : "OP";

  const sortedThemes = [...themes]
    .filter((th) => th && (th.type === "OP" || th.type === "ED"))
    .sort((x, y) => {
      const xMatch = x.type === wantType ? 1 : 0;
      const yMatch = y.type === wantType ? 1 : 0;
      if (xMatch !== yMatch) return yMatch - xMatch;
      const xSeq = Number(x.sequence) || 1;
      const ySeq = Number(y.sequence) || 1;
      return difficulty === "hard" ? ySeq - xSeq : xSeq - ySeq;
    });

  const tracks = [];
  const seenLink = new Set();

  for (const th of sortedThemes) {
    const entries = Array.isArray(th.animethemeentries) ? th.animethemeentries : [];
    let pickedLink = "";
    for (const en of entries) {
      const nodes = Array.isArray(en?.videos?.nodes) ? en.videos.nodes : [];
      const sortedNodes = [...nodes].sort(
        (a, b) => (a?.overlap === "NONE" ? -1 : 1) - (b?.overlap === "NONE" ? -1 : 1)
      );
      for (const node of sortedNodes) {
        const link = node?.audio?.link;
        if (typeof link === "string" && link.startsWith("https://") && !seenLink.has(link)) {
          pickedLink = link;
          break;
        }
      }
      if (pickedLink) break;
    }
    if (!pickedLink) continue;
    seenLink.add(pickedLink);

    const seqNum = Number(th.sequence) || 1;
    const isPrimaryOp = th.type === "OP" && seqNum === 1;
    const isPrimaryEd = th.type === "ED" && seqNum === 1;
    const rawSongTitle =
      th.song?.title?.native ||
      (isPrimaryOp && knownMeta?.op) ||
      (isPrimaryEd && knownMeta?.ed) ||
      th.song?.title?.romaji ||
      "";

    const perfList = Array.isArray(th.song?.performances) ? th.song.performances : [];
    const artistNames = [];
    for (const p of perfList) {
      const n = p?.artist?.name?.native || p?.artist?.name?.main || "";
      if (n && !artistNames.includes(n)) artistNames.push(n);
    }
    const artistStr =
      artistNames.join(" / ") ||
      (isPrimaryOp && knownMeta?.opArtist) ||
      (isPrimaryEd && knownMeta?.edArtist) ||
      "";

    const seqLabel = th.sequence ? String(th.sequence) : "1";
    tracks.push({
      url: pickedLink,
      format: "ogg",
      isFullTheme: true,
      songTitle: rawSongTitle,
      artist: artistStr,
      relationLabel: th.type === "ED" ? `片尾曲 ED${seqLabel}` : `片头曲 OP${seqLabel}`,
      source: "AnimeThemes.moe 原版",
      externalUrl: animeObj.siteUrl || `https://animethemes.moe/anime/${animeObj.slug || ""}`,
    });

    if (tracks.length >= 3) break;
  }

  return tracks;
}

function finalizeAudioResult(subject, tracks, difficulty = "easy") {
  const animeOrig = String(subject.name || subject.name_cn || "").trim();
  const primary = tracks[0];
  const defaultRel = difficulty === "hard" ? "片尾曲 ED" : "片头曲 OP";
  const finalRelation = primary.relationLabel || defaultRel;
  const songDisplayName = toSimplifiedSync(primary.songTitle || `${finalRelation} 原声`);
  const finalArtist = toSimplifiedSync(primary.artist || "");
  const listenUrl =
    primary.externalUrl ||
    `https://animethemes.moe/search?q=${encodeURIComponent(animeOrig)}`;

  const m4aHints = tracks
    .slice(0, 2)
    .map((x) => ({ s: x.songTitle || songDisplayName, a: x.artist || finalArtist }))
    .filter((x) => x.s);

  return {
    videoIds: [],
    previewUrls: tracks.slice(0, 3).map((x) => x.url),
    m4aHints,
    relationLabel: finalRelation,
    songTitle: songDisplayName,
    artist: finalArtist,
    startSec: primary.isFullTheme ? 12 : 0,
    clipSeconds: BGM_CLIP_SECONDS[difficulty] || 30,
    ytMusicUrl: listenUrl,
    source: primary.source,
  };
}

function makeAudioCacheKey(subjectId, difficulty) {
  return `https://cache.bgm-guess.internal/animethemes-gql/v7/${subjectId}/${difficulty}`;
}

// V2 TURBO: Batch-resolve up to 5 known anime in a SINGLE AnimeThemes GraphQL HTTP request!
export async function prewarmKnownThemesBatch(subjects, difficulty = "easy") {
  if (!Array.isArray(subjects) || subjects.length === 0) return;
  const toQuery = [];
  for (const subj of subjects) {
    const known = BGM_EXACT_THEMES[Number(subj?.id)];
    if (!known) continue;
    if (typeof caches !== "undefined" && caches.default) {
      const hit = await caches.default.match(new Request(makeAudioCacheKey(subj.id, difficulty), { method: "GET" }));
      if (hit) continue;
    }
    toQuery.push({ subj, known });
    if (toQuery.length >= 5) break;
  }
  if (toQuery.length < 2) return;

  const selections = toQuery
    .map((item, idx) => `a${idx}: findAnimeByExternalSite(site: MAL, id: ${Number(item.known.malId)}) { ${ANIME_FIELDS_FRAGMENT} }`)
    .join("\n");
  const res = await fetchAnimeThemesGql(`query { ${selections} }`, {}, 5000).catch(() => ({ ok: false, data: null }));
  if (!res.ok || !res.data) return;

  await Promise.all(
    toQuery.map(async (item, idx) => {
      const raw = res.data[`a${idx}`];
      const animeObj = Array.isArray(raw) ? raw[0] : raw;
      const tracks = extractThemesFromGqlAnime(animeObj, difficulty, item.known);
      if (tracks.length === 0) return;
      const result = finalizeAudioResult(item.subj, tracks, difficulty);
      if (typeof caches !== "undefined" && caches.default) {
        await caches.default
          .put(
            new Request(makeAudioCacheKey(item.subj.id, difficulty), { method: "GET" }),
            new Response(JSON.stringify(result), {
              headers: { "Content-Type": "application/json", "Cache-Control": "public, max-age=604800" },
            })
          )
          .catch(() => {});
      }
    })
  );
}

async function queryAnimeThemesGraphQL(subject, knownMeta, difficulty = "easy") {
  if (knownMeta) {
    const query = `
      query($slug: String!, $malId: Int!) {
        byMal: findAnimeByExternalSite(site: MAL, id: $malId) { ${ANIME_FIELDS_FRAGMENT} }
        bySlug: anime(slug: $slug) { ${ANIME_FIELDS_FRAGMENT} }
      }
    `;
    const res = await fetchAnimeThemesGql(
      query,
      { slug: String(knownMeta.slug || "").replace(/-/g, "_"), malId: Number(knownMeta.malId) },
      4500
    );
    if (res.ok && res.data) {
      const candidates = [];
      if (Array.isArray(res.data.byMal)) candidates.push(...res.data.byMal);
      else if (res.data.byMal) candidates.push(res.data.byMal);
      if (res.data.bySlug) candidates.push(res.data.bySlug);
      for (const animeObj of candidates) {
        const tracks = extractThemesFromGqlAnime(animeObj, difficulty, knownMeta);
        if (tracks.length > 0) return { tracks, status: res.status };
      }
    }
    if (res.status !== 200) return { tracks: [], status: res.status };
  }

  const rawName = String(subject.name || "").trim();
  const cleanName = cleanSearchTitle(rawName);
  const terms = [...new Set([rawName, cleanName].filter((s) => s && s.length >= 2))];
  if (terms.length === 0) return { tracks: [], status: 0 };

  const searchQuery = `
    query($q: String!) {
      animePagination(search: $q, first: 6) {
        data { ${ANIME_FIELDS_FRAGMENT} }
      }
    }
  `;

  let lastStatus = 0;
  for (const term of terms) {
    const res = await fetchAnimeThemesGql(searchQuery, { q: term }, 4500);
    lastStatus = res.status || lastStatus;
    if (!res.ok || !res.data) {
      if (res.status === 429 || res.status >= 500) break;
      continue;
    }
    const list = Array.isArray(res.data?.animePagination?.data) ? res.data.animePagination.data : [];
    if (list.length === 0) continue;

    const ranked = list
      .map((a) => ({ anime: a, score: scoreGqlCandidate(a, subject) }))
      .filter((x) => x.score >= 45)
      .sort((a, b) => b.score - a.score);

    for (const item of ranked) {
      const tracks = extractThemesFromGqlAnime(item.anime, difficulty, knownMeta);
      if (tracks.length > 0) return { tracks, status: res.status };
    }
  }

  return { tracks: [], status: lastStatus };
}

async function queryAppleMusicJpFallback(songTitle, artist = "") {
  const cleanSong = String(songTitle || "").trim();
  if (!cleanSong || (cleanSong.length < 2 && !artist)) return { tracks: [], status: 0 };

  const primaryArtist = String(artist || "").split("/")[0].trim();
  const term = primaryArtist ? `${cleanSong} ${primaryArtist}` : cleanSong;
  const res = await fetchJsonWithStatus(
    `https://itunes.apple.com/search?term=${encodeURIComponent(term)}&country=jp&media=music&entity=song&limit=8`,
    2800
  );
  const results = Array.isArray(res.data?.results) ? res.data.results : [];
  const songNorm = normMatch(cleanSong);
  const artistNorm = normMatch(primaryArtist);

  const valid = [];
  for (const r of results) {
    if (!r || typeof r.previewUrl !== "string" || !r.previewUrl.startsWith("https://")) continue;
    const fullMeta = `${r.trackName || ""} ${r.collectionName || ""} ${r.artistName || ""}`;
    if (NON_ORIGINAL_RE.test(fullMeta)) continue;

    const tNorm = normMatch(r.trackName || "");
    const aNorm = normMatch(r.artistName || "");
    if (!tNorm || !songNorm) continue;
    const artistMatches = Boolean(
      artistNorm && aNorm && (aNorm.includes(artistNorm) || artistNorm.includes(aNorm))
    );
    const titleMatches =
      songNorm.length === 1
        ? tNorm === songNorm && artistMatches
        : tNorm === songNorm ||
          (songNorm.length >= 2 && tNorm.includes(songNorm)) ||
          (tNorm.length >= 2 && songNorm.includes(tNorm));
    if (!titleMatches) continue;

    valid.push({
      url: r.previewUrl,
      format: "m4a",
      isFullTheme: false,
      songTitle: r.trackName || cleanSong,
      artist: r.artistName || artist,
      source: "Apple Music 日区原唱",
      externalUrl: r.trackViewUrl || "",
      _score: (tNorm === songNorm ? 40 : 0) + (artistMatches ? 50 : 0),
    });
  }
  valid.sort((a, b) => b._score - a._score);
  return { tracks: valid.slice(0, 2), status: res.status };
}

export async function resolveAnimeAudio(subject, _relatedSubjects, difficulty = "easy") {
  let cacheReq = null;
  if (typeof caches !== "undefined" && caches.default) {
    cacheReq = new Request(makeAudioCacheKey(subject.id, difficulty), { method: "GET" });
    const cached = await caches.default.match(cacheReq);
    if (cached) return cached.json();
  }

  const animeOrig = String(subject.name || subject.name_cn || "").trim();
  const known = BGM_EXACT_THEMES[Number(subject.id)] || null;

  const atRes = await queryAnimeThemesGraphQL(subject, known, difficulty).catch(() => ({
    tracks: [],
    status: 0,
  }));

  let tracks = atRes.tracks || [];
  let appleStatus = 0;

  if (tracks.length === 0 && known) {
    const fallbackSong = difficulty === "hard" ? known.ed || known.op : known.op || known.ed;
    const fallbackArtist = difficulty === "hard" ? known.edArtist || known.opArtist : known.opArtist || known.edArtist;
    const appleRes = await queryAppleMusicJpFallback(fallbackSong, fallbackArtist).catch(() => ({
      tracks: [],
      status: 0,
    }));
    appleStatus = appleRes.status || 0;
    tracks = appleRes.tracks || [];
  }

  if (tracks.length === 0) {
    console.log(
      JSON.stringify({
        event: "animethemes_miss_v7",
        subjectId: subject.id,
        animeOrig,
        known: Boolean(known),
        statuses: { atGql: atRes.status, apple: appleStatus },
      })
    );
    return null;
  }

  const result = finalizeAudioResult(subject, tracks, difficulty);

  if (cacheReq && typeof caches !== "undefined" && caches.default) {
    await caches.default
      .put(
        cacheReq,
        new Response(JSON.stringify(result), {
          headers: {
            "Content-Type": "application/json",
            "Cache-Control": "public, max-age=604800",
          },
        })
      )
      .catch(() => {});
  }

  return result;
}
