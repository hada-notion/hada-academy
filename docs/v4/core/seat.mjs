// 탭의 자리 — 딸린 탭 S 를 탭들 T 에 놓음. after(앞에 올 탭의 이름)가 적힌 것은 그 탭 바로 다음, 나머지는 at 자리(처음 값 = 끝). 보조창과 개별 페이지가 같이 씀(차례가 같게).
export function tabSeat(T, S, at = T.length) {
  const L = T.slice(0, at).concat(S.filter((s) => !s.after || !T.some((t) => t.label === s.after)), T.slice(at));
  S.filter((s) => s.after && !L.includes(s)).forEach((s) => L.splice(L.findIndex((t) => t.label === s.after) + 1, 0, s)); return L;
}
