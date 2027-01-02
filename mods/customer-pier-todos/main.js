import { View, div } from "gpui-kit";
import { h_flex, v_flex } from "gpui-base";
import { closeOverlay, focused, props, setShared, terminals, theme } from "herdr";

// Herdr isolates mod imports. Keep this wire check in sync with customer-tabs.
function todoItems(address) {
  if (!address) return null;
  const raw = terminals().find(t => t.address === address && t.state === "live" && t.pid !== null)?.labels?.["pier.todo.v1"];
  if (typeof raw !== "string" || raw.length > 16384) return null;
  try {
    if (encodeURIComponent(raw).replace(/%../g, ".").length > 16384) return null;
    const { version, revision, items } = JSON.parse(raw);
    if (version !== 1 || !Number.isSafeInteger(revision) || revision < 0 || !Array.isArray(items) || !items.length) return null;
    return items.every(i => typeof i?.content === "string" && i.content.trim()
      && ["pending", "in_progress", "blocked", "completed", "abandoned"].includes(i.status)
      && (i.phase === undefined || typeof i.phase === "string")
      && (i.blocker === undefined || typeof i.blocker === "string")) ? items : null;
  } catch { return null; }
}

const statuses = {
  pending: ["○", "Pending", "muted"],
  in_progress: ["▶", "In progress", "working"],
  blocked: ["!", "Blocked", "blocked"],
  completed: ["✓", "Completed", "done"],
  abandoned: ["–", "Abandoned", "dim"],
};

function row(item, t) {
  const [symbol, label, color] = statuses[item.status];
  const muted = item.status === "completed" || item.status === "abandoned";
  return h_flex().flex_none().items_start().gap(8).px(12).py(6)
    .child(div().w(16).flex_none().text_center().font_bold().text_color(t[color]).tooltip(label).accessibility_label(label).child(symbol))
    .child(v_flex().flex_1().min_w(0).gap(3).whitespace_normal()
      .child(div().text_color(muted ? t.muted : t.foreground).child(item.content))
      .when(item.status === "blocked", el => el.child(div().text_size(11).text_color(t.blocked).child(item.blocker ? `Blocked: ${item.blocker}` : "Blocked")))
      .when(item.status === "abandoned", el => el.child(div().text_size(11).text_color(t.dim).child(label))));
}

function progress(items) {
  const done = items.filter(i => i.status === "completed").length;
  const total = items.filter(i => i.status !== "abandoned").length;
  return `${done}/${total}`;
}

export default class CustomerPierTodos extends View {
  init() {
    this.pin = null;
    this.folded = new Set();
  }

  render() {
    const t = theme(), focus = focused(), overlay = props()?.overlay;
    const address = this.pin ?? focus?.shown ?? focus?.terminal;
    const items = todoItems(address);
    if (this.address !== address || !items) this.folded.clear();
    this.address = address;
    const button = (id, title, hint, action) => div().id(id).flex_none().px(7).py(4).rounded(5).cursor_pointer()
      .text_color(t.muted).hover(s => s.bg(t.hover).text_color(t.foreground)).tooltip(hint).accessibility_label(hint)
      .on_mouse_down("left", (_e, cx) => cx.stop_propagation()).on_click(action).child(title);
    const root = v_flex().size_full().bg(t.surface).text_size(12).text_color(t.foreground)
      .child(h_flex().h(36).flex_none().px(10).gap(8).items_center().border_b(1).border_color(t.border)
        .child(div().font_semibold().child("Pier Todos"))
        .child(div().flex_1().min_w(0).truncate().text_color(this.pin ? t.accent : t.muted).child(address ?? ""))
        .when(Boolean(items || this.pin), el => el.child(button("todos-pin", this.pin ? "Unpin" : "Pin",
          this.pin ? "Follow focus" : `Pin to ${address}`, (_e, cx) => { this.pin = this.pin ? null : address; cx.notify(); })))
        .child(button("todos-close", "×", "Close Pier Todos", () => { setShared("customer-pier-todos-open", false); closeOverlay(overlay); })));
    if (!items) return root.child(div().p(14).text_color(t.muted).child("No todo snapshot available."));

    const phases = new Map();
    for (const item of items) {
      const phase = item.phase?.trim() || "";
      if (!phases.has(phase)) phases.set(phase, []);
      phases.get(phase).push(item);
    }
    const active = items.filter(i => i.status === "in_progress").length;
    const blocked = items.filter(i => i.status === "blocked").length;
    const list = v_flex().id("todos-scroll").flex_1().min_h(0).overflow_y_scrollbar().pb(10);
    let index = 0;
    for (const [phase, group] of phases) {
      const folded = this.folded.has(phase);
      const title = phase || "Tasks";
      list.child(h_flex().id(`phase-${index++}`).flex_none().px(12).h(28).gap(8).items_center().bg(t.chrome)
        .cursor_pointer().hover(s => s.bg(t.hover)).accessibility_label(`${folded ? "Expand" : "Collapse"} ${title}`)
        .on_mouse_down("left", (_e, cx) => cx.stop_propagation())
        .on_click((_e, cx) => { if (folded) this.folded.delete(phase); else this.folded.add(phase); cx.notify(); })
        .child(folded ? "▸" : "▾").child(div().flex_1().min_w(0).truncate().font_semibold().child(title))
        .child(div().text_color(t.muted).child(progress(group))));
      if (!folded) list.children(group.map(item => row(item, t)));
    }
    return root.child(h_flex().flex_none().px(12).py(10).gap(12).items_center()
      .child(div().flex_1().font_semibold().child(`${progress(items)} complete`))
      .child(div().text_color(t.muted).child(`${active} active`))
      .child(div().text_color(blocked ? t.blocked : t.muted).child(`${blocked} blocked`)))
      .child(list);
  }
}
