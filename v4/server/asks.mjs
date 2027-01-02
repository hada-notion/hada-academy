// 저장 전에 물을 것이 있는 일(수강 추가 · 클래스 이동 — 정원을 넘을 때). 진짜 연결(server.js) · 시험판 · 체험판이 같이 씀
//   asking(보내기, () => 확인 창) → 보내기(op) : asks 를 붙여 보내면 서버가 저장하지 않고 ask 로 답함 → 확인 창으로 묻고, 누르면 asks 없이 다시 보냄. 확인 창이 없으면 그대로 보냄
// 기준: 서버 저장소 docs/결정/화면/정원-초과는-묻고-저장.md
const asks = (op) => op.op === "moveClass" || (op.op === "create" && Array.isArray(op.items) && op.items.some((x) => x && x.t === "enrollments"));
export const asking = (send, box) => async (op) => {
  const ask = box(); if (!ask || !asks(op)) return send(op);
  const r = await send(Object.assign({ asks: true }, op)); if (!r || r.ok || !r.ask) return r;
  return (await ask(r.ask)) ? send(op) : { ok: false, why: r.ask.ok + "하지 않았습니다" };
};
