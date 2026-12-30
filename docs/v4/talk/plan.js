// 수정 제안 카드 — Claude 가 제안한 칸 수정을 보이고, 사람이 「적용」을 눌러야 칸 수정 창구(edits)로 저장한다(대표 261230 "확인 뒤 고치기"). Claude 방과 방 안의 @클로드 답글이 같이 씀.
//   P = { rows [{ title, column, from, to, src, expect }], st "" 기다림 · busy · ok 적용됨 · no 안 함, why }
//   planCard(P, 열쇠) → 카드 글(단추 data-tk = apply · undo · skip, data-i = 열쇠) · planDo(창구, P, 단추 이름, 다시 그리기, 저장 뒤) → 눌린 단추의 일
import { css, esc } from "../core/dom.js?v=4d81e166";
export const planCss = css`
.tk-pl{display:flex;flex-direction:column;gap:var(--간격-기본);margin-top:var(--간격-기본);padding:var(--간격-칸여백);border:var(--선-1) solid var(--주황-5);border-radius:var(--모서리-4);background:var(--회색-1)}
.tk-pl>b{font-size:var(--글자-13);font-weight:var(--굵기-700);color:var(--회색-9)}
.tk-pr{display:grid;gap:var(--간격-1);font-size:var(--글자-13);line-height:1.5}
.tk-pr>span{color:var(--회색-6)}
.tk-pr s{color:var(--회색-5)}
.tk-pb2{display:flex;align-items:center;gap:var(--간격-기본)}
.tk .tk-ap{height:var(--크기-30);padding:0 var(--간격-칸여백);background:var(--강조);font-size:inherit;color:var(--회색-1)}
.tk .tk-ap:disabled{background:var(--회색-2);color:var(--회색-6);cursor:default}
.tk-st{font-size:var(--글자-12);color:var(--회색-6)}
.tk-st.ok{color:var(--초록-6)}
/* Claude 의 글 = 주황(대표 261230) — 이름 · 얼굴만, 말풍선 바탕은 그대로 */
.tk-c.ai .tk-h>b{color:var(--주황-7)}
.tk-c.ai>.av{--bg:var(--주황-2);--ink:var(--주황-7)}
`;
const b = (act, say, cls, i, off) => '<button type="button" data-tk="' + act + '" class="' + cls + '" data-i="' + esc(String(i)) + '"' + (off ? " disabled" : "") + ">" + say + "</button>", val = (v) => (v == null || v === "" ? "(빈 값)" : esc(v));
export const planCard = (P, i) => '<div class="tk-pl" data-part="수정 제안"><b>수정 제안 ' + P.rows.length + "칸</b>" + P.rows.map((x) => '<div class="tk-pr"><span>' + esc(x.title) + "</span><div>" + esc(x.column) + ": <s>" + val(x.from) + "</s> → <b>" + val(x.to) + "</b></div></div>").join("") +
  '<div class="tk-pb2">' + (P.st === "ok" ? '<span class="tk-st ok">적용됨</span>' + b("undo", "되돌리기", "tk-more", i) : P.st === "no" ? '<span class="tk-st">적용하지 않음</span>' : b("apply", P.st === "busy" ? "저장 중…" : "적용", "tk-ap", i, P.st === "busy") + (P.st === "busy" ? "" : b("skip", "안 함", "tk-more", i))) + "</div>" + (P.why ? '<span class="tk-st" role="status">' + esc(P.why) + "</span>" : "") + "</div>";
/* 적용 = 화면에서 칸을 수정할 때와 같은 창구(권한 · 본 값 견줌 · 변경이력 그대로) · 되돌리기 = 적용한 값을 본 값으로 삼아 앞 값으로 — 그 사이 값이 달라졌으면 서버가 거절 */
export async function planDo(call, P, k, draw, wrote) {
  if (!P) return; if (k === "skip") { if (!P.st) { P.st = "no"; draw(); } return; }
  const back = k === "undo"; if (back ? P.st !== "ok" : P.st) return; P.st = "busy"; P.why = ""; draw();
  const r = await Promise.resolve(call({ op: "edits", items: P.rows.map((x) => (back ? { src: x.src, value: x.from, expect: x.to } : { src: x.src, value: x.to, expect: x.expect })) })).then((x) => x || { ok: false }, () => ({ ok: false }));
  P.st = r.ok ? (back ? "" : "ok") : back ? "ok" : ""; P.why = r.ok ? (back ? "되돌렸습니다" : "") : r.why || (back ? "되돌리지 못했습니다" : "저장하지 못했습니다");
  if (r.ok && wrote) wrote([...new Set(P.rows.map((x) => x.src && x.src.t).filter(Boolean))]); draw();
}
