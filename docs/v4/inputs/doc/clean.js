// 편집기가 화면에서 읽은 글을 거름 — 편집기(hada-doc.js)와 표(table.js)가 같이 씀
import { chipHtml, colorOk, esc, linkOk } from "./logic.mjs?v=846def1f";
/* 안쪽 HTML 거르기: b · i · u · s · a(href http/https/mailto만) · 색 span · 채움 칸 칩만 남김 */
export function clean(node) {
  let out = '';
  node.childNodes.forEach((n) => {
    if (n.nodeType === 3) { out += esc(n.nodeValue.replace(/\u00a0/g, ' ')); return; }
    if (n.nodeType !== 1) return;
    const tg = n.tagName.toLowerCase();
    if (tg === 'span' && n.classList.contains('fill')) { out += chipHtml(n.dataset.k); return; }
    if (tg === 'br') { out += '<br>'; return; }
    if (tg === 'span' && (n.dataset.fc || n.dataset.bc)) { const fc = colorOk(n.dataset.fc) ? n.dataset.fc : '', bc = colorOk(n.dataset.bc) ? n.dataset.bc : '', inner = clean(n); out += fc || bc ? `<span${fc ? ` data-fc="${fc}"` : ''}${bc ? ` data-bc="${bc}"` : ''}>${inner}</span>` : inner; return; }
    const t = { b: 'b', strong: 'b', i: 'i', em: 'i', u: 'u', s: 's', strike: 's', a: 'a' }[tg], inner = clean(n);
    if (!t) { out += inner; return; }
    if (t === 'a') { const h = n.getAttribute('href') || ''; out += linkOk(h) ? `<a href="${esc(h)}" target="_blank" rel="noopener">${inner}</a>` : inner; return; }
    out += `<${t}>${inner}</${t}>`;
  });
  return out;
}
