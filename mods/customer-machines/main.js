import { View, div, svg } from "gpui-kit";
import { v_flex, h_flex, Button } from "gpui-base";
import { machines, spaces, agents, terminals, layout, run, theme } from "herdr";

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

// Reserve room for identity and controls, then budget icons, gaps and count digits.
function wrapBadges(counts, width) {
  const fixed = { blocked: 10, working: 19, idle: 14, done: 26 };
  return counts && width < Object.entries(counts).reduce((px, [kind, n]) =>
    n ? px + fixed[kind] + 7 * String(n).length : px, 128);
}

function rememberedSpaces() {
  try {
    const saved = JSON.parse(localStorage.getItem("machines.last-space") ?? "{}");
    return saved && typeof saved === "object" && !Array.isArray(saved) ? saved : {};
  } catch {
    return {};
  }
}

// All three panels attribute kept children before filtering by Space or machine.
function agentCounts(agentSnapshot, terminalSnapshot) {
  const owners = new Map(agentSnapshot.map(a => [a.address, a.space]));
  const statuses = new Map(agentSnapshot.map(a => [a.address, a.status]));
  const parents = new Map();
  const prefix = id => id.slice(0, id.indexOf('/') + 1);
  for (const child of terminalSnapshot) {
    if (child.state !== 'live' || !child.program?.agent || !child.parent || prefix(child.address) !== prefix(child.parent)) continue;
    parents.set(child.address, child.parent);
    if (!statuses.has(child.address)) statuses.set(child.address, child.status === 'error' ? 'blocked' : child.status === 'done' ? 'idle' : child.status);
  }
  const owner = address => {
    const parent = parents.get(address);
    if (parent) {
      parents.delete(address); // Resolve each edge once, even for cyclic snapshots.
      owners.set(address, owner(parent) ?? owners.get(address));
    }
    return owners.get(address);
  };
  const counts = new Map();
  for (const [address, status] of statuses) {
    const space = owner(address);
    if (!space || !['blocked', 'working', 'idle', 'done'].includes(status)) continue;
    const group = counts.get(space) ?? { blocked: 0, working: 0, idle: 0, done: 0 };
    group[status]++;
    counts.set(space, group);
  }
  return counts;
}

function machineCounts(candidates, bySpace) {
  let total;
  for (const space of candidates) {
    const counts = bySpace.get(space.id);
    if (!counts) continue;
    total ??= { blocked: 0, working: 0, idle: 0, done: 0 };
    for (const status of Object.keys(total)) total[status] += counts[status];
  }
  return total;
}

const palette = ['#22a99a', '#e3814f', '#5b8def', '#8b7cf6', '#3fae6a', '#d9649a'];
function machineAvatar(name) {
  let hash = 0;
  for (const ch of JSON.stringify(name)) hash = (31 * hash + ch.codePointAt(0)) >>> 0;
  const glyph = [...(name ?? 'This computer')][0]?.toUpperCase() ?? '?';
  return h_flex().size(18).flex_none().rounded(5).bg(palette[hash % palette.length]).items_center().justify_center().text_size(10.5).font_bold().text_color('#ffffff').child(glyph);
}

