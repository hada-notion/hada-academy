// 하다 소식 파일에서 쉬는 날을 받는다 — 하루 한 번. 주소는 납품판 첫 파일의 <meta name="hada-news">(없으면 아무것도 안 함). 읽기만 하고 학원 것은 보내지 않는다. 못 받으면 넣어 둔 목록 그대로
//   newsDays() → Promise 쉬는 날이 바뀌었나
// 규칙: 서버 저장소 docs/결정/배포/업데이트는-학원이-받으러-온다.md
import { learn } from "./holidays.mjs?v=1f2467d3";
const KEEP = "hada-v4-news", DAY = 86400000;
const kept = (box) => { try { return JSON.parse(box.getItem(KEEP)) || {}; } catch (e) { return {}; } };
export async function newsDays({ url = (document.querySelector('meta[name="hada-news"]') || {}).content, box = localStorage, get = fetch, now = Date.now() } = {}) {
  if (!url) return false; const old = kept(box), moved = learn(old.holidays); if (now - (old.at || 0) < DAY) return moved;
  try { const r = await get(url, { credentials: "omit", referrerPolicy: "no-referrer" }); if (!r.ok) return moved; const n = await r.json(); box.setItem(KEEP, JSON.stringify({ at: now, holidays: n.holidays || {} })); return learn(n.holidays) || moved; } catch (e) { return moved; }
}
