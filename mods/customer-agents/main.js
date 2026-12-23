// Adapted from Herdr's Agents mod: a Workspace tree with nested agents, sibling shells and folder labels.

import { View, div, image, svg } from "gpui-kit";
import { v_flex, h_flex, Button, ScrollHandle } from "gpui-base";
import { agents, terminals, panes, focused, spaces, machines, run, theme, props, openOverlay, closeOverlay, shared, setShared, window, layout } from "herdr";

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
  const fixed = { blocked: 10, working: 19, idle: 14, done: 68 };
  return counts && width < Object.entries(counts).reduce((px, [kind, n]) =>
    n ? px + fixed[kind] + 7 * String(n).length : px, 128);
}
const qualifiedId = (machine, id) => machine && id && !id.includes('/') ? `${machine}/${id}` : id;
const forestMode = () => (shared('forest.mode') ?? localStorage.getItem('forest.mode')) === 'space' ? 'space' : 'machine';
const setForestMode = mode => {
  localStorage.setItem('forest.mode', mode);
  setShared('forest.mode', mode);
};

// To the rail (on macOS wide enough for the traffic lights), or back to the width it had.
function toggleSidebar() {
  const width = find(layout(), "sidebar")?.size?.px;
  const narrow = width < 160;
  if (!narrow) setShared("sidebar.width", width);
  // Mods edited before the rail went by width still read the flag.
  setShared("sidebar.collapsed", !narrow);
  run("layout.resize", { id: "sidebar", px: narrow ? (shared("sidebar.width") ?? 268) : window()?.platform === "macos" ? 76 : 44 });
}

const RANK = { blocked: 4, done: 3, working: 2, idle: 1 };
// A sub-agent without a pane isn't in agents(): its raw word, error counting as
// blocked. It's never done: it reports to its parent, and the parent's done is the news.
// A kept sub-agent (one with a pane) is in agents() too: it keeps its own status, done included.
const kidStatus = (k, listed) => {
  if (listed.has(k.address)) return listed.get(k.address);
  const s = k.status;
  return s === "error" ? "blocked" : s === "done" ? "idle" : s;
};

