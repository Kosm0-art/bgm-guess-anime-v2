import { UI_HEAD } from "./ui_head.js";
import { UI_CORE } from "./ui_core.js";
import { UI_BGM } from "./ui_bgm.js";
import { UI_DAILY } from "./ui_daily.js";
import { UI_SOLO } from "./ui_solo.js";
import { UI_ROOM } from "./ui_room.js";

const TEMPLATE = [UI_HEAD, UI_CORE, UI_BGM, UI_DAILY, UI_SOLO, UI_ROOM].join("\n");

export function renderHtml(bootstrap) {
  const safeJson = JSON.stringify(bootstrap).replace(/</g, "\\u003c");
  return TEMPLATE.replace("__BOOTSTRAP_JSON__", safeJson);
}
