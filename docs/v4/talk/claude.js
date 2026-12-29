// Claude 방 — 채팅 목록 맨 위의 「Claude」 방(대표 261230). 물으면 서버(창구 claudeAsk)가 지금 관의 자료를 읽어 답한다.
//   수정 제안(대표 261230 "간단한 것들은 할 수 있게"): 답에 제안(plan)이 오면 카드로 보이고, 사람이 「적용」을 눌러야 칸 수정 창구(edits)로 저장된다 — Claude 가 스스로 저장하는 일은 없다. 알림톡 발송 · 삭제는 없다
//   claudeRoom(call 창구, { branch() 지금 관 id(전체 관이면 null), where() 지금 관 이름, open(go) 서버가 알려 준 가는 곳(설정 › 연동) 열기, wrote(표 이름들) 적용한 뒤 그 표를 보이는 화면이 다시 읽게 }) → 방 { key, name, path, icon, mount(host, { me, notice }) → { destroy() } }
//   대화는 이 화면에만 있다(서버에 두지 않음 — 새로 고치면 비워짐). 방을 닫았다 열어도 그대로 · 「새 대화」로 비움
//   모양 = 채팅 칸의 댓글 부품(talk/draw.js)과 같은 말풍선 · 같은 입력 칸. 키: Enter 보내기 · Shift+Enter 줄바꿈
import { css, esc, put, style } from "../core/dom.js?v=b4e5693d";
import { avatar } from "../icons/avatar.js?v=b4e5693d";
import { icon } from "../icons/icon.js?v=b4e5693d";
import { talkLook, field, btn } from "./draw.js?v=b4e5693d";
const claudeCss = css`
.tk-cl{display:flex;flex-direction:column;gap:var(--간격-붙임);color:var(--회색-6);line-height:1.6}
.tk-cl b{font-weight:var(--굵기-700);color:var(--회색-9)}
.tk-u{margin-top:var(--간격-붙임);font-size:var(--글자-12);color:var(--회색-6)}
.tk .tk-lk{align-self:flex-start;height:var(--크기-30);padding:0 var(--간격-칸여백);border:var(--선-테두리);font-size:inherit;color:var(--회색-9)}
.tk .tk-lk:hover{background:var(--회색-2)}
.tk-pl{display:flex;flex-direction:column;gap:var(--간격-기본);margin-top:var(--간격-기본);padding:var(--간격-칸여백);border:var(--선-테두리);border-radius:var(--모서리-4);background:var(--회색-1)}
.tk-pl>b{font-size:var(--글자-13);font-weight:var(--굵기-700);color:var(--회색-9)}
.tk-pr{display:grid;gap:var(--간격-1);font-size:var(--글자-13);line-height:1.5}
.tk-pr>span{color:var(--회색-6)}
.tk-pr s{color:var(--회색-5)}
.tk-pb2{display:flex;align-items:center;gap:var(--간격-기본)}
.tk .tk-ap{height:var(--크기-30);padding:0 var(--간격-칸여백);background:var(--강조);font-size:inherit;color:var(--회색-1)}
.tk .tk-ap:disabled{background:var(--회색-2);color:var(--회색-6);cursor:default}
.tk-st{font-size:var(--글자-12);color:var(--회색-6)}
.tk-st.ok{color:var(--초록-6)}
`;
const NAME = "Claude";
export function claudeRoom(call, o) {
  const S = { msgs: [], busy: false, why: "", go: null, ready: null };   /* msgs = [{ role, text, used }] */
  let draw = () => {};
  const check = () => Promise.resolve(call({ op: "claudeReady" })).then((r) => r || {}, () => ({})).then((r) => { S.ready = r.ok ? !!r.ready : null; if (r.ok && !r.ready) { S.why = r.why || ""; S.go = r.go || null; } draw(); });
  async function send(text) {
    S.msgs.push({ role: "user", text }); S.busy = true; S.why = ""; S.go = null; draw();
    const r = await Promise.resolve(call({ op: "claudeAsk", messages: S.msgs.map((m) => ({ role: m.role, text: m.text })), branch: o.branch() || undefined, where: o.where() })).then((x) => x || { ok: false }, () => ({ ok: false }));
    S.busy = false;
    if (r.ok) S.msgs.push({ role: "assistant", text: r.text, used: r.used || [], plan: r.plan && r.plan.length ? { rows: r.plan, st: "", why: "" } : null });   /* plan.st: "" 기다림 · busy · ok 적용됨 · no 안 함 */
    else { S.msgs.pop(); S.why = r.why || "인터넷 연결을 확인해 주세요"; S.go = r.go || null; }   /* 못 받은 물음은 입력 칸에 되돌림(mount 의 send) */
    draw(); return r.ok;
  }
  /* 적용 = 화면에서 칸을 수정할 때와 같은 창구(edits — 권한 · 본 값 견줌 · 변경이력 그대로). 그 사이 값이 달라졌으면 서버가 거절하고 아무것도 저장하지 않음 */
  async function apply(i) {
    const P = (S.msgs[i] || {}).plan; if (!P || P.st) return; P.st = "busy"; P.why = ""; draw();
    const r = await Promise.resolve(call({ op: "edits", items: P.rows.map((x) => ({ src: x.src, value: x.to, expect: x.expect })) })).then((x) => x || { ok: false }, () => ({ ok: false }));
    P.st = r.ok ? "ok" : ""; P.why = r.ok ? "" : r.why || "저장하지 못했습니다"; if (r.ok) o.wrote([...new Set(P.rows.map((x) => x.src && x.src.t).filter(Boolean))]); draw();
  }
  const val = (v) => (v == null || v === "" ? "(빈 값)" : esc(v));
  const card = (P, i) => '<div class="tk-pl" data-part="수정 제안"><b>수정 제안 ' + P.rows.length + "칸</b>" + P.rows.map((x) => '<div class="tk-pr"><span>' + esc(x.title) + "</span><div>" + esc(x.column) + ": <s>" + val(x.from) + "</s> → <b>" + val(x.to) + "</b></div></div>").join("") +
    '<div class="tk-pb2">' + (P.st === "ok" ? '<span class="tk-st ok">적용됨</span>' : P.st === "no" ? '<span class="tk-st">적용하지 않음</span>' : btn("apply", P.st === "busy" ? "저장 중…" : "적용", "tk-ap", ' data-i="' + i + '"' + (P.st === "busy" ? " disabled" : "")) + (P.st === "busy" ? "" : btn("skip", "안 함", "tk-more", ' data-i="' + i + '"'))) + "</div>" + (P.why ? '<span class="tk-st" role="status">' + esc(P.why) + "</span>" : "") + "</div>";
  const one = (m, me, i) => '<div class="tk-c' + (m.role === "user" ? " me" : "") + '">' + avatar(m.role === "user" ? me : NAME, true) + '<div class="tk-m"><div class="tk-h"><b>' + esc(m.role === "user" ? me : NAME) + '</b></div><div class="tk-t">' + esc(m.text) + "</div>" + (m.used && m.used.length ? '<div class="tk-u">읽은 자료: ' + esc(m.used.join(" · ")) + "</div>" : "") + (m.plan ? card(m.plan, i) : "") + "</div></div>";
  return { key: "claude", name: NAME, path: "자료를 읽어 답하고 수정을 제안합니다", icon: "spark",
    mount(host, x) {
      style(claudeCss); talkLook(); let dead = false, seen = -1;
      host.innerHTML = '<div class="tk dock" data-part="Claude 방"><div class="tk-l" aria-live="polite"></div><div class="tk-w"><div class="tk-box">' + field("Claude 에게 묻기…") + '<div class="tk-bar"><i></i>' + btn("send", icon("up", 18, 2), "tk-go tk-up", ' aria-label="보내기"') + "</div></div></div></div>";
      const box = host.firstChild, list = box.querySelector(".tk-l"), pad = box.querySelector(".tk-w"), inp = pad.querySelector("textarea"), go = pad.querySelector('[data-tk="send"]');
      const fit = () => { inp.style.setProperty("--h", "auto"); inp.style.setProperty("--h", inp.scrollHeight + "px"); };
      draw = () => {
        if (dead) return;
        put(list, (S.msgs.length ? "" : '<div class="tk-cl" role="note"><b>지금 관의 자료를 읽어 답합니다</b><span>예: 이번 달 결석이 많은 학생은? · 오늘 수학 4Y 는 모두 출석으로 해 줘</span><span>출결 · 한마디 같은 간단한 수정은 제안해 드리고, 「적용」을 눌러야 저장됩니다. 알림톡을 보내지는 않습니다. 물음과 읽은 자료는 답을 만들기 위해 Anthropic 으로 보내집니다(전화번호는 끝 네 자리만).</span></div>') +
          S.msgs.map((m, i) => one(m, x.me, i)).join("") + (S.busy ? '<div class="tk-h" role="status">자료를 읽고 답하는 중입니다…</div>' : "") +
          (S.why ? '<div class="tk-h" role="status">' + esc(S.why) + "</div>" + (S.go ? btn("go", esc(S.go.label || "설정 열기"), "tk-lk") : "") : "") + (S.msgs.length && !S.busy ? btn("new", "새 대화", "tk-more") : ""));
        go.disabled = S.busy || !inp.value.trim(); if (seen !== S.msgs.length + (S.busy ? 0.5 : 0)) { seen = S.msgs.length + (S.busy ? 0.5 : 0); pad.scrollIntoView({ block: "end" }); }   /* 글이 늘 때만 맨 아래로(카드 단추를 눌러도 자리 그대로) */
      };
      async function ask() { const v = inp.value.trim(); if (!v || S.busy) return; inp.value = ""; fit(); const ok = await send(v); if (!ok && !dead && !inp.value) { inp.value = v; fit(); go.disabled = false; } }
      box.addEventListener("click", (e) => { const b = e.target.closest("[data-tk]"); if (!b) { if (e.target.closest(".tk-w")) inp.focus(); return; }
        if (b.dataset.tk === "send") ask(); else if (b.dataset.tk === "apply") apply(+b.dataset.i); else if (b.dataset.tk === "skip") { const P = (S.msgs[+b.dataset.i] || {}).plan; if (P && !P.st) { P.st = "no"; draw(); } } else if (b.dataset.tk === "new") { S.msgs = []; S.why = ""; S.go = null; draw(); inp.focus(); } else if (b.dataset.tk === "go" && S.go) o.open(S.go); });
      inp.addEventListener("input", () => { fit(); go.disabled = S.busy || !inp.value.trim(); });
      box.addEventListener("keydown", (e) => { if (!e.isComposing && e.target === inp && e.key === "Enter" && !e.shiftKey) { e.preventDefault(); ask(); } });
      draw(); if (S.ready !== true) check(); inp.focus();
      return { editing: () => !!inp.value.trim(), destroy() { dead = true; draw = () => {}; } };
    } };
}
