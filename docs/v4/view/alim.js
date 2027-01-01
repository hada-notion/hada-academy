// 알림톡 미리 보기 — 받는 사람의 카카오톡 대화방에 보이는 그대로 그린다. 값을 받아 글만 돌려준다(어느 메뉴 · 어느 서식인지 모른다).
//   alimHtml({ from 보내는 채널 이름, body 서식 본문(#{변수} 그대로), buttons [{ name }] 서식의 버튼(5개까지), vars { 변수 이름: 값 } 채울 값(없는 변수는 #{이름} 그대로 — 색으로 표시), time "오후 2:30" }) → 글
//   채널 얼굴 = 보내는 채널 이름이 관 이름이면 그 관이 올린 로고(icons/logos.js 가 이름으로 입힘 — 대표 261228), 없으면 첫 글자
//   서식의 꼴 = 서버 notice_templates 의 body · buttons(서버 저장소 supabase/functions/_shared/design.mjs)
// 모양: 카카오톡 알림톡 말풍선 — 대화방 바탕 · 채널 프로필 · 노란 머리 「알림톡 도착」 · 본문 · 회색 버튼 · 말풍선 옆 시각. 색은 카카오톡의 것이라 값 사전(values.css)의 알림톡 값만 쓴다
import { css, esc, style } from "../core/dom.js?v=8d0b251a";

const alimCss = css`
.al{box-sizing:border-box;width:100%;height:100%;overflow-y:auto;scrollbar-gutter:stable both-edges;padding:var(--간격-틀) var(--간격-묶음);background:var(--알림톡-방);font-family:var(--글꼴-기본);color:var(--알림톡-글)}
.al-m{display:flex;align-items:flex-start;gap:var(--간격-기본);max-width:var(--알림톡-폭);margin:0 auto;padding-right:calc(var(--크기-36) + var(--간격-기본))}   /* 말풍선 기준으로 양쪽 여백이 같게 — 오른쪽을 프로필 그림 폭만큼 띄움(대표 261229) */
.al-p{flex:none;width:var(--크기-36);height:var(--크기-36);border-radius:var(--모서리-12);background:var(--알림톡-머리);display:grid;place-items:center;font-size:var(--글자-14);font-weight:var(--굵기-700)}
.al-p{position:relative;overflow:hidden}
.al-p .al-g.lk-m{position:absolute;inset:0;width:100%;height:100%;border-radius:0;background-color:var(--회색-1)}   /* 로고 규칙(icons/logos.js)이 주는 작은 아이콘 크기를 이기고 프로필 칸을 꽉 채움 */
.al-c{flex:1;min-width:0}
.al-n{margin-bottom:var(--간격-붙임);font-size:var(--글자-12)}
.al-r{display:flex;align-items:flex-end;gap:var(--간격-붙임)}
.al-b{flex:1;min-width:0;background:var(--회색-1);border-radius:var(--모서리-12);overflow:hidden}
.al-h{padding:var(--간격-기본) var(--간격-칸여백);background:var(--알림톡-머리);font-size:var(--글자-13);font-weight:var(--굵기-700)}
.al-t{padding:var(--간격-칸여백);font-size:var(--글자-14);line-height:1.55;white-space:pre-wrap;overflow-wrap:anywhere}
.al-t mark{background:var(--강조-연한바탕);color:var(--강조);border-radius:var(--모서리-2)}
.al-e{margin:0 var(--간격-칸여백);padding:var(--간격-칸여백) 0 var(--간격-기본);border-bottom:var(--선-1) solid var(--회색-2);font-size:var(--글자-16);font-weight:var(--굵기-700);line-height:1.35}
.al-f{padding:0 var(--간격-칸여백) var(--간격-칸여백);font-size:var(--글자-12);color:var(--회색-5);white-space:pre-wrap;overflow-wrap:anywhere}
.al-k{display:flex;flex-direction:column;gap:var(--간격-6);padding:0 var(--간격-칸여백) var(--간격-칸여백)}
.al-k span{height:var(--크기-36);border-radius:var(--모서리-6);background:var(--알림톡-버튼);display:grid;place-items:center;font-size:var(--글자-13);font-weight:var(--굵기-500)}
.al-w{flex:none;font-size:var(--글자-11);opacity:.7}
.al-all{height:100%;overflow-y:auto;scrollbar-gutter:stable both-edges;background:var(--알림톡-방)}   /* 여러 통을 한 방에 이어 보임 */
.al-all>.al{height:auto;overflow:visible;scrollbar-gutter:auto}
.al-all>.al+.al{padding-top:0}
`;
const fill = (t, V) => esc(t).replace(/#\{([^}]*)\}/g, (m, k) => (V && V[k] != null && V[k] !== "" ? esc(V[k]) : "<mark>" + m + "</mark>"));   /* 못 채운 변수는 그대로 보이게 */
/* 서식 글의 꼴(카카오 강조 표기형 그대로): 첫 줄이 짧은 제목이고 다음 줄이 비면 강조 제목(큰 글씨 + 구분선), 끝 줄이 빈 줄 뒤의 문의 줄(전화 그림으로 시작)이면 하단 정보(회색 작은 글씨) */
function cut(t) {
  const L = String(t || "").split("\n"); let head = "", foot = "";
  if (L.length > 2 && L[0].trim() && L[0].length <= 24 && !L[1].trim() && !/^\[|#\{/.test(L[0])) { head = L.shift(); L.shift(); }
  const n = L.length; if (n > 2 && !L[n - 2].trim() && /^[\u{1F4DE}\u260E]/u.test(L[n - 1].trim())) { foot = L.pop(); L.pop(); }
  return { head, body: L.join("\n"), foot };
}
export function alimHtml(o) {
  style(alimCss); const C = cut(o.body);
  return '<div class="al" data-part="알림톡 미리 보기"><div class="al-m"><div class="al-p" aria-hidden="true">' + esc((o.from || "").slice(0, 1)) + (o.from ? '<span class="al-g lk-m" data-b="' + esc(o.from) + '"></span>' : "") + '</div><div class="al-c"><div class="al-n">' + esc(o.from || "") + '</div><div class="al-r"><div class="al-b"><div class="al-h">알림톡 도착</div>' + (C.head ? '<div class="al-e">' + esc(C.head) + "</div>" : "") + '<div class="al-t">' + fill(C.body, o.vars) + "</div>" + (C.foot ? '<div class="al-f">' + fill(C.foot, o.vars) + "</div>" : "") +
    ((o.buttons || []).length ? '<div class="al-k">' + o.buttons.map((b) => "<span>" + fill(b.name || "", o.vars) + "</span>").join("") + "</div>" : "") + "</div>" + (o.time ? '<span class="al-w">' + esc(o.time) + "</span>" : "") + "</div></div></div></div>";
}
