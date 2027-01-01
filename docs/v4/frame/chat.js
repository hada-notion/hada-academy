// 채팅 칸(오른쪽) — 접힘 = 아이콘 줄, 펴짐 = 열어 둔 줄의 방(room) 또는 채팅 목록(list). chat({ open, nar, name, path, icon, room 열어 둔 줄의 방 열쇠, list { st "" 읽는 중 | "ok" | "no", why, tab 고른 탭 번호, tabs [탭 이름], none [빈 글, 덧글], rows [{ icon, name, type 꼬리표, body, when, unread }] } }) → 글 · nar = 좁은 꼴(접힘 줄 없음 — 상단바 채팅 아이콘으로 엶)
//   눌림 이름(data-act): chat(펴기 · 접기) · chatclaude(목록 맨 위 Claude 방 — list.pin { icon, name, body }) · chatlist(채팅 목록으로) · chatroom(목록의 줄 → 그 방, data-i) · chattab(목록 탭, data-i)
// 원본: project/Full.dc.html ▼틀:채팅 227~346줄 — 접힘 줄 337~344 · 스레드 머리 243~249 · 대화 자리 254~256 · 입력 칸 294~303
// 첫 배포에 두지 않는 것(원본에는 있음): 대화 안 검색 · 알림 끄기 · 입력 도구 · 화면 가리키기 — 일이 생길 때 놓는다(대표 261230)
import { css, esc } from "../core/dom.js?v=dbd033a1";
import { icon } from "../icons/icon.js?v=dbd033a1";
import { gripHtml } from "../page/aside.js?v=dbd033a1";
export const chatCss = css`
.ch{grid-column:3;grid-row:2;display:flex;min-height:0;min-width:0}
.ch-rail,.ch-open{flex:none;box-sizing:border-box;display:flex;flex-direction:column;background:var(--회색-1);border-left:var(--선-테두리)}
.ch-rail{position:relative;z-index:var(--층-팝오버);width:100%;align-items:center;gap:var(--간격-10);padding:var(--간격-칸여백) 0;overflow:hidden}
.ch-ri{position:relative;width:var(--크기-40);height:var(--크기-40);flex:none;border:0;border-radius:var(--모서리-4);background:var(--강조-연함);color:var(--강조-진함);display:flex;align-items:center;justify-content:center;cursor:pointer}
.ch-ri:hover{background:var(--강조-연한바탕)}
.ch-ri.ai{background:var(--주황-2);color:var(--주황-7)}
.ch-ri>.ch-n,.ch-more>.ch-n{position:absolute;top:calc(var(--간격-6) * -1);right:calc(var(--간격-6) * -1)}
.ch-ri[hidden],.ch-more[hidden],.ch-more>.ch-n:empty{display:none}
.ch-more{position:relative;flex:none;min-width:var(--크기-40);height:var(--크기-24);padding:0 var(--간격-기본);border:0;border-radius:var(--모서리-둥근);background:var(--회색-2);color:var(--회색-7);font-family:inherit;font-size:var(--글자-12);font-weight:var(--굵기-600);cursor:pointer}   /* 가려진 방 수(대표 261230 시안 「나」) — 누르면 펴짐 */
.ch-more:hover{background:var(--회색-3)}
.ch-open{position:relative;width:100%;min-height:0}
.ch-open>.as-rs{z-index:var(--층-고정-위)}   /* 끌기 선은 칸 전체 높이에(대표 261230) — 머리(층-채팅-머리)와 아래 쓰는 칸(층-고정)에 가리지 않게 그 위로 */
[data-nar="1"] .ch-open>.as-rs{display:none}   /* 휴대폰 꼴(시트)에는 폭 손잡이 없음 */
.ch-head{position:relative;z-index:var(--층-채팅-머리);padding:var(--간격-칸여백) var(--간격-20) var(--간격-기본);background:var(--회색-1);display:flex;flex-direction:column;gap:var(--간격-기본);border-bottom:var(--선-구분)}
.ch-top{display:flex;align-items:center;justify-content:space-between;height:var(--크기-36)}
.ch-top .tbn{margin-right:calc(var(--간격-6) * -1)}
.ch-back{height:var(--크기-36);padding:0 var(--간격-기본) 0 0;border:0;border-radius:var(--모서리-4);background:transparent;cursor:pointer;font-family:inherit;font-size:var(--글자-14);font-weight:var(--굵기-500);color:var(--회색-8);display:flex;align-items:center;gap:var(--간격-2)}
.ch-th{display:flex;align-items:center;gap:var(--간격-10)}
.ch-ic{width:var(--크기-36);height:var(--크기-36);flex:none;border-radius:var(--모서리-4);background:var(--강조-연함);color:var(--강조-진함);display:flex;align-items:center;justify-content:center}
.ch-nm{flex:1;min-width:0;display:flex;flex-direction:column;line-height:1.35}
.ch-go{align-self:flex-start;max-width:100%;min-width:0;display:inline-flex;align-items:center;gap:var(--간격-붙임);padding:0;border:0;background:transparent;font-family:inherit;font-size:var(--글자-14);font-weight:var(--굵기-700);color:var(--회색-9);cursor:pointer;text-align:left}
.ch-go span{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.ch-go svg{flex:none;color:var(--회색-6)}
.ch-path{font-size:var(--글자-12);color:var(--회색-6);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.ch-scroll{scrollbar-gutter:stable;flex:1;min-height:0;overflow:auto;padding:var(--간격-칸여백) var(--간격-묶음);display:flex;flex-direction:column;gap:var(--간격-10)}
.ch-none{border:var(--선-점선);border-radius:var(--모서리-4);padding:var(--간격-틀) var(--간격-묶음);text-align:center;font-size:var(--글자-13);line-height:1.7;color:var(--회색-6)}
.ch-none b{display:block;font-size:var(--글자-14);font-weight:var(--굵기-700);color:var(--회색-9);margin-bottom:var(--간격-붙임)}
.ch-scroll.rm{padding:0;gap:0}
.ch-room{flex:1;display:flex;flex-direction:column}
.ch-head.ls{padding-bottom:0;gap:var(--간격-6)}
.ch-lt{font-size:var(--글자-16);font-weight:var(--굵기-700);color:var(--회색-9)}
.ch-tabs{display:flex;gap:var(--간격-붙임)}
.ch-tab{height:var(--크기-40);padding:0 var(--간격-칸여백);border:0;border-bottom:var(--선-굵게) solid transparent;background:transparent;font-family:inherit;font-size:var(--글자-13);font-weight:var(--굵기-500);color:var(--회색-6);white-space:nowrap;cursor:pointer}
.ch-tab[aria-selected="true"]{border-bottom-color:var(--강조);font-weight:var(--굵기-700);color:var(--회색-9)}
.ch-scroll.ls{padding:var(--간격-기본) var(--간격-칸여백);gap:var(--간격-2)}
.ch-r{width:100%;min-height:var(--크기-64);box-sizing:border-box;flex:none;display:flex;align-items:center;gap:var(--간격-10);padding:var(--간격-기본);border:0;border-radius:var(--모서리-4);background:transparent;font-family:inherit;text-align:left;cursor:pointer}
.ch-r:hover{background:var(--회색-2)}
.ch-rt{flex:1;min-width:0;display:grid;line-height:1.4}
.ch-r1{display:flex;align-items:center;gap:var(--간격-6);min-width:0}
.ch-r1 b{min-width:0;font-size:var(--글자-14);font-weight:var(--굵기-700);color:var(--회색-9);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.ch-r1 i{flex:none;font-style:normal;padding:var(--간격-1) var(--간격-6);border-radius:var(--모서리-4);background:var(--회색-2);font-size:var(--글자-12);color:var(--회색-8)}
.ch-r2{font-size:var(--글자-13);color:var(--회색-6);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.ch-re{flex:none;align-self:flex-start;display:flex;flex-direction:column;align-items:flex-end;gap:var(--간격-붙임);font-size:var(--글자-12);color:var(--회색-6)}
.ch-n{min-width:var(--크기-18);height:var(--크기-18);box-sizing:border-box;display:flex;align-items:center;justify-content:center;padding:0 var(--간격-5);border-radius:var(--모서리-둥근);background:var(--빨강-6);font-style:normal;font-size:var(--글자-11);font-weight:var(--굵기-700);color:var(--회색-1)}
`;
const foldBtn = '<button type="button" class="tbn mid" data-act="chat" aria-label="채팅 접기" title="채팅 접기 (Alt+\\)">' + icon("fold", 18, 2) + "</button>";   /* 방 · 목록 머리가 같이 씀 */
/* 접힌 바(대표 261230): 폭 = 왼쪽 접힌 사이드바와 같게 · 펴기 → Claude → 방(안 읽은 것 먼저 · 최근 순). 아이콘을 누르면 그 방 · 목록은 펴기로(「전체」 단추는 뺌 — 펴기와 같은 일, 대표 261230) */
const railBtn = (act, ic, name, n, more, sub) => '<button type="button" class="ch-ri' + (act === "chatclaude" ? " ai" : "") + '" data-act="' + act + '"' + (more || "") + ' aria-label="' + esc(name) + (n ? " · 안 읽은 글 " + n + "개" : "") + '" data-tip="' + esc(name) + '" data-tip-sub="' + esc(sub || "") + '">' + icon(ic, 18) + (n ? '<em class="ch-n" aria-hidden="true">' + n + "</em>" : "") + "</button>";
const rail = (R, more) => '<aside class="ch-rail" data-more="' + ((more || {}).n || 0) + '" data-un="' + ((more || {}).un || 0) + '" aria-label="채팅 스레드 목록 (접힘)"><button type="button" class="tbn mid" data-act="chat" aria-label="채팅 펴기" title="채팅 펴기 (Alt+\\)">' + icon("unfold", 18, 2) + "</button>" + railBtn("chatclaude", "spark", "Claude", "", "", "자료를 읽어 답하고 수정을 제안합니다") + (R || []).map((r, i) => railBtn("chatroom", r.icon, r.name, r.unread, ' data-rail="1" data-un="' + (r.un || 0) + '" data-i="' + i + '"', [[r.path || r.type, r.unread ? "안 읽은 글 " + r.unread + "개" : ""].filter(Boolean).join(" · "), (r.body || "").split("\n")[0]].filter(Boolean).join("\n"))).join("") + '<button type="button" class="ch-more" data-act="chat" hidden><span></span><em class="ch-n" aria-hidden="true"></em></button></aside>';
/* 접힌 바 맞추기: 높이에 들어가는 만큼만 그리고, 가려진 방(8개 밖 + 높이로 가린 것)의 수를 맨 아래 알약에 · 그 방들의 안 읽은 글 수를 배지로. 틀을 놓은 뒤 · 창 크기가 바뀐 뒤 부름 */
export function railFit(root) {
  const rail = root.querySelector(".ch-rail"); if (!rail) return;
  const B = [...rail.querySelectorAll("[data-rail]")], pill = rail.querySelector(".ch-more"); let n = +rail.dataset.more || 0, un = +rail.dataset.un || 0, cut = 0;
  const show = () => { pill.hidden = !n; pill.firstChild.textContent = "+" + n; pill.lastChild.textContent = un > 99 ? "99+" : un ? String(un) : ""; const t = "방 " + n + "개 더" + (un ? " · 안 읽은 글 " + un + "개" : ""); pill.setAttribute("aria-label", t + " · 채팅 펴기"); pill.dataset.tip = t; };
  B.forEach((b) => { b.hidden = false; }); show();
  while (rail.scrollHeight > rail.clientHeight && cut < B.length) { const b = B[B.length - 1 - cut++]; b.hidden = true; n++; un += +b.dataset.un || 0; show(); }
}
const grip = gripHtml("채팅 폭");   /* 왼쪽 끝을 끌어 폭을 바꿈(대표 261229) — 끄는 일은 app.js(widthGrip) */
const open = (o) => '<aside class="ch-open" aria-label="채팅 · 항목별 스레드">' + grip + '<div class="ch-head"><div class="ch-top"><button type="button" class="ch-back" data-act="chatlist">' + icon("left", 18, 2) + '채팅 목록</button>' + foldBtn + "</div>" +
  '<div class="ch-th"><span class="ch-ic">' + icon(o.icon, 18) + '</span><span class="ch-nm"><button type="button" class="ch-go" data-act="chatgo" aria-label="' + esc(o.name) + ' 열기"><span>' + esc(o.name) + "</span>" + icon("open", 12, 2.2) + '</button><span class="ch-path">' + esc(o.path) + "</span></span>" +
  "</div></div>" +   /* 대화 안 검색 · 알림 끄기 단추는 일이 생길 때 놓는다(첫 배포에는 모양만 있는 단추를 두지 않음 — 대표 261230) */
  '<div class="ch-scroll rm"><div class="ch-room" data-room="' + esc(o.room) + '"></div></div></aside>';   /* 그 줄의 방 — 틀(app.js)이 댓글 부품(talk/draw.js)을 여기에 놓음. 쓰는 칸도 그 부품의 것 */
