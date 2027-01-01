// 상단바 — 사이드 메뉴 접기 · 뒤로 · 앞으로 · 되돌리기 · 전체 검색 · (좁은 꼴) 채팅 아이콘 · 알림 종(안 읽은 대화 수 — bell) · 접속한 사람 · 프로필 단추. topbar({ sideOn, sideLabel, prof, bell 종의 숫자 글(없으면 빈 글), on { list 접속한 사람들, open }, hist { undo, redo } 되돌릴 것 · 다시 할 것이 있음 }) → 글
//   눌림 이름(data-act): side · back · fwd · undo · redo · chat · bell · find(frame/find.js) · online(frame/online.js) · prof(프로필 부품)
// 원본: project/Full.dc.html ▼틀:위 114~123줄(상단 바) · 아이콘 단추(.tbn) 모양은 core/iconbtn.js
import { css } from "../core/dom.js?v=dbd033a1";
import { icon } from "../icons/icon.js?v=dbd033a1";
import { profileBtn } from "./profile.js?v=dbd033a1";
import { findBtn } from "./find.js?v=dbd033a1";
import { onlineBtn } from "./online.js?v=dbd033a1";
export const topbarCss = css`
.tb{grid-column:2 / 4;grid-row:1;box-sizing:border-box;display:flex;align-items:center;gap:var(--간격-기본);padding:0 var(--간격-틀) 0 var(--간격-칸여백);border-bottom:var(--선-테두리);background:var(--회색-1)}
.tb-grp{display:flex;align-items:center;gap:var(--간격-붙임);flex:none}
.tb-bar{width:var(--선-1);height:var(--크기-20);flex:none;background:var(--회색-2-2);margin:0 var(--간격-붙임)}
.tb-bar.tall{flex:0 1 auto;height:var(--크기-24);margin:0;background:var(--틀-고리)}
.tb-gap{flex:1;min-width:0}
.tb-bell{position:relative;display:flex;flex:none}
.tb-n{position:absolute;top:0;right:0;min-width:var(--크기-18);height:var(--크기-18);box-sizing:border-box;display:flex;align-items:center;justify-content:center;padding:0 var(--간격-5);border-radius:var(--모서리-둥근);background:var(--빨강-6);font-style:normal;font-size:var(--글자-11);font-weight:var(--굵기-700);color:var(--회색-1);pointer-events:none}
[data-vw="phone"] .tb{gap:0}
[data-vw="phone"] .tb-bar{display:none}
[data-vw="phone"] .tb-bell{display:none}   /* 휴대폰은 한 줄에 다 들어가게 — 채팅 아이콘으로 목록을 열어 「안 읽음」 탭 */
.tb .nar-only{display:none;position:relative}
[data-root][data-nar="1"] .tb .nar-only{display:flex}
`;
const btn = (size, act, ic, isz, label, tip, more) => '<button type="button" class="tbn ' + size + '" data-act="' + act + '" aria-label="' + label + '" title="' + tip + '"' + (more || "") + ">" + icon(ic, isz) + "</button>";
const off = (on) => (on ? "" : ' aria-disabled="true"');
export const topbar = (o) => '<header class="tb" data-part="상단 바" aria-label="상단 바 · 이동 경로">' +
  btn("big", "side", "side", 20, o.sideLabel, o.sideLabel + " (Alt+[)", ' aria-pressed="' + (o.sideOn ? "true" : "false") + '"') +
  '<span class="tb-grp" data-part="페이지 이동">' + btn("mid flat", "back", "back", 18, "뒤로", "뒤로 (Alt+←)") + btn("mid flat", "fwd", "fwd", 18, "앞으로", "앞으로 (Alt+→)") + "</span>" +
  '<span class="tb-bar" aria-hidden="true"></span>' +
  '<span class="tb-grp" data-part="되돌리기">' + btn("mid flat", "undo", "undo", 18, "실행 취소", "실행 취소 (Ctrl+Z)", off(o.hist.undo)) + btn("mid flat", "redo", "redo", 18, "다시 실행", "다시 실행 (Ctrl+Y)", off(o.hist.redo)) + "</span>" +
  '<span class="tb-bar" aria-hidden="true"></span>' + findBtn() + '<span class="tb-gap"></span>' +
  btn("big nar-only", "chat", "chat", 20, "채팅 열기", "채팅 열기 (Alt+\\)", ' data-part="채팅 아이콘"') +
  '<span class="tb-bell" data-part="알림 종">' + btn("big", "bell", "inbox", 20, o.bell ? "채팅 · 안 읽은 대화 " + o.bell + "건" : "채팅", "채팅 · 안 읽은 대화")   /* 채팅을 여는 자리 = 받은편지함 아이콘(대표 261230) */ + (o.bell ? '<i class="tb-n" aria-hidden="true">' + o.bell + "</i>" : "") + "</span>" +
  onlineBtn(o.on.list, o.on.open) + '<span class="tb-bar tall"></span>' + profileBtn(o.prof) + "</header>";
