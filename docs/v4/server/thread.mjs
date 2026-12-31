// 줄 하나의 댓글 방 — 읽기 · 달기 · 반응 · 해결 · 지우기. 피드와 보조창이 같은 방을 보면 같은 한 벌을 쓴다.
//   threads(창구) → (표 이름, 줄 id) → { m 방, off() 그만 씀 }
//     m = { state() "" 읽는 중 | "ok" | "no", why() 못 읽은 까닭, rows() 서버가 준 차례, load() 처음 한 번, watch(fn) → 그만 부르는 함수, post(글, 답글 달 댓글, 멘션할 직원 id 들), edit(id, 글) 내 글 수정, claude(부른 댓글 id, { where, branch }) @클로드 — 서버가 그 방에 답글을 달고 { ok, id, plan, used }, react(id, 종류), resolve(id, 켬), drop(id) } 일은 모두 → Promise{ ok, why }
//   tree(줄들) → [{ x 첫 댓글, re [답글] }] — 첫 댓글을 못 받은 답글은 첫 댓글처럼
// 창구 원본: 서버 저장소 docs/화면-창구-연결.md 판 97(thread …)
import { shared } from "./side-rows.mjs?v=07ea50a0";
export const LIKE = "좋아요";
/* 반응 셋(원본 Full.dc.html 채팅 틀) — kind 는 서버에 남는 이름, tone 은 내가 누른 것의 색 */
export const RX = [{ kind: LIKE, icon: "like", tone: "a" }, { kind: "고마워요", icon: "heart", tone: "r" }, { kind: "확인했어요", icon: "okc", tone: "g" }];
const NET = "저장하지 못했어요 · 인터넷 연결을 확인해 주세요";
export const threads = (call) => { const at = shared((k) => thread(call, JSON.parse(k))); return (t, id) => at(JSON.stringify({ t, id })); };
export function tree(rows) {
  const top = new Map(); rows.filter((x) => !x.reply_to || !rows.some((y) => y.id === x.reply_to)).forEach((x) => top.set(x.id, { x, re: [] }));
  rows.forEach((x) => { if (!top.has(x.id) && top.has(x.reply_to)) top.get(x.reply_to).re.push(x); }); return [...top.values()];
}
function thread(call, room) {
  let st = "", why = "", rows = [], seq = 0, first = null; const eyes = new Set(), ask = (op) => Promise.resolve(call(op)).then((r) => r || { ok: false }, () => ({ ok: false, why: "net" }));
  async function read() {
    const n = ++seq, r = await ask({ op: "thread", room }); if (n !== seq) return;
    if (r.ok) { rows = r.rows; st = "ok"; } else if (st !== "ok") { st = "no"; why = r.why === "net" ? "" : r.why || ""; } eyes.forEach((f) => f());
  }
  const run = async (op) => { const r = await ask(op); if (r.ok) { await read(); return r; } return { ok: false, why: !r.why || r.why === "net" ? NET : r.why }; };
  return {
    state: () => st, why: () => why, rows: () => rows, load: () => first || (first = read()), watch(f) { eyes.add(f); return () => eyes.delete(f); },
    post: (body, to, who) => run(Object.assign({ op: "threadPost", room, body }, to ? { replyTo: to } : {}, who && who.length ? { mentions: who } : {})), claude: (id, x) => run(Object.assign({ op: "claudeReply", room, id }, x)), call, react: (id, kind) => run({ op: "threadReact", id, kind: kind || LIKE }), edit: (id, body) => run({ op: "threadEdit", id, body }), resolve: (id, on) => run({ op: "threadResolve", id, on }), drop: (id) => run({ op: "threadDrop", id }),
  };
}