const labelFor = (count, status) => `${count} ${status === 'done' ? 'unseen result' : `${status} agent`}${count === 1 ? '' : 's'}`;
function badges(counts, t) {
  const unseen = labelFor(counts.done, 'done');
  return h_flex().flex_none().gap(5).items_center()
    .when(counts.blocked > 0, el => el.child(div().flex_none().text_size(10.5).font_semibold().text_color(t.blocked).tooltip(labelFor(counts.blocked, 'blocked')).child(`!${counts.blocked}`)))
    .when(counts.working > 0, el => el.child(h_flex().flex_none().gap(2).items_center().text_size(10.5).text_color(t.working).tooltip(labelFor(counts.working, 'working'))
      .child(svg('mods/workspace-chrome/spinner.svg').size(12).flex_none().text_color(t.working).spin(900))
      .child(String(counts.working))))
    .when(counts.idle > 0, el => el.child(h_flex().flex_none().gap(2).items_center().text_size(10.5).text_color(t.idle ?? t.dim).tooltip(labelFor(counts.idle, 'idle'))
      .child(div().size(7).rounded(4).border(1.5).border_color(t.idle ?? t.dim))
      .child(String(counts.idle))))
    .when(counts.done > 0, el => el.child(div().flex_none().px(5).rounded(7).text_size(10.5).font_semibold()
      .bg(t.ansi2 + '26').text_color(t.foreground).tooltip(unseen).accessibility_label(unseen).child(`✓ ${counts.done}`)));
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
    const width = find(layout(), 'sidebar')?.size?.px ?? Infinity;
    const compact = width < 160;
    const bySpace = compact ? null : agentCounts(agents(), terminals());
    const row = machine => {
      const name = machine.name ?? null;
      const label = name ?? "This computer";
      const candidates = snapshot.filter(space => sameMachine(space, name));
      const counts = bySpace && machineCounts(candidates, bySpace);
      const summary = counts ? Object.entries(counts).filter(([, n]) => n).map(([status, n]) => labelFor(n, status)) : [];
      const saved = remembered[keyFor(name)];
      const target = machine.layout === "ready" ? candidates.find(space => space.id === saved) ?? candidates[0] : null;
      const state = machine.layout === "loading" ? "Loading" : machine.layout === "ready" ? target ? "Ready" : "No spaces" : "Unavailable";
      const key = name === null ? 'local' : `remote-${name}`;
      const rowId = `machine-${key}`;
      const selected = (active?.machine ?? null) === name;
      const wrap = wrapBadges(counts, width);
      const identity = el => el
        .when(!compact, el => el.child(machineAvatar(name)))
        .child(div().flex_1().min_w(0).truncate().text_color(selected ? t.foreground : t.muted).child(label))
        .child(div().flex_none().text_size(10.5).text_color(t.dim).child(state));
      let item = target ? Button.new(rowId).flex() : h_flex().id(rowId);
      item = item
        .px(compact || counts ? 6 : 12)
        .rounded(7)
        .items_center()
        .text_size(12)
        .accessibility_label([label, state, target ? 'selectable' : 'not selectable', ...summary].join(', '))
        .when(!wrap, el => identity(el.h(28).gap(counts ? 4 : 6)).when(counts, el => el.child(badges(counts, t))))
        .when(wrap, el => el.flex_none().flex_col().py(4).gap(2)
          .child(identity(h_flex().w_full().gap(4).items_center()))
          .child(badges(counts, t).w_full().flex_wrap().gap(3)));
      if (selected) item = item.bg(t.selected);
      if (target) item = item.cursor_pointer().hover(s => s.bg(t.hover)).focus(s => s.bg(selected ? t.selected : t.hover)).on_click(() => {
        remembered[keyFor(name)] = target.id;
        localStorage.setItem("machines.last-space", JSON.stringify(remembered));
        run("space.select", { id: target.id });
      });
      if (machine.layout !== 'ready' || candidates.length) return item;
      const hint = `New Space on ${label}`;
      const add = Button.new(`machine-new-${key}`).flex().size(24).flex_none().items_center().justify_center()
        .rounded(6).cursor_pointer().hover(s => s.bg(t.hover)).focus(s => s.bg(t.selected))
        .tooltip(hint).accessibility_label(hint).text_color(t.foreground).child('+')
        .on_click(() => {
          if (machines().some(m => (m.name ?? null) === name && m.layout === 'ready') && !spaces().some(s => sameMachine(s, name))) {
            run('space.new', {machine: name ?? ''});
          }
        });
      return compact ? v_flex().flex_none().child(item).child(add.self_center())
        : h_flex().flex_none().items_center().child(item.flex_1().min_w(0)).child(add);
    };

    return v_flex()
      .size_full()
      .min_h(0)
      .bg(t.chrome)
      .border_b(1)
      .border_color(t.border)
      .child(div().px(compact ? 6 : 16).h(32).flex_none().flex().items_center().text_size(11.5).font_medium().text_color(t.dim).child("Machines"))
      .child(v_flex().flex_1().min_h(0).px(compact ? 0 : 6).gap(2).overflow_y_scrollbar().mode("always").children(machines().map(row)));
  }
}