// All three panels attribute kept children before filtering by Space or machine.
function agentCounts(agentSnapshot, terminalSnapshot, listed) {
  const owners = new Map(agentSnapshot.map(a => [a.address, a.space]));
  const statuses = new Map(listed);
  const parents = new Map();
  const prefix = id => id.slice(0, id.indexOf('/') + 1);
  for (const child of terminalSnapshot) {
    if (child.state !== 'live' || !child.program?.agent || !child.parent || prefix(child.address) !== prefix(child.parent)) continue;
    parents.set(child.address, child.parent);
    statuses.set(child.address, kidStatus(child, listed));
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

// Match customer-spaces, including its stored palette and whole leading emoji.
const MARK = { ansi6: "#22a99a", ansi3: "#e3814f", ansi4: "#5b8def", ansi5: "#8b7cf6", ansi2: "#3fae6a", ansi1: "#d9649a" };
const EMOJI = /^(?:[#*0-9]\uFE0F?\u20E3|\p{Regional_Indicator}{2}|(?:\p{Emoji_Presentation}|(?=[\u{1F000}-\u{1FFFF}])\p{Extended_Pictographic}|\p{Extended_Pictographic}(?=\uFE0F)|\p{Emoji_Modifier_Base}(?=\p{Emoji_Modifier}))\uFE0F?[\p{Emoji_Modifier}\u{E0020}-\u{E007F}]*(?:\u200D\p{Extended_Pictographic}\uFE0F?\p{Emoji_Modifier}?)*)(?![\p{Grapheme_Extend}\p{Emoji_Modifier}\u200D])/u;
function spaceAvatar(name, color = 'ansi6', t) {
  const fill = color.startsWith('#') ? color : (MARK[color] ?? t[color]);
  const glyph = EMOJI.exec(name)?.[0] ?? ([...name][0]?.toUpperCase() ?? '?');
  return h_flex().size(18).flex_none().rounded(5).bg(fill).items_center().justify_center().text_size(10.5).font_bold().text_color('#ffffff').child(glyph);
}

// A child agent belongs to its parent's row, not to a second tab or Pinned section.
// The caller passes only root agents here; withKids renders their live descendants.
function customSections(spaces, roots, shells, panes, machine) {
  const group = (id, label, host = {}) => ({ id, label, ...host, members: [], terminals: [] });
  const sections = spaces.map(s => ({ ...group(`sp-${s.id}`, s.name, { spaceId: s.id }), tabs: s.tabs.map(tab =>
    group(`tab-${tab.id}`, tab.named || !/^\d+$/.test(tab.name) ? tab.name : `Tab ${tab.name}`, { spaceId: s.id, tabId: tab.id })) }));
  const bySpace = new Map(spaces.map((s, i) => [s.id, sections[i]]));
  const byTab = new Map(spaces.flatMap((s, i) => s.tabs.map((tab, j) => [tab.id, [sections[i], sections[i].tabs[j]]])));
  const other = { ...group(machine ? `other-terminals-${machine}` : 'other-terminals', 'Other terminals'), tabs: [] };
  function add(item, key, tabId, spaceId) {
    let [section, tab] = byTab.get(tabId) ?? [bySpace.get(spaceId) ?? other];
    if (!tab) {
      if (!section.unassigned) {
        section.unassigned = group(`unassigned-${section.id}`, 'No tab');
        section.tabs.push(section.unassigned);
      }
      tab = section.unassigned;
    }
    section[key].push(item);
    tab[key].push(item);
  }
  for (const a of roots) add(a, 'members', a.tab, a.space);
  // Core labels are local to the shell's machine; pane and space snapshots are already qualified.
  for (const s of shells) add(s, 'terminals', panes.get(s.address)?.tab ?? qualifiedId(machine, s.labels?.['herdr.tab']), qualifiedId(machine, s.labels?.['herdr.space']));
  return [...sections, ...(other.members.length || other.terminals.length ? [other] : [])];
}

function duration(ms) {
  const m = Math.floor(ms / 60000);
  if (m < 1) return "<1m";
  if (m < 60) return `${m}m`;
  const h = Math.floor(m / 60);
  return h < 24 ? `${h}h` : `${Math.floor(h / 24)}d`;
}

// The agent's icon from the app's program table: a one-color glyph or a picture.
function icon(p, size, color) {
  if (!p?.icon) return null;
  return p.tint ? svg(p.icon).size(size).flex_none().text_color(color) : image(p.icon).w(size).h(size).flex_none();
}

export default class Agents extends View {
  init(_props, cx) {
    if (props()?.modeMenu) {
      this.menuFocus = cx.focus_handle();
      this.menuFocus.focus();
      return;
    }
    this.folded = new Set();
    this.scroll = ScrollHandle.new();
    // Each agent's last state and when it changed (ms), kept across restarts.
    try { this.changed = JSON.parse(localStorage.getItem("changed") ?? "{}"); } catch { this.changed = {}; }
    if (!this.changed || typeof this.changed !== "object" || Array.isArray(this.changed)) this.changed = {};
    try { this.pendingPins = JSON.parse(localStorage.getItem("pins") ?? "[]"); } catch { this.pendingPins = []; }
    if (!Array.isArray(this.pendingPins)) this.pendingPins = [];
    if (!this.pendingPins.length) localStorage.removeItem("pins");
    this.migratingPins = new Set();
    cx.timer.every(30000, (cx) => cx.notify());
  }

  // Stamps rows whose state changed. Done and idle count as one: looking at a
  // finished agent turns done into idle, and looking isn't the agent doing anything.
  track(list, now) {
    let dirty = false;
    for (const a of list) {
      const s = a.status === "done" ? "idle" : a.status;
      if (this.changed[a.address]?.s === s) continue;
      this.changed[a.address] = { s, at: now };
      dirty = true;
    }
    if (!dirty) return;
    // Gone and old: the list alone is empty right after a start.
    const listed = new Set(list.map((a) => a.address));
    for (const [k, c] of Object.entries(this.changed)) if (!listed.has(k) && now - c.at > 30 * 86400000) delete this.changed[k];
    localStorage.setItem("changed", JSON.stringify(this.changed));
  }

  // Keep offline pins until their terminal returns, and keep each pending until
  // core echoes the label so a failed write doesn't erase the old pin.
  migratePins(all) {
    const listed = new Map(all.filter((t) => t.state === "live").map((t) => [t.address, t]));
    const pending = this.pendingPins.filter((address) => {
      const terminal = listed.get(address);
      if (!terminal) return true;
      if (terminal.labels?.["herdr.pinned"]) return false;
      if (!this.migratingPins.has(address)) {
        this.migratingPins.add(address);
        run("terminal.pin", { terminal: address, pinned: true });
      }
      return true;
    });
    if (pending.length === this.pendingPins.length) return;
    this.pendingPins = pending;
    if (pending.length) localStorage.setItem("pins", JSON.stringify(pending));
    else localStorage.removeItem("pins");
  }

  since(a) {
    return this.changed[a.address]?.at ?? 0;
  }

  rank(a) {
    return RANK[a.status] ?? 0;
  }

  peek(addr) {
    run("terminal.peek", { terminal: addr });
  }

  // Live sub-agents of `addr`, depth first, each with the tree lines in front of it.
  tree(all, addr, lead = []) {
    const kids = all.filter((k) => k.parent === addr && k.state === "live" && k.program?.agent);
    return kids.flatMap((k, i) => {
      const last = i === kids.length - 1;
      return [
        { t: k, lines: [...lead, last ? "└" : "├"] },
        ...this.tree(all, k.address, [...lead, last ? "" : "│"]),
      ];
    });
  }

  terminalLabel(address, name) {
    const cwd = this.cwdByAddress.get(address);
    if (!cwd) return name;
    const windows = /^(?:[A-Za-z]:|\\\\)/.test(cwd);
    const parts = cwd.split(windows ? /[\\/]+/ : /\/+/).filter(Boolean);
    const folder = windows && /^[A-Za-z]:[\\/]$/.test(cwd) ? cwd : parts.at(-1) ?? '/';
    return `${name} · ${folder}`;
  }

  subRow(t, s, shown, compact, showAddress, hasPane = false, when = 0, now = Date.now()) {
    const k = s.t;
    const st = kidStatus(k, this.listed);
    const pic = icon(k.program, 14, t.foreground);
    const on = k.address === shown;
    return h_flex()
      .id(`sub-${k.address}`)
      .pl(showAddress && !s.lines.length ? 32 : 39)
      .pr(8)
      .rounded(8)
      .h(26)
      .flex_none()
      .gap(0)
      .items_center()
      .text_size(12.5)
      .when(on, (el) => el.bg(t.raised))
      .hover((s) => s.bg(t.hover))
      .on_click(() => (hasPane || this.listed.has(k.address) ? run("pane.focus", { terminal: k.address }) : this.peek(k.address)))
      .children(s.lines.map(l => div().self_start().mt(-4).w(9).h(17).mr(4).flex_none()
        .when(Boolean(l), el => el.border_l(1.5).border_color(t.input))
        .when(l === "└" || l === "├", el => el.border_b(1.5).rounded_bl(6))))
      .when(Boolean(pic), el => el.child(div().mr(8).child(pic)))
      .child(div().flex_1().min_w(0).truncate().text_color(on ? t.foreground : t.muted).child(this.terminalLabel(k.address, k.name || k.template || k.program?.name || k.address)))
      .when(showAddress, el => el.child(div().mx(4).flex_none().text_size(10).font_bold().text_color(t.accent).child(k.address)))
      .when(Boolean(when), el => el.child(div().flex_none().text_size(11).text_color(t.dim).child(duration(now - when))))
      .child(this.status(t, { status: st }, compact));
  }

  // compact: a ! for blocked where a header already says "Needs you".
  status(t, a, compact = false) {
    const color = t[a.status] ?? t.dim;
    if (a.status === "working") return svg("mods/workspace-chrome/spinner.svg").size(12).mx(1).flex_none().text_color(t.working).spin(900);
    if (a.status === "blocked" && compact) return div().size(14).flex_none().rounded(4).bg(t.blocked + "26").text_size(10.5).font_bold().text_color(t.blocked).flex().items_center().justify_center().child("!");
    if (a.status === "blocked") return div().flex_none().px(6).h(18).rounded(5).bg(t.blocked + "26").text_size(10.5).font_semibold().text_color(t.blocked).flex().items_center().child("Needs you");
    // Idle: a ring; done: a dot.
    if (a.status === "idle") return div().size(7).mx(3).flex_none().rounded(4).border(1.5).border_color(t.idle ?? t.dim);
    return div().size(7).mx(3).flex_none().rounded(4).bg(a.status === "done" ? color : t.dim + "00");
  }

  badges(counts, t) {
    const label = (count, status) => `${count} ${status} agent${count === 1 ? "" : "s"}`;
    const unseen = `${counts.done} unseen result${counts.done === 1 ? '' : 's'}`;
    return h_flex().flex_none().gap(5).items_center()
      .when(counts.blocked > 0, el => el.child(div().flex_none().text_size(10.5).font_semibold().text_color(t.blocked).tooltip(label(counts.blocked, "blocked")).child(`!${counts.blocked}`)))
      .when(counts.working > 0, el => el.child(h_flex().flex_none().gap(2).items_center().text_size(10.5).text_color(t.working).tooltip(label(counts.working, "working"))
        .child(svg("mods/workspace-chrome/spinner.svg").size(12).flex_none().text_color(t.working).spin(900))
        .child(String(counts.working))))
      .when(counts.idle > 0, el => el.child(h_flex().flex_none().gap(2).items_center().text_size(10.5).text_color(t.idle ?? t.dim).tooltip(label(counts.idle, "idle"))
        .child(div().size(7).rounded(4).border(1.5).border_color(t.idle ?? t.dim))
        .child(String(counts.idle))))
      .when(counts.done > 0, el => el.child(div().flex_none().px(5).rounded(7).text_size(10.5).font_semibold()
        .bg(t.ansi2 + '26').text_color(t.foreground).tooltip(unseen).accessibility_label(unseen).child(`✓ Finished ${counts.done}`)));
  }

  render(cx) {
    const t = theme();
    const spaceSnapshot = spaces();
    const activeSpace = spaceSnapshot.find(s => s.active);
    const machine = activeSpace?.machine ?? null;
    const machineName = machine ?? 'This computer';
    const mode = forestMode();
    const popup = props();
    if (popup?.modeMenu) {
      const machineDetail = `Follows selected Space · ${activeSpace ? machineName : 'No Space selected'}`;
      const spaceDetail = `Follows selected Space · ${activeSpace?.name ?? 'No Space selected'}`;
      const choice = (id, value, label, detail) => {
        let button = Button.new(id);
        if (mode === value) button = button.track_focus(this.menuFocus);
        return button.flex().flex_col().px(8).py(5).rounded(5).cursor_pointer().hover(s => s.bg(t.hover)).focus(s => s.bg(t.selected))
          .accessibility_label(`${label} mode${mode === value ? ' selected' : ''}. ${detail}`).on_click(() => {
            setForestMode(value);
            closeOverlay(popup.overlay);
          })
          .child(div().text_size(13).text_color(t.foreground).child(`${mode === value ? '✓ ' : ''}${label}`))
          .child(div().text_size(11).text_color(t.muted).truncate().tooltip(detail).child(detail));
      };
      return v_flex().p(4).bg(t.popover)
        .child(choice('mode-machine', 'machine', 'Machine', machineDetail))
        .child(choice('mode-space', 'space', 'Space', spaceDetail));
    }
    const width = find(layout(), 'sidebar')?.size?.px ?? Infinity;
    const collapsed = width < 160;
    const layouts = machines();
    const availability = layouts.find(m => m.name === machine)?.layout;
    let notice;
    if (!activeSpace) notice = layouts.some(m => m.layout === 'loading') ? 'Loading spaces…' : 'Select a Space';
    else if (availability !== 'ready') notice = availability === 'loading' ? `Loading ${machineName}…` : `${machineName} unavailable`;
    const spaceList = notice ? [] : spaceSnapshot.filter(s => mode === 'space' ? s.id === activeSpace.id : (s.machine ?? null) === machine);
    const spaceIds = new Set(spaceList.map(s => s.id));
    const onMachine = ({ address }) => machine === null ? !address.includes('/') : address.startsWith(`${machine}/`);

    const agentSnapshot = agents();
    const terminalSnapshot = terminals();
    this.listed = new Map(agentSnapshot.map(a => [a.address, a.status]));
    const shells = terminalSnapshot.filter(t => t.state === 'live' && !this.listed.has(t.address) && !t.program?.agent);
    // Elapsed status and legacy pins track the host, not which machine is currently visible.
    const now = Date.now();
    this.track([...agentSnapshot, ...shells], now);
    this.migratePins(terminalSnapshot);
    let list = agentSnapshot.filter(a => spaceIds.has(a.space) && onMachine(a));
    const all = notice ? [] : terminalSnapshot.filter(onMachine);
    const direct = notice ? [] : shells.filter(onMachine).filter(s => mode !== 'space' || qualifiedId(machine, s.labels?.['herdr.space']) === activeSpace.id);
    const descendants = new Map(list.map((a) => [a.address, this.tree(all, a.address)]));
    const listedDescendants = new Set([...descendants.values()].flatMap((kids) => kids.map((kid) => kid.t.address).filter((address) => this.listed.has(address))));
    const headingCounts = collapsed ? null : agentCounts(agentSnapshot, terminalSnapshot, this.listed);
    const colors = shared('space.colors') ?? {};
    const shown = focused()?.terminal;
    let focusedRow;
    // Kept child agents have one nested row, while compact mode keeps every agent reachable.
    const nested = new Set(collapsed ? [] : listedDescendants);
    list = list.filter((a) => !nested.has(a.address));
    const pinned = list.filter((a) => a.pinned);
    list = [...pinned, ...list.filter((a) => !a.pinned)];

    const withKids = (a, i) => {
      const subs = collapsed ? [] : descendants.get(a.address);
      const r = row(a, i, subs);
      if (a.address === shown) focusedRow = r;
      if (this.folded.has(a.address)) return [r];
      return [r, ...subs.map(s => {
        const child = this.subRow(t, s, shown, false, true);
        if (s.t.address === shown) focusedRow = child;
        return child;
      })];
    };

    // The fold chevron; folded, the count too, colored by the most urgent one.
    const fold = (a, subs) => {
      const sts = subs.map((s) => kidStatus(s.t, this.listed));
      const top = sts.reduce((m, s) => ((RANK[s] ?? 0) > (RANK[m] ?? 0) ? s : m), null);
      const open = !this.folded.has(a.address);
      return div()
        .id(`fold-${a.address}`)
        .h(18)
        .px(3)
        .gap(3)
        .flex()
        .items_center()
        .rounded(4)
        .text_size(11)
        .text_color(open ? t.dim : (t[top] ?? t.dim))
        .cursor_pointer()
        .hover((s) => s.bg(t.hover).text_color(t.foreground))
        .on_click((_e, cx) => {
          cx.stop_propagation();
          open ? this.folded.add(a.address) : this.folded.delete(a.address);
          cx.notify();
        })
        .child(svg(`mods/workspace-chrome/chevron-${open ? "down" : "right"}.svg`).size(11).flex_none())
        .when(!open, (el) => el.child(String(subs.length)));
    };

    // Read each host snapshot once; host reads copy the whole collection into JS.
    const paneList = panes();
    const row = (a, i, subs = []) => {
      const pic = icon(a.program, 16, t.foreground);
      if (collapsed) {
        return h_flex()
          .id(`ag-${a.address}`)
          .h(26)
          .mx(6)
          .px(2)
          .rounded(6)
          .flex_none()
          .items_center()
          .gap(4)
          .when(a.focused, (el) => el.bg(t.selected))
          .hover((s) => s.bg(t.hover))
          .on_click(() => run("pane.focus", { pane: a.pane }))
          .child(div().flex_1().min_w(0).whitespace_nowrap().text_right().font_bold().text_color(t.accent).child(a.address))
          .child(h_flex().w(14).flex_none().items_center().justify_center().child(this.status(t, a, true)));
      }
      const when = this.since(a);
      const idle = a.status === "idle" && !a.focused;
      const isPinned = a.pinned;
      const pin = div()
        .id(`pin-${a.address}`)
        .flex_none()
        .p(2)
        .rounded(4)
        .text_color(t.dim)
        .cursor_pointer()
        .hover((s) => s.bg(t.hover).text_color(t.foreground))
        .tooltip(isPinned ? "Unpin" : "Pin to the top")
        .on_click((_e, cx) => {
          cx.stop_propagation();
          run("terminal.pin", { terminal: a.address, pinned: !isPinned });
          // The row moves away from under the pointer, and no hover-out comes.
          this.hovered = null;
          cx.notify();
        })
        .child(svg(`mods/workspace-chrome/${isPinned ? "pin-off" : "pin"}.svg`).size(13));
      const name = this.terminalLabel(a.address, a.pane_name || a.program?.name || a.title || a.address);
      return h_flex()
        .id(`ag-${a.address}`)
        .px(8)
        .pl(32)
        .h(30)
        .flex_none()
        .rounded(8)
        .items_center()
        .gap(9)
        .when(a.focused, (el) => el.bg(t.selected))
        .cursor_pointer()
        .hover((s) => s.bg(t.hover))
        .on_hover((on, cx) => {
          if (on) this.hovered = a.address;
          else if (this.hovered === a.address) this.hovered = null;
          cx.notify();
        })
        .on_click(() => run("pane.focus", { pane: a.pane }))
        .when(Boolean(pic), el => el.child(div().id(`agent-fold-${a.address}`)
          .when(subs.length > 0, el => el.on_click((_e, cx) => {
            cx.stop_propagation();
            this.folded.has(a.address) ? this.folded.delete(a.address) : this.folded.add(a.address);
            cx.notify();
          })).child(pic)))
        .child(h_flex().flex_1().min_w(0).gap(5).items_center()
          .child(div().min_w(0).max_w(200).truncate().text_color(idle ? t.muted : t.foreground).child(name)))
        .child(div().text_size(10).font_bold().text_color(t.accent).child(a.address))
        .when(subs.length > 0, el => el.child(fold(a, subs)))
        .when(this.hovered === a.address, el => el.child(pin))
        .when(this.hovered !== a.address && Boolean(when), el => el.child(div().flex_none().text_size(11).text_color(t.dim).child(duration(now - when))))
        .child(this.status(t, a));
    };

    const terminalPanes = new Map(paneList.map(p => [p.terminal, p]));
    this.cwdByAddress = new Map(all.map(t => [t.address, t.foreground?.cwd]));
    for (const pane of paneList) if (pane.terminal && pane.cwd) this.cwdByAddress.set(pane.terminal, pane.cwd);
    const groups = customSections(spaceList, list, direct, terminalPanes, machine);
    const activeTab = activeSpace?.tabs.find((tab) => tab.active);
    const activePath = !notice && `${activeSpace.id}\u0000${activeTab?.id ?? ""}`;
    if (activePath) {
      const initial = this.activePath === undefined;
      const changed = !initial && activePath !== this.activePath;
      const known = this.spaceIds ?? new Set();
      for (const space of spaceList) if (space.id !== activeSpace.id && (changed || !known.has(space.id))) this.folded.add(`sp-${space.id}`);
      if (changed) {
        this.folded.delete(`sp-${activeSpace.id}`);
        if (activeTab) this.folded.delete(`tab-${activeTab.id}`);
      }
      this.activePath = activePath;
      this.spaceIds = spaceIds;
    } else {
      this.activePath = null;
      this.revealedPath = null;
      this.revealedAt = -1;
      this.spaceIds = new Set();
    }

    const focusScope = `${mode}\u0000${activePath || ''}`;
    if (shown !== this.revealedFocus || focusScope !== this.focusScope) {
      const revealFocused = g => {
        if (g.tabs) {
          if (!g.tabs.some(revealFocused)) return false;
        } else {
          const member = g.members.find(a => a.address === shown || descendants.get(a.address)?.some(s => s.t.address === shown));
          if (!member && !g.terminals.some(item => item.address === shown)) return false;
          if (member) this.folded.delete(member.address);
        }
        this.folded.delete(g.id);
        return true;
      };
      this.revealedFocus = shown && !collapsed && groups.some(revealFocused) ? shown : null;
      this.focusScope = focusScope;
    }

    // A real host heading selects; its chevron folds. Synthetic headings have no
    // navigation target, so their heading remains a fold control.
    const header = (g, isTab) => {
      const open = !this.folded.has(g.id);
      const isSpace = !isTab && g.spaceId;
      const counts = isSpace && headingCounts.get(g.spaceId);
      const count = g.members.length + g.terminals.length;
      const canFold = g.tabs ? g.tabs.length > 0 : count > 0;
      const active = Boolean(g.tabId && g.spaceId === activeSpace?.id && activeSpace.tabs.find((tab) => tab.id === g.tabId)?.active);
      const toggle = (cx) => {
        open ? this.folded.add(g.id) : this.folded.delete(g.id);
        cx.notify();
      };
      const wrap = wrapBadges(counts, width);
      const heading = (wrap ? v_flex() : h_flex())
        .id(g.id)
        .px(8)
        .when(isTab, el => el.pl(20))
        .pt(8)
        .when(!wrap, el => el.h(30).gap(6).items_center())
        .when(wrap, el => el.gap(2).pb(3))
        .flex_none()
        .text_size(11)
        .font_medium()
        .cursor_pointer()
        .when(active, el => el.bg(t.selected))
        .hover((s) => s.text_color(t.foreground))
        .on_click((_e, cx) => {
          if (!g.spaceId) return canFold && toggle(cx);
          if (g.spaceId !== activeSpace?.id) run("space.select", { id: g.spaceId });
          if (g.tabId) run("tab.select", { id: g.tabId });
        });
      const line = (wrap ? h_flex().w_full().gap(6).items_center() : heading)
        .when(isSpace, el => el.child(spaceAvatar(g.label, colors[g.spaceId], t)))
        .child(div().min_w(0).truncate().text_color(t.dim).child(g.label))
        .when(counts && !wrap, el => el.child(this.badges(counts, t)))
        .child(div().flex_1())
        .when(canFold, (el) => el.child(div()
          .id(`fold-${g.id}`)
          .flex_none()
          .p(3)
          .rounded(4)
          .hover((s) => s.bg(t.hover))
          .on_click((_e, cx) => {
            cx.stop_propagation();
            toggle(cx);
          })
          .child(svg(`mods/workspace-chrome/chevron-${open ? "down" : "right"}.svg`).size(11).flex_none().text_color(t.dim))));
      return wrap ? heading.child(line).child(this.badges(counts, t).w_full().flex_wrap().gap(3)) : line;
    };
    const terminalRow = terminal => {
      const item = this.subRow(t, { t: terminal, lines: [] }, shown, false, true, terminalPanes.has(terminal.address), this.since(terminal), now);
      if (terminal.address === shown) focusedRow = item;
      return item;
    };
    let before = 0;
    let activeAt = -1;
    const groupRows = (g, isTab = false) => {
      const at = before++;
      if (g.spaceId === activeSpace?.id && (g.tabId === activeTab?.id || (!activeTab && !g.tabId))) activeAt = at;
      const heading = header(g, isTab);
      if (this.folded.has(g.id)) return [heading];
      if (g.tabs) return [heading, ...g.tabs.flatMap(tab => groupRows(tab, true))];
      const items = [...g.members.flatMap(withKids), ...g.terminals.map(terminalRow)];
      before += items.length;
      return [heading, ...items];
    };
    const rows = notice ? [div().px(6).py(4).text_size(11).text_color(t.dim).truncate().tooltip(notice).child(notice)]
      : collapsed ? list.flatMap(withKids) : groups.flatMap(g => groupRows(g));
    const focusedAt = rows.indexOf(focusedRow);
    const revealHeading = activePath && (activePath !== this.revealedPath || activeAt !== this.revealedAt);
    if (revealHeading) {
      this.revealedPath = activePath;
      this.revealedAt = activeAt;
      if (activeAt >= 0 && focusedAt < 0) this.scroll.scroll_to_item(activeAt);
    }
    this.revealTarget = focusedAt >= 0 ? focusedAt : shown ? -1 : this.revealedAt;
    if (focusedAt >= 0 && (shown !== this.scrolledFocus || revealHeading)) this.scroll.scroll_to_item(focusedAt);
    this.scrolledFocus = focusedAt >= 0 ? shown : null;

    return v_flex()
      .size_full()
      .min_h(0)
      .bg(t.chrome)
      .border_t(1)
      .border_color(t.border)
      .text_size(13)
      .when(!collapsed, (el) =>
        el.child(
          h_flex()
            .px(16)
            .h(41)
            .pt(14)
            .pb(5)
            .flex_none()
            .items_center()
            .justify_between()
            .child(div().min_w(0).truncate().text_size(11.5).font_medium().text_color(t.dim).child(activeSpace ? `Forest · ${mode === 'space' ? activeSpace.name : machineName}` : 'Forest'))
            .child(Button.new('forest-mode').flex_none().px(4)
              .accessibility_label('Forest mode')
              .text_size(11)
              .text_color(t.dim)
              .cursor_pointer()
              .hover((s) => s.text_color(t.foreground))
              .focus(s => s.bg(t.selected))
              .on_click(() => openOverlay({ mod: 'customer-agents', kind: 'popup', width: 220, props: { modeMenu: true } }))
              .child('Mode ▾')),
        ),
      )
      .child(v_flex().id("ag-list").flex_1().min_h(0).px(collapsed ? 0 : 8).overflow_y_scrollbar().mode("always").track_scroll(this.scroll)
        .on_size_change((_size, cx) => { if (this.revealTarget >= 0) { this.scroll.scroll_to_item(this.revealTarget); cx.notify(); } }).children(rows))
      .when(collapsed, (el) =>
        el.child(
          h_flex()
            .h(28)
            .items_center()
            .justify_center()
            .child(
              div()
                .id("collapse")
                .text_size(13)
                .text_color(t.dim)
                .hover((s) => s.text_color(t.foreground))
                .on_click(toggleSidebar)
                .child("»"),
            ),
        ),
      );
  }
}
