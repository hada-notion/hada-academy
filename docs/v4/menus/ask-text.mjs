// 확인 창의 둘째 줄 — 누구를 어느 것에 하는지: who = 주인 줄의 칸(say) · row = 누른 줄 하나의 칸(text(줄)(칸)) · note = 안내
export const askText = (Q, say, rows, text) => [...(say ? (Q.who || []).map((k) => say(k)) : []), ...(rows.length === 1 ? (Q.row || []).map((k) => text(rows[0])(k)) : []), Q.note].filter(Boolean).join(" · ");
