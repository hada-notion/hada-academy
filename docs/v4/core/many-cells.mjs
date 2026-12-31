// 붙인 글이 칸 하나가 아니라 여러 칸(엑셀의 줄 × 칸)인가 — 입력 중인 칸에서 붙여도 표에 붙인 것으로 볼지 정함(table/draw.js · view/page.js). long = 줄바꿈이 값인 긴 글 칸
export const manyCells = (text, long) => { const t = String(text || "").replace(/[\r\n]+$/, ""); return t.includes("\t") || (!long && t.includes("\n")); };
