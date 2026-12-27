// 메뉴 위 탭의 숫자 — 그 탭에 있는 줄 수. 어느 탭이든 똑같이 붙이고, 끝난 것 · 기록이 계속 쌓이는 탭에만 붙이지 않음(그 이름이 여기 한 곳).
//   counts(메뉴 구성 { key, piled }, 탭 이름) → 숫자를 붙일 탭인가
// 기준: 서버 저장소 docs/결정/화면/탭-숫자-없음.md(대표 261224)
const ENDED = ["퇴원", "퇴사", "종강", "종료", "완료", "미사용", "승인", "반려", "취소", "이전 공지"], SET = "설정/";
/* 기록이 계속 쌓이는 메뉴 = 메뉴 명세의 piled(서버 선언 data-decl.mjs PILED) — 메뉴 이름으로 가르지 않음 */
export const counts = (m, tab) => !ENDED.includes(tab) && !m.piled && !m.key.startsWith(SET);
