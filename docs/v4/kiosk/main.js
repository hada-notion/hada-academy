// 키오스크를 서버와 이음 — 주소 ?k=<관의 키오스크 열쇠>(설정에서 켜고, 열쇠를 새로 내면 옛 주소는 닫힘). 로그인 없이 열리는 화면이라 공개 창구만 부른다
//   창구: view(학원 · 관 이름) · find(번호 끝 네 자리 → 그 번호의 학생과 오늘 수업, 이름은 가려서) · mark(등원 · 하원 기록)
import { SERVER } from "../server/address.mjs?v=2519d3a4";
import { start } from "./kiosk.js?v=2519d3a4";
const k = new URLSearchParams(location.search).get("k") || "";
async function call(body) {
  let r; try { r = await fetch(SERVER.url + "/functions/v1/academy-guardian", { method: "POST", headers: { "content-type": "application/json", apikey: SERVER.key }, body: JSON.stringify(Object.assign({ kiosk: k }, body)), cache: "no-store", referrerPolicy: "no-referrer" }); } catch (e) { return { ok: false }; }
  return r.json().catch(() => ({ ok: false }));
}
start({ box: document.getElementById("app"), source: {
  head: () => call({ op: "view" }).then((x) => ({ academy: x && x.ok ? [x.academy, x.branch && x.branch.name].filter(Boolean).join(" · ") : "", closed: !(x && x.ok) })),
  find: (digits) => call({ op: "find", digits }).then((x) => ({ rows: (x && x.rows) || [], why: x && x.ok ? "" : (x && x.why) || "지금은 확인하지 못했습니다 · 잠시 뒤에 다시 눌러 주세요" })),
  mark: ({ digits, student, lesson, type }) => call({ op: "mark", digits, student, lesson, type }).then((x) => ({ ok: !!(x && x.ok), done: !!(x && x.again), at: x && x.at, why: x && x.why })),
} });
