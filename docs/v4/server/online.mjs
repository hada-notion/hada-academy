// 지금 접속한 사람 — 같은 관 직원끼리 이름 · 직책 · 보는 메뉴를 주고받는다. 보여 주기만 하고 저장 · 권한에는 쓰지 않는다.
//   online(room, paint) → { enter([관 id], 나 { name, role }) 그 관들에 들어감(빈 목록 = 모두 나감 · 전체 관이면 관 모두), look({ menu 열쇠, where 이름 }) 보는 메뉴를 알림, list() → [{ key, name, role, menu, where, me }] 나 먼저 · 이름순 }
//     wrote() 내가 저장했음을 같은 관에 알림(무엇인지는 싣지 않음 — 받은 쪽이 제 권한으로 다시 읽음), heard() 남이 저장함
//     room(통로 이름, 받는 함수(지금 모두, 내 열쇠), 지나가는 말을 받는 함수) → { say(값), send(값), stop() } = server/server.js
//   paced(간격, 일) → 부르는 함수: 잇달아 불러도 간격마다 한 번 · 마지막 것은 꼭 함
// 약속 원본: 서버 저장소 docs/화면-창구-연결.md 판 66 · 옛 화면 tools/server.js 접속자 표시
export function paced(gap, f) { let last = -gap, wait = 0; return () => { if (wait) return; wait = setTimeout(() => { wait = 0; last = Date.now(); f(); }, Math.max(0, last + gap - Date.now())); }; }
export function online(room, paint, heard) {
  const ROOMS = new Map(); let me = {}, look = {};
  const say = (x) => x.room.say(Object.assign({}, me, look, { at: Date.now() }));
  function join(b) { const x = { all: {}, mine: "" }; ROOMS.set(b, x); x.room = room("presence:" + b + ":students", (all, mine) => { if (ROOMS.get(b) !== x) return; Object.assign(x, { all, mine }); paint(); }, (m) => { if (m && m.wrote && heard && ROOMS.get(b) === x) heard(); }); say(x); }
  return {
    enter(ids, who) { me = who || {}; ROOMS.forEach((x, b) => { if (!ids.includes(b)) { ROOMS.delete(b); x.room.stop(); } }); ids.forEach((b) => (ROOMS.has(b) ? say(ROOMS.get(b)) : join(b))); },
    wrote() { ROOMS.forEach((x) => x.room.send({ wrote: true })); },
    look(o) { if (o.menu === look.menu && o.where === look.where) return; look = { menu: o.menu, where: o.where }; ROOMS.forEach(say); },
    list() {
      const P = new Map();   /* 한 사람이 창을 여럿 열었거나 여러 관에 있으면 가장 나중 것 하나 */
      ROOMS.forEach((x) => Object.entries(x.all).forEach(([key, L]) => L.forEach((v) => { const was = P.get(key); if (v.name && (!was || (v.at || 0) >= was.at)) P.set(key, { key, name: String(v.name), role: v.role || "", menu: v.menu || "", where: v.where || "", at: v.at || 0, me: key === x.mine }); })));
      return [...P.values()].sort((a, b) => b.me - a.me || a.name.localeCompare(b.name, "ko"));
    },
  };
}
