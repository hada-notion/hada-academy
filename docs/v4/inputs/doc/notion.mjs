// 노션에서 복사한 글 → 블록. 노션이 클립보드에 같이 넣는 자기 꼴(NOTION)을 읽어 색 · 상자 · 아이콘까지 살린다. 꼴이 다르면 null(그때는 보통 글로 붙임)
//   fromNotion(글) → 블록 배열 | null · 사진과 파일은 노션 안의 주소라 가져오지 못해 뺀다(따로 끌어다 넣음 — 배열의 left = 뺀 개수)
import { colorOk, esc, linkOk, webOk } from "./logic.mjs?v=a097f5f6";
export const NOTION = "text/_notion-blocks-v3-production";
const LINE = { header: "h1", sub_header: "h2", sub_sub_header: "h2", bulleted_list: "ul", numbered_list: "ol", to_do: "todo", quote: "quote" }, MARK = { b: "b", i: "i", _: "u", s: "s" }, day = (d) => (d && d.start_date ? d.start_date + (d.end_date ? " ~ " + d.end_date : "") : "");
const ink = (c) => { const bg = /_background$/.test(c || ""), k = String(c || "").replace(/_background$/, "").replace("teal", "green"); return colorOk(k) ? [bg ? "bc" : "fc", k] : null; };
const paint = (h, C) => { const at = { ...Object.fromEntries(C.filter(Boolean)) }; return h && (at.fc || at.bc) ? "<span" + (at.fc ? ' data-fc="' + at.fc + '"' : "") + (at.bc ? ' data-bc="' + at.bc + '"' : "") + ">" + h + "</span>" : h; };
function words(T) {
  return (Array.isArray(T) ? T : []).map(([s, M]) => { const marks = Array.isArray(M) ? M : [], d = marks.find((m) => m[0] === "d"); let h = esc(s === "‣" ? day(d && d[1]) : s).replace(/\r?\n/g, "<br>"); if (!h) return "";
    for (const m of marks) { const t = MARK[m[0]]; if (t) h = "<" + t + ">" + h + "</" + t + ">"; else if (m[0] === "a" && linkOk(m[1])) h = '<a href="' + esc(m[1]) + '" target="_blank" rel="noopener">' + h + "</a>"; }
    return paint(h, marks.filter((m) => m[0] === "h").map((m) => ink(m[1]))); }).join("");
}
export function fromNotion(text) {
  let J; try { J = JSON.parse(text); } catch (e) { return null; } if (!J || !Array.isArray(J.blocks) || !J.blocks.length) return null; const seen = new Set(), out = [];
  const lines = (B, ids) => (ids || []).flatMap((id) => { const v = at(B, id); if (!v) return []; const h = words((v.properties || {}).title), t = LINE[v.type], own = v.type === "divider" ? [] : [(t === "ul" || t === "ol" || t === "todo" ? "· " : "") + (/^h/.test(t || "") && h ? "<b>" + h + "</b>" : h)]; return own.concat(lines(B, v.content)); });
  function at(B, id) { const x = B[id], v = x && x.value && (x.value.value || x.value); if (!v || seen.has(id) || v.alive === false) return null; seen.add(id); return v; }
  const walk = (B, id) => { const v = at(B, id); if (!v) return; const P = v.properties || {}, F = v.format || {}, h = words(P.title), t = LINE[v.type], c = ink(F.block_color), kids = () => (v.content || []).forEach((k) => walk(B, k));
    if (v.type === "callout") { const icon = /^[^\s/:|\]]{1,12}$/.test(F.page_icon || "") ? F.page_icon : ""; out.push({ t: "call", k: c ? (c[1] === "gray" ? "" : c[1]) : "", i: icon, h: [h, ...lines(B, v.content)].filter((x, n) => n || x).join("<br>") }); return; }
    if (v.type === "divider") out.push({ t: "hr" }); else if (["bookmark", "embed", "video"].includes(v.type)) { const u = String(((P.link || P.source || [[]])[0] || [])[0] || ""); if (webOk(u)) out.push({ t: "embed", u, n: String(((P.title || [[]])[0] || [])[0] || "") }); }
    else if (v.type === "table") { const O = F.table_block_column_order || [], r = (v.content || []).map((k) => at(B, k)).filter(Boolean).map((x) => O.map((o) => words((x.properties || {})[o]))); if (r.length && O.length) out.push(Object.assign({ t: "table", r }, F.table_block_column_header ? { e: 1 } : {})); return; }
    else if (["image", "file", "pdf", "audio"].includes(v.type)) out.left = (out.left || 0) + 1;
    else if (!["page", "column_list", "column"].includes(v.type)) out.push(Object.assign({ t: t || "p", h: paint(h, [c]) }, t === "todo" ? { c: String(((P.checked || [[]])[0] || [])[0]) === "Yes" } : {}));
    kids(); };
  for (const b of J.blocks) { const B = b && b.blockSubtree && b.blockSubtree.block; if (B && b.blockId) walk(B, b.blockId); } return out.length || out.left ? out : null;
}
