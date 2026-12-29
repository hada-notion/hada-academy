// 채팅 부품이 틀(app.js)에서 빌려 쓰는 것 — 방은 메뉴 구성 안에서 만들어져 틀을 모르므로 여기에 걸어 둔다(app.js 가 채움).
//   HOOK = { ask(글) → Promise<[{ kind, rows [{ t 제목, s, to }] }]> 전체 검색과 같은 결과, url(to) → 그 자료의 주소(#/…), go(주소) 그 자료로,
//            where() 지금 연 방 이름, branch() 지금 관 id(전체 관이면 null), wrote(표 이름들) 저장한 뒤 화면이 다시 읽게 }
export const HOOK = {};
