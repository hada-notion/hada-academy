import test from "node:test";
import assert from "node:assert/strict";
import { fromNotion } from "./notion.mjs";
const v = (id, type, o = {}) => ({ [id]: { value: { id, type, ...o } } }), one = (id, ...L) => ({ blockId: id, blockSubtree: { block: Object.assign({}, ...L) } }), go = (...blocks) => fromNotion(JSON.stringify({ blocks })), T = (...a) => ({ properties: { title: a } });
test("꼴이 다르면 null", () => { for (const x of ["", "글", "{}", '{"blocks":[]}', "null"]) assert.equal(fromNotion(x), null); });
test("상자 안의 목록 · 겹친 색 · 링크 · 날짜 · 태그 글자", () => {
  assert.deepEqual(go(one("a", v("a", "callout", { ...T(["제목"]), format: { page_icon: "/icons/x.svg", block_color: "gray_background" }, content: ["b"] }), v("b", "bulleted_list", T(["하나", [["b"], ["h", "teal"]]])))), [{ t: "call", k: "", i: "", h: '제목<br>· <span data-fc="green"><b>하나</b></span>' }]);
  assert.equal(go(one("a", v("a", "text", T(["<b>", [["a", "https://example.com"]]], ["나쁨", [["a", "javascript:x"]]], ["‣", [["d", { start_date: "2027-01-04", end_date: "2027-01-29" }]]]))))[0].h, '<a href="https://example.com" target="_blank" rel="noopener">&lt;b&gt;</a>나쁨2027-01-04 ~ 2027-01-29');
});
test("같은 줄은 한 번만 · 체크 · 사진은 뺌 · 단은 풀어서", () => {
  const kid = v("b", "to_do", { properties: { title: [["준비물"]], checked: [["Yes"]] } });
  assert.deepEqual([...go(one("a", v("a", "column_list", { content: ["b"] }), kid), one("b", kid), one("c", v("c", "image", T(["그림"]))))], [{ t: "todo", h: "준비물", c: true }, { t: "todo", h: "준비물", c: true }].slice(0, 1));
});
test("표 = 칸 순서대로 · 머리줄 · 사진은 몇 개 뺐는지", () => {
  const row = (id, a, b) => v(id, "table_row", { properties: { y: [[b]], x: [[a, [["b"]]]] } }), out = go(one("t", v("t", "table", { format: { table_block_column_order: ["x", "y"], table_block_column_header: true }, content: ["r1", "r2"] }), row("r1", "과목", "교재"), row("r2", "영어", "문법\n독해")), one("i", v("i", "image")));
  assert.deepEqual([...out], [{ t: "table", r: [["<b>과목</b>", "교재"], ["<b>영어</b>", "문법<br>독해"]], e: 1 }]); assert.equal(out.left, 1);
});
