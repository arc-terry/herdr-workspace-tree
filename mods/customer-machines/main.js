import { View, div } from "gpui-kit";
import { v_flex, h_flex, Button } from "gpui-base";
import { machines, spaces, layout, run, theme } from "herdr";

const LOCAL = "__local__";
const keyFor = name => name ?? LOCAL;
const sameMachine = (space, name) => (space.machine ?? null) === name;

function find(node, id) {
  if (node?.id === id) return node;
  for (const child of node?.children ?? []) {
    const found = find(child, id);
    if (found) return found;
  }
  return null;
}

const narrow = () => (find(layout(), "sidebar")?.size?.px ?? Infinity) < 160;

function rememberedSpaces() {
  try {
    const saved = JSON.parse(localStorage.getItem("machines.last-space") ?? "{}");
    return saved && typeof saved === "object" && !Array.isArray(saved) ? saved : {};
  } catch {
    return {};
  }
}

export default class Machines extends View {
  render() {
    const t = theme();
    const snapshot = spaces();
    const active = snapshot.find(space => space.active);
    const remembered = rememberedSpaces();
    if (active) {
      remembered[keyFor(active.machine ?? null)] = active.id;
      localStorage.setItem("machines.last-space", JSON.stringify(remembered));
    }
    const compact = narrow();
    const row = machine => {
      const name = machine.name ?? null;
      const label = name ?? "This computer";
      const candidates = snapshot.filter(space => sameMachine(space, name));
      const saved = remembered[keyFor(name)];
      const target = machine.layout === "ready" ? candidates.find(space => space.id === saved) ?? candidates[0] : null;
      const state = machine.layout === "loading" ? "Loading" : machine.layout === "ready" ? target ? "Ready" : "No spaces" : "Unavailable";
      const rowId = name === null ? "machine-local" : `machine-remote-${name}`;
      const selected = (active?.machine ?? null) === name;
      let item = target ? Button.new(rowId).flex() : h_flex().id(rowId);
      item = item
        .px(compact ? 6 : 12)
        .h(28)
        .rounded(7)
        .items_center()
        .gap(6)
        .text_size(12)
        .accessibility_label(`${label}, ${state}, ${target ? "selectable" : "not selectable"}`)
        .child(div().flex_1().min_w(0).truncate().text_color(selected ? t.foreground : t.muted).child(label))
        .child(div().flex_none().text_size(10.5).text_color(t.dim).child(state));
      if (selected) item = item.bg(t.selected);
      if (target) item = item.cursor_pointer().hover(s => s.bg(t.hover)).focus(s => s.bg(selected ? t.selected : t.hover)).on_click(() => {
        remembered[keyFor(name)] = target.id;
        localStorage.setItem("machines.last-space", JSON.stringify(remembered));
        run("space.select", { id: target.id });
      });
      return item;
    };

    return v_flex()
      .size_full()
      .min_h(0)
      .bg(t.chrome)
      .border_b(1)
      .border_color(t.border)
      .child(div().px(compact ? 6 : 16).h(32).flex_none().flex().items_center().text_size(11.5).font_medium().text_color(t.dim).child("Machine"))
      .child(v_flex().flex_1().min_h(0).px(compact ? 0 : 6).gap(2).overflow_y_scrollbar().mode("always").children(machines().map(row)));
  }
}