const none = (t, sub) => '<div class="ch-none" role="status"><b>' + esc(t) + "</b>" + esc(sub) + "</div>";
const listRow = (r, i) => '<button type="button" class="ch-r" data-act="chatroom" data-i="' + i + '" data-part="채팅 목록 줄"><span class="ch-ic">' + icon(r.icon, 18) + '</span><span class="ch-rt"><span class="ch-r1"><b>' + esc(r.name) + "</b>" + (r.type ? "<i>" + esc(r.type) + "</i>" : "") + '</span><span class="ch-r2">' + esc(r.body) + '</span></span><span class="ch-re">' + esc(r.when) + (r.unread ? '<em class="ch-n" aria-label="안 읽은 글 ' + r.unread + '개">' + r.unread + "</em>" : "") + "</span></button>";
/* 채팅 목록(대표 261229 · 모양 원본 Full.dc.html 채팅 틀): 머리 「채팅」 + 탭(이 화면 · 전체 · 내 멘션), 글이 달린 줄의 방을 최근 순으로 — 줄을 누르면 그 방 */
const list = (o) => '<aside class="ch-open" aria-label="채팅 목록">' + grip + '<div class="ch-head ls"><div class="ch-top"><span class="ch-lt">채팅</span>' + foldBtn + '</div><div class="ch-tabs" role="tablist" aria-label="채팅 보기">' + o.list.tabs.map((t, i) => '<button type="button" class="ch-tab" role="tab" data-act="chattab" data-i="' + i + '" aria-selected="' + (i === o.list.tab) + '">' + esc(t) + "</button>").join("") + '</div></div><div class="ch-scroll ls">' + (o.list.pin ? '<button type="button" class="ch-r" data-act="chatclaude" data-part="Claude 방 줄"><span class="ch-ic">' + icon(o.list.pin.icon, 18) + '</span><span class="ch-rt"><span class="ch-r1"><b>' + esc(o.list.pin.name) + '</b></span><span class="ch-r2">' + esc(o.list.pin.body) + "</span></span></button>" : "") +
  (o.list.st === "ok" ? (o.list.rows.length ? o.list.rows.map(listRow).join("") : none(o.list.none[0], o.list.none[1])) : o.list.st === "no" ? none("목록을 읽지 못했습니다", o.list.why || "") : none("읽는 중입니다", "")) + "</div></aside>";
export const chat = (o) => '<div class="ch" data-part="채팅 칸">' + (o.open ? (o.room ? open(o) : list(o)) : o.nar ? "" : rail(o.rail, o.railMore)) + "</div>";
