// 하단바가 보일 것 둘 — 편집 단추(info/mode.mjs) 옆에 놓임.
//   BAR.acts(owner, [{ label 「완료 8줄」, run }]) 고른 여러 줄에 할 일 — 줄 메뉴와 같은 일. 빈 목록 = 치움(놓은 자리의 것만) · BAR.list() · BAR.run(n)
//   BAR.save(약속) 저장을 보낸 때 — SLOW ms 를 넘기면 saving() = true, 모두 끝나면 false · BAR.watch(fn) → 끊기
//   BAR.posts(owner, { on() 지금 피드를 보는가, fix() 고른 글 수정 } 또는 null) — 피드 = 글마다 「수정」 → 「게시」라 「편집」 단추를 두지 않음(대표 261231) · BAR.post() → 지금 것 · BAR.again() = 달라졌으면 다시 그리게
// 기준: 서버 저장소 docs/결정/화면/하단바.md
const SLOW = 500, MOST = 4;   /* 한 줄에 놓는 단추 수 — 넘는 것은 줄 메뉴에 */
let own = null, list = [], late = 0, was = false;
const posts = new Map();
const subs = new Set(), tell = () => [...subs].forEach((f) => f()), words = (L) => L.map((x) => x.label).join("|");
export const BAR = {
  acts(o, L) { if (!L.length && own !== o) return; const was = words(list); own = L.length ? o : null; list = L.slice(0, MOST); if (words(list) !== was) tell(); },
  list: () => list,
  run: (n) => list[n] && list[n].run(),
  posts(o, x) { if (x) posts.set(o, x); else posts.delete(o); },
  post() { const x = [...posts.values()].find((p) => p.on()); was = !!x; return x || null; },
  again() { const a = was; if (!!BAR.post() !== a) tell(); },
  saving: () => late > 0,
  save(p) { let on = false; const t = setTimeout(() => { on = true; if (++late === 1) tell(); }, SLOW), end = () => { clearTimeout(t); if (on && --late === 0) tell(); }; p.then(end, end); return p; },
  watch(f) { subs.add(f); return () => subs.delete(f); },
};
