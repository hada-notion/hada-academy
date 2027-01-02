// 하단바 — 본문 맨 아래 한 줄: 편집 단추 · 고른 여러 줄에 할 일 · 그 자리에서 쓰는 키 안내. bottombar(keys, mode) → 글 · keys = [[키, 하는 일], …]
// 원본: project/Full.dc.html ▼틀:본문 209줄(하단바 — 기본 묶음 data-bbs="g"). 무엇을 보일지는 지금 누른 자리가 정함(frame/keys.mjs)
import { css, esc } from "../core/dom.js?v=9ceedcc8";
export const bottombarCss = css`
.bb{flex:none;height:var(--크기-48);box-sizing:border-box;background:var(--회색-1);padding:0 var(--간격-틀);border-top:var(--선-테두리);display:flex;align-items:center;justify-content:flex-start;gap:var(--간격-묶음);font-size:var(--글자꼴-세부설명-크기);font-weight:var(--글자꼴-세부설명-굵기);color:var(--회색-6);white-space:nowrap;overflow:hidden}
[data-vw="phone"] .bb>.bb-h>span:not(.now){display:none}   /* 휴대폰에는 자판이 없어 키 안내를 안 둠(대표 261224) — 편집 단추는 남음 */
.bb .bb-h{flex:1;min-width:0;height:var(--크기-20);overflow:hidden;flex-wrap:wrap;justify-content:flex-end;gap:var(--간격-기본) var(--간격-묶음)}   /* 키 안내는 오른쪽 — 자리가 모자라면 뒤의 안내부터 통째로 빠짐(글이 반만 보이지 않게) */
.bb .bb-h>span{flex:none;height:var(--크기-20)}
.bb-m{flex:none;margin-right:auto;display:flex;align-items:center;gap:var(--간격-기본)}
.bb-m .st-b{margin-left:0;display:inline-flex;align-items:center;font-size:var(--글자-14);font-weight:var(--굵기-600)}   /* 단추 = 날짜 줄의 「오늘」과 같은 부품(대표 261228 "기존 버튼 부품으로") */
.bb-m .ak-b{height:var(--크기-32);padding:0 var(--간격-칸여백)}
.bb .bb-k{margin-left:var(--간격-6);font-size:var(--글자-12);font-weight:var(--굵기-400);opacity:.6}   /* 단추 안의 단축키 글자(대표 261227) */
[data-vw="phone"] .bb .bb-k{display:none}
.bb-w{color:var(--강조-진함);font-weight:var(--굵기-600)}.bb-n[hidden]{display:none!important}
.bb span{display:inline-flex;align-items:center;gap:var(--간격-붙임)}
.bb kbd{font-family:inherit;font-size:var(--글자꼴-세부설명-강조-크기);font-weight:var(--글자꼴-세부설명-강조-굵기)}
`;
/* mode = { on, n 모아 둔 값 수, busy 저장이 늦어지는 중, acts [단추 글] 고른 여러 줄에 할 일(info/bar.mjs), post 피드를 보는 중 = [편집] 없음(글마다 「수정」) } — 편집 단추 한 곳(표 · 보조창 · 개별 페이지가 같이 켜짐). 읽기 모드 = [편집] · 편집 모드 = 바꾼 값 n개 + [취소] + [저장](모아 둔 값이 없으면 [완료]) */
const modeBar = (m) => '<div class="bb-m">' + (m.busy ? '<span class="bb-w" role="status">저장 중</span>' : "") + (m.on ? '<span class="bb-n"' + (m.busy ? " hidden" : "") + '>' + (m.n ? "바꾼 값 " + m.n + "개" : "편집 중") + '</span>' + '<button type="button" class="st-b" data-bb="cancel" title="Ctrl+E">취소<span class="bb-k">Ctrl E</span></button><button type="button" class="ak-b ok" data-bb="save" title="Ctrl+S">' + (m.n ? "저장" : "완료") + '<span class="bb-k">Ctrl S</span></button>' : m.post ? "" : '<button type="button" class="st-b" data-bb="edit" title="Ctrl+E">편집<span class="bb-k">Ctrl E</span></button>') + (m.acts || []).map((x, n) => '<button type="button" class="st-b" data-bb="act" data-n="' + n + '">' + esc(x) + "</button>").join("") + "</div>";
export const bottombar = (keys, mode) => '<div class="bb" data-part="하단바">' + (mode ? modeBar(mode) : "") + '<span class="bb-h">' + keys.map((k) => "<span" + (k[2] ? ' class="now"' : "") + "><kbd>" + esc(k[0]) + "</kbd>" + esc(k[1]) + "</span>").join("") + "</span></div>";
