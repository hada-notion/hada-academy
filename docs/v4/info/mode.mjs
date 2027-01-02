// 읽기 모드 · 편집 모드 한 곳 — 표 · 보조창 · 개별 페이지가 같은 모드를 쓴다(대표 261227 "모든 수정은 … 편집 버튼을 눌러야만 · 어떤 페이지로 들어오든 동일").
//   MODE.on() 지금 편집 모드인가 · set(켬) · watch(fn) → 끊기 · touch() 다시 그리게 알림
//   join(ed) → 빠지기 — 모아 두었다가 저장하는 곳(보조창 · 개별 페이지의 정보). ed = { count() 바꾼 값 수, save() → Promise 모두 저장, drop() 모두 버림, lack() 꼭 적을 칸이 비어 끝낼 수 없으면 알리고 true(없어도 됨) }
//   count() 모아 둔 값 수 · save() 모두 저장하고 읽기 모드로 · cancel() 모두 버리고 읽기 모드로
// 기준: 서버 저장소 docs/결정/화면/읽기-모드와-편집-모드.md
let on = false, saving = false, stay = false, how = "";
const subs = new Set(), eds = new Set(), tell = () => [...subs].forEach((f) => f());
export const MODE = {
  on: () => on,
  set(v) { if (!!v !== on) { on = !!v; tell(); } },
  watch(f) { subs.add(f); return () => subs.delete(f); },
  touch: tell,
  how: () => how,   /* 읽기 모드로 온 까닭 — "save" 저장 · 완료, "cancel" 취소 */
  join(ed) { eds.add(ed); return () => { eds.delete(ed); }; },
  count: () => [...eds].reduce((a, e) => a + e.count(), 0),
  saving: () => saving,   /* [저장]이 도는 중 — 이때 나가는 값은 다시 모아 두지 않고 바로 보냄(정보 줄의 값이 표의 모아 두기로 들어가 버려지지 않게) */
  /* 연결이 끊겨 못 보낸 값을 다시 모아 둔 곳이 부름 = 편집 모드에 머묾(저장이 도는 중이면 끝난 뒤에도) */
  keep() { stay = saving; MODE.set(true); },
  /* 꼭 적을 칸이 빈 새 줄이 있으면 까닭을 알리고(ed.lack) 편집 모드에 머묾 — 빈 줄만 남긴 채 끝나지 않게. 다른 줄에서 고친 값은 먼저 저장함 */
  async save() { saving = true; stay = false; try { for (const e of [...eds]) await e.save(); } finally { saving = false; } if ([...eds].some((e) => e.lack && e.lack())) { tell(); return; } on = stay; how = "save"; tell(); },
  cancel() { [...eds].forEach((e) => e.drop()); on = false; how = "cancel"; tell(); },
};
