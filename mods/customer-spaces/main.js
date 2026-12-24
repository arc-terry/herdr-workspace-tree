// Adapted from Herdr's Spaces mod; see HERDR-LICENSE.txt and NOTICE.md.
// Peer Spaces on the active machine. Keep host indices for shortcuts and moves.

import { View, div, svg } from "gpui-kit";
import { v_flex, h_flex, ScrollHandle, Button } from "gpui-base";
import { spaces, agents, terminals, machines, panes, run, openOverlay, exec, hc, notify, theme, shared, setShared, watchFolder, window, layout } from "herdr";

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

// Where a space is now: its first terminal's live folder, else where it was made.
// `ps`: panes(), read once by the caller (each read copies every pane).
function place(s, ps) {
  const tabs = new Set((s.tabs ?? []).map((c) => c.id));
  return ps.find((p) => tabs.has(p.tab) && p.cwd)?.cwd || s.folder;
}
const machineOf = space => space.machine ?? null;
function scope(sp) {
  const active = sp.find(s => s.active);
  const machine = active && machineOf(active);
  const hosts = machines();
  const layout = hosts.find(m => m.name === machine)?.layout;
  const label = machine ?? 'This computer';
  let notice;
  if (!active) notice = hosts.some(m => m.layout === 'loading') ? 'Loading spaces…' : 'Select a machine';
  else if (layout !== 'ready') notice = layout === 'loading' ? `Loading ${label}…` : `${label} unavailable`;
  return { active, machine, label, notice, unavailable: layout === 'unavailable' || !layout };
}
const RAIL_CELL = 32;
// On busy rows, let the git tail shrink before the Space name.
const SIDE_MIN = 48;
const railCell = (el) => h_flex().flex_none().justify_center().child(el);
const where = (s, ps) => JSON.stringify([s.machine ?? null, place(s, ps)]);
const base = (path) => path.replace(/\/+$/, "").split("/").pop();
// A repo's name from its git folder: the folder holding .git, a bare repo's own
// name, or the folder holding a hidden bare repo (<project>/.bare).
const repoName = (common) => {
  if (common.endsWith("/.git")) return base(common.slice(0, -5));
  const own = base(common);
  return own === ".bare" ? base(common.slice(0, -own.length - 1)) : own.replace(/\.git$/, "");
};
// Changes made outside Herdr (an editor's save, a commit in another app): looked
// for this often, in repos the list shows, while the window is in front.
const FALLBACK = 60000;
// Places looked at together (two git runs each). All at once, a few hundred spaces
// run out of the app's open files (256 when started from the Dock on macOS) or
// past a machine core's 16 running execs, and those spaces wait for FALLBACK.
const AT_ONCE = 6;

// Both runs, finished: a place isn't done while one of its runs still holds a slot.
async function both(a, b) {
  const done = await Promise.allSettled([a, b]);
  const failed = done.find((d) => d.status === "rejected");
  if (failed) throw failed.reason;
  return done.map((d) => d.value);
}

// What a stored color name looks like on an avatar (the same in every mod
// that draws space avatars): one strong color per hue, light and dark alike.
const MARK = { ansi6: "#22a99a", ansi3: "#e3814f", ansi4: "#5b8def", ansi5: "#8b7cf6", ansi2: "#3fae6a", ansi1: "#d9649a" };

// Keep the whole leading emoji in the avatar (same rule in spaces and picker).
// Newer pictographs such as 🖥 may be drawn as emoji without VS16. A trailing
// selector, modifier or joiner can signal that we matched only part of a glyph.
const EMOJI = /^(?:[#*0-9]\uFE0F?\u20E3|\p{Regional_Indicator}{2}|(?:\p{Emoji_Presentation}|(?=[\u{1F000}-\u{1FFFF}])\p{Extended_Pictographic}|\p{Extended_Pictographic}(?=\uFE0F)|\p{Emoji_Modifier_Base}(?=\p{Emoji_Modifier}))\uFE0F?[\p{Emoji_Modifier}\u{E0020}-\u{E007F}]*(?:\u200D\p{Extended_Pictographic}\uFE0F?\p{Emoji_Modifier}?)*)(?![\p{Grapheme_Extend}\p{Emoji_Modifier}\u200D])/u;
function spaceAvatar(name) {
  return EMOJI.exec(name)?.[0] ?? ([...name][0]?.toUpperCase() ?? "?");
}

// A space speaks up only when something in it needs you.
export function glyph(status) {
  return status === "blocked" || status === "done" ? "●" : "·";
}

export function tone(t, status) {
  return t[status] ?? t.unknown;
}

// All three panels attribute kept children before filtering by Space or machine.
function agentSummaries(agentSnapshot, terminalSnapshot) {
  const entries = new Map(agentSnapshot.map(agent => [agent.address, {agent, status: agent.status}]));
  const owners = new Map(agentSnapshot.map(a => [a.address, a.space]));
  const parents = new Map();
  const prefix = id => id.slice(0, id.indexOf('/') + 1);
  for (const terminal of terminalSnapshot) {
    if (terminal.state !== 'live' || !terminal.program?.agent) continue;
    const {address, parent, status} = terminal;
    const listed = entries.get(address);
    if (listed) listed.terminal = terminal;
    if (!parent || prefix(address) !== prefix(parent)) continue;
    parents.set(address, parent);
    // Only the listed status knows whether a finished result is still unseen.
    if (!listed) entries.set(address, {terminal, status: status === 'error' ? 'blocked' : status === 'done' ? 'idle' : status});
  }
  const owner = address => {
    const parent = parents.get(address);
    if (parent) {
      parents.delete(address); // Resolve each edge once, even for cyclic snapshots.
      owners.set(address, owner(parent) ?? owners.get(address));
    }
    return owners.get(address);
  };
  const summaries = new Map();
  for (const [address, entry] of entries) {
    const space = owner(address);
    const {status} = entry;
    if (!space || !['blocked', 'working', 'idle', 'done'].includes(status)) continue;
    const group = summaries.get(space) ?? { counts: { blocked: 0, working: 0, idle: 0, done: 0 }, attention: [] };
    group.counts[status]++;
    if (status === 'blocked' || status === 'done') group.attention.push({address, ...entry});
    summaries.set(space, group);
  }
  return summaries;
}

export default class Spaces extends View {
  init(_props, cx) {
    this.git = {}; // where() -> { name, branch, ahead, behind, repo }, null: not a repo
    this.checked = {}; // where() -> when it was last looked at
    this.unsure = new Set(); // where()s git couldn't answer for (a machine away)
    this.pending = new Set(); // where()s to look at next
    this.busy = {}; // pane -> an agent working or a program in front of its shell
    this.ready = {}; // machine -> its layout was readable at the last look
    this.at = {}; // space -> its where() at the last look
    this.watching = new Map(); // local repos' pending folder watches
    // Give newly created Spaces a moment to acquire their Git details.
    this.shown = new Set(spaces().map((s) => s.id));
    this.born = {};
    this.pressed = null;
    this.over = null;
    this.scroll = ScrollHandle.new(); // the list's position: the active space is brought into view through it
    this.activeAt = -1; // the active space's place among the list's children (headers and rows), -1 when not drawn
    this.machines = [];
    try {
      this.reconnecting = JSON.parse(localStorage.getItem("machines.reconnecting") ?? "{}");
      if (!this.reconnecting || typeof this.reconnecting !== "object" || Array.isArray(this.reconnecting)) this.reconnecting = {};
      for (const state of Object.values(this.reconnecting)) state.busy = false;
    } catch { this.reconnecting = {}; }
    this.refreshMachines(cx);
    cx.timer.every(15000, cx => this.refreshMachines(cx));
    // Refresh only when the refs could have changed (see `due`).
    cx.timer.every(250, (cx) => this.checkNew(cx));
  }

  checkNew(cx) {
    const now = Date.now();
    const sp = spaces();
    for (const s of sp) if (!this.shown.has(s.id)) this.born[s.id] ??= now;
    const due = this.due(now, sp, panes());
    if (due.size) this.refreshGit(due, cx);
    if (sp.some((s) => !this.shown.has(s.id))) cx.notify();
  }

  // Places whose git could have changed: new ones (a new space, a cd), where a
  // command or an agent's turn just ended (a checkout, a commit, edits), those on
  // a machine that is back, and repos in view whose fallback is due.
  due(now, sp, ps) {
    // Moved there: what it knew of that place may be old.
    const at = {};
    for (const s of sp) at[s.id] = where(s, ps);
    const keys = new Set(Object.values(at).filter((k) => JSON.parse(k)[1]));
    for (const k of Object.keys(this.git)) if (!keys.has(k)) {
      delete this.git[k];
      delete this.checked[k];
      this.unsure.delete(k);
    }
    const repos = new Set(Object.values(this.git).filter(Boolean).map((g) => g.repo));
    for (const [repo, pending] of this.watching) if (!repos.has(JSON.stringify([null, repo]))) {
      this.watching.delete(repo);
      pending.cancel();
    }
    const due = new Set([...keys].filter((k) => !(k in this.git)));
    for (const [id, k] of Object.entries(at)) if (this.at[id] && this.at[id] !== k && keys.has(k)) due.add(k);
    this.at = at;
    const spaceOf = {};
    for (const s of sp) for (const t of s.tabs ?? []) spaceOf[t.id] = s;
    const busy = {};
    for (const p of ps) {
      if (!p.terminal || !spaceOf[p.tab]) continue;
      busy[p.pane] = p.status === "working" || !(p.program?.shell || p.program?.agent);
      if (this.busy[p.pane] && !busy[p.pane]) this.sameRepo(at[spaceOf[p.tab].id], keys).forEach((k) => due.add(k));
    }
    this.busy = busy;
    for (const m of machines()) {
      const ready = m.layout === "ready";
      if (ready && this.ready[m.name] === false) for (const k of keys) if (JSON.parse(k)[0] === m.name) due.add(k);
      this.ready[m.name] = ready;
    }
    if (window().active) {
      for (const k of keys) {
        const asks = this.git[k] || this.unsure.has(k);
        if (asks && now - (this.checked[k] ?? 0) > FALLBACK) due.add(k);
      }
    }
    return due;
  }

  // `key` and the other places in its repo (a commit there moves their ahead/behind).
  sameRepo(key, keys) {
    const repo = this.git[key]?.repo;
    return [key, ...(repo ? [...keys].filter((k) => this.git[k]?.repo === repo) : [])];
  }

  refreshMachines(cx) {
    cx.spawn(async cx => {
      try { const r = await hc(["machine", "ls", "--json"]); if (r.code === 0) this.machines = (JSON.parse(r.stdout).machines ?? []).filter((m) => !m.temporary); } catch {}
      cx.notify();
    });
  }

  rebuilt(machine) {
    return machine?.state === "unreachable" && /^a different core answers there \("[^"]+"\)$/.test(machine.why ?? "");
  }

  reconnect(machine, cx) {
    const name = machine.name;
    const current = scope(spaces());
    if (current.machine !== name || !current.unavailable || this.reconnecting[name]?.busy) return;
    const state = this.reconnecting[name] ??= { machine, removed: false };
    state.busy = true;
    state.error = null;
    localStorage.setItem("machines.reconnecting", JSON.stringify(this.reconnecting));
    cx.notify();
    cx.spawn(async cx => {
      try {
        const ask = async args => {
          const r = await hc([...args, "--json"]);
          if (r.code !== 0) {
            let error;
            try { error = JSON.parse(r.stdout || r.stderr).error?.message; } catch {}
            throw new Error(error || r.stderr || r.stdout || "Couldn't connect.");
          }
        };
        if (!state.removed) {
          await ask(["machine", "rm", name]);
          state.removed = true;
          localStorage.setItem("machines.reconnecting", JSON.stringify(this.reconnecting));
        }
        const args = ["machine", "add"];
        if (machine.via) args.push("--via", machine.target);
        else args.push(machine.target);
        args.push("--name", name);
        if (machine.session) args.push("--session", machine.session);
        if (machine.temporary) args.push("--temp");
        await ask(args);
        delete this.reconnecting[name];
      } catch (e) {
        state.error = String(e.message ?? e);
        state.busy = false;
        // Removal can take the active Space and its retry control with it.
        if (state.removed) notify({
          level: 'error', title: `Could not reconnect ${name}`,
          body: 'Add the machine again in Settings → Machines or with hc machine add.',
          action: {name: 'app.settings', args: {section: 'machines'}},
        });
      }
      localStorage.setItem("machines.reconnecting", JSON.stringify(this.reconnecting));
      this.refreshMachines(cx);
      cx.notify();
    });
  }

  // One look at a time, each place once however often it was asked for meanwhile.
  refreshGit(keys, cx) {
    for (const k of keys) this.pending.add(k);
    if (this.refreshing) return;
    this.refreshing = true;
    cx.spawn(async (cx) => {
      while (this.pending.size) {
        const keys = [...this.pending];
        this.pending.clear();
        let next = 0;
        await Promise.all(Array.from({ length: Math.min(AT_ONCE, keys.length) }, async () => {
          while (next < keys.length) await this.check(keys[next++], cx);
        }));
      }
      this.refreshing = false;
      cx.notify();
    });
  }

  // One place's git: branch, ahead/behind, its repo.
  async check(key, cx) {
    const [on, cwd] = JSON.parse(key);
    this.checked[key] = Date.now();
    this.unsure.delete(key);
    try {
      // Ref-only reads avoid scanning the worktree or waking its index watch.
      const common = await exec("git", ["rev-parse", "--path-format=absolute", "--git-common-dir"], { cwd, on });
      if (common.code !== 0) {
        // Only git's own "no" is remembered as no repo; anything else is asked again.
        if (!/not a git repository/i.test(common.stderr)) {
          this.unsure.add(key);
          this.git[key] ??= null;
        } else this.git[key] = null;
        return;
      }
      const repo = common.stdout.replace(/\n$/, "");
      const [branch, counts] = await both(
        exec("git", ["symbolic-ref", "-q", "HEAD"], { cwd, on }),
        exec("git", ["rev-list", "--left-right", "--count", "HEAD...@{upstream}"], { cwd, on }),
      );
      const name = repoName(repo);
      const [ahead, behind] = counts.code === 0 ? counts.stdout.trim().split(/\s+/).map(Number) : [0, 0];
      const info = { name, branch: branch.code === 0 ? branch.stdout.trim().replace(/^refs\/heads\//, "") : "(detached)", ahead, behind, repo: JSON.stringify([on, repo]) };
      this.git[key] = info;
      if (!on) this.watch(repo, cx);
    } catch {
      // Couldn't ask (the machine is away): keep what it showed, look again later.
      this.git[key] ??= null;
      this.unsure.add(key);
    }
  }

  watch(repo, cx) {
    if (this.watching.has(repo)) return;
    const pending = watchFolder(repo);
    this.watching.set(repo, pending);
    cx.spawn(async (cx) => {
      let current = pending;
      try {
        for (;;) {
          await current;
          if (this.watching.get(repo) !== current) return;
          const mine = JSON.stringify([null, repo]);
          const keys = Object.keys(this.git).filter((k) => this.git[k]?.repo === mine);
          if (!keys.length) break;
          this.refreshGit(keys, cx);
          current = watchFolder(repo);
          this.watching.set(repo, current);
        }
      } catch {}
      if (this.watching.get(repo) === current) this.watching.delete(repo);
    });
  }

  menu(w) {
    // A popup is as tall as its items; height is only the most.
    openOverlay({ mod: "menu", kind: "popup", width: 200, height: 260, props: { tab: "space", target: { id: w.id } } });
  }

  rows(sp, ps) {
    const ready = (w) => this.shown.has(w.id) || where(w, ps) in this.git || Date.now() - (this.born[w.id] ??= Date.now()) > 1500;
    for (const w of sp) if (!this.shown.has(w.id) && ready(w)) this.shown.add(w.id);
    const list = sp.map((w, i) => ({ w, i, g: this.git[where(w, ps)] ?? null }));
    return list.filter(r => this.shown.has(r.w.id));
  }

  guidance({machine: name, notice, unavailable}, pendingGit, collapsed, t) {
    const items = [];
    if (!notice && pendingGit) notice = 'Loading spaces…';
    const repair = name && Object.hasOwn(this.reconnecting, name) && this.reconnecting[name];
    const machine = name && (this.machines.find(k => k.name === name) ?? repair?.machine);
    const login = unavailable && machine?.state === 'needs_login' ? `hc machine login ${name}` : null;
    if (notice) items.push(div().id('scope-notice').px(8).text_size(12).text_color(t.dim)
      .accessibility_label(notice).tooltip(login ? `${notice}: ${login}` : notice)
      .when(collapsed && login, el => el.on_click(() => run('app.settings', {section:'machines'})))
      .child(collapsed ? '…' : notice));
    if (machine?.keeps_running_after_logout === false) items.push(div().id(`machine-logout-${name}`)
      .text_color(t.blocked).tooltip('Agents stop when you disconnect. Click for the fix.')
      .on_click(() => openOverlay({ mod: 'machine-add', kind: 'dialog', width: 560 })).child('⚠'));
    if (!collapsed && unavailable && (this.rebuilt(machine) || repair)) items.push(h_flex().gap(3).items_center()
      .child(div().max_w(140).truncate().child(repair?.error || 'rebuilt ·'))
      .child(div().id(`machine-connect-${name}`).text_color(repair?.error ? t.blocked : t.muted)
        .hover(s => s.text_color(t.foreground))
        .tooltip(repair?.error || 'This machine was rebuilt or replaced. Click to connect to the new one.')
        .on_click((_e, cx) => this.reconnect(machine, cx))
        .child(repair?.busy ? 'Connecting…' : 'Connect')));
    if (!collapsed && login) items.push(v_flex().px(8).pb(6).gap(3).flex_none()
      .child(div().text_size(11).text_color(t.blocked).child('needs a login: run'))
      .child(h_flex().gap(5).items_center()
        .child(div().flex_1().min_w(0).truncate().tooltip(login).text_size(11).text_color(t.muted).child(login))
        .child(div().id(`machine-login-copy-${name}`).flex_none().px(5).py(2).rounded(4)
          .text_size(11).text_color(t.foreground).bg(t.raised).cursor_pointer().hover(s => s.bg(t.hover))
          .on_click((_e, cx) => { cx.write_to_clipboard(login); this.copiedLogin = login; cx.notify(); })
          .child(this.copiedLogin === login ? 'Copied' : 'Copy'))));
    return items;
  }

  // Only what's unusual, after the name: "herdr \u00b7 spike \u21912 \u21931". The repo or
  // branch goes when the name already says it (a worktree is named after its branch),
  // and master/main go: nearly every space is on one. When the row is full, it
  // and the name both start from their text's width and give way in proportion.
  gitTail(g, name, t, counts) {
    const raw = g.branch ?? "detached";
    const fullName = name.toLowerCase();
    const emoji = EMOJI.exec(name)?.[0];
    const label = emoji ? name.slice(emoji.length).trim().toLowerCase() : fullName;
    const same = (a) => {
      const text = a.toLowerCase();
      return text === fullName || text === label;
    };
    const branch = same(raw) || raw === "master" || raw === "main" ? "" : raw;
    const repo = same(g.name) ? "" : g.name;
    const where = [repo, branch].filter(Boolean).join(" \u00b7 ");
    return h_flex()
      .flex_auto()
      .min_w(where && !counts ? SIDE_MIN : 0)
      .overflow_hidden()
      .gap(5)
      .justify_end()
      .items_center()
      .text_size(11.5)
      .text_color(t.dim)
      .when(Boolean(where), (el) => el.child(div().min_w(0).truncate().child(where)))
      .when(g.ahead > 0, (el) => el.child(div().flex_none().text_color(t.ansi2).child(`\u2191${g.ahead}`)))
      .when(g.behind > 0, (el) => el.child(div().flex_none().text_color(t.ansi1).child(`\u2193${g.behind}`)));
  }

  badges(counts, t) {
    if (!counts) return null;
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
        .bg(t.ansi2 + '26').text_color(t.foreground).tooltip(unseen).accessibility_label(unseen).child(`✓ ${counts.done}`)));
  }

  row({ w, i, g, counts }, t, width, fromIndex) {
    const wrap = wrapBadges(counts, width);
    const on = w.active;
    const colors = shared("space.colors") ?? {};
    const color = colors[w.id] ?? "ansi6";
    const fill = color.startsWith("#") ? color : (MARK[color] ?? t[color]);
    return v_flex()
      .relative()
      .id(`space-${w.id}`)
      .px(8)
      .when(!wrap, el => el.h(30))
      .when(wrap, el => el.py(4).gap(2))
      .flex_none()
      .justify_center()
      .rounded(8)
      .when(on, (el) => el.bg(t.selected))
      .when(!on, (el) => el.hover((s) => s.bg(t.hover)))
      .when(this.pressed === w.id && this.over !== w.id, (el) => el.opacity(0.5))
      .when(this.pressed !== null && this.over === w.id && this.pressed !== w.id, (el) => el.child(
        div().absolute().left(0).right(0).h(2).bg(t.accent)
          .when(fromIndex < i, line => line.bottom(0))
          .when(fromIndex > i, line => line.top(0)),
      ))
      .on_mouse_down("left", () => {
        this.pressed = w.id;
        this.over = w.id;
      })
      .on_mouse_move((_e, cx) => {
        const source = spaces().find(s => s.id === this.pressed);
        const over = source && (source.machine ?? null) === (w.machine ?? null) ? w.id : null;
        if (this.pressed !== null && this.over !== over) {
          this.over = over;
          cx.notify();
        }
      })
      .on_mouse_up("left", (_e, cx) => {
        const from = this.pressed;
        const over = this.over;
        this.pressed = null;
        this.over = null;
        const sp = spaces();
        const current = scope(sp);
        if (current.notice || current.machine !== machineOf(w)) return;
        if (from !== null && over === w.id && from !== w.id) {
          const index = sp.findIndex(s => s.id === w.id && machineOf(s) === current.machine);
          if (index !== -1 && sp.some(s => s.id === from && machineOf(s) === current.machine)) run("space.move", { id: from, index: index + 1 });
        } else if (from === w.id) run("space.select", { id: w.id });
        cx.notify();
      })
      .on_mouse_down("right", () => this.menu(w))
      .child(
        h_flex()
          .gap(counts ? 5 : 9)
          .items_center()
          .child(h_flex().size(18).flex_none().rounded(5).bg(fill).items_center().justify_center().text_size(10.5).font_bold().text_color("#ffffff").child(spaceAvatar(w.name)))
          .child(div().flex_initial().min_w(SIDE_MIN).truncate().text_color(t.foreground).child(w.name))
          .when(counts && !wrap, el => el.child(this.badges(counts, t)))
          .child(g ? this.gitTail(g, w.name, t, counts) : div().flex_1()),
      )
      .when(wrap, el => el.child(this.badges(counts, t).w_full().flex_wrap().gap(3)));
  }

  attentionRow({address, status, agent, terminal}, pane, t) {
    const blocked = status === 'blocked';
    const name = agent?.pane_name || pane?.name || terminal?.name || terminal?.template || agent?.program?.name || terminal?.program?.name || agent?.title;
    const label = `${address}${name ? ` · ${name}` : ''} · ${blocked ? 'Needs your decision' : 'Unseen result'}`;
    const id = pane?.pane ?? agent?.pane;
    return Button.new(`attention-${address}`).flex().h(24).flex_none().pl(28).pr(8).gap(6).items_center().justify_start().rounded(6)
      .text_size(11.5).cursor_pointer().hover(s => s.bg(t.hover)).focus(s => s.bg(t.selected))
      .tooltip(label).accessibility_label(label)
      .on_click(() => {
        if (id != null) run('pane.focus', {pane: id});
        else run(agent ? 'pane.focus' : 'terminal.peek', {terminal: address});
      })
      .child(div().flex_none().text_color(blocked ? t.blocked : t.ansi2).child(blocked ? '!' : '✓'))
      .child(div().flex_none().font_bold().text_color(t.accent).child(address))
      .when(name && name !== address, el => el.child(div().min_w(0).truncate().text_color(t.muted).child(name)));
  }

  compact({ w, i }, t) {
    return railCell(h_flex()
      .id(`space-${w.id}`)
      .relative()
      .w(RAIL_CELL)
      .h(26)
      .rounded(6)
      .justify_center()
      .items_center()
      .when(w.active, (el) => el.bg(t.selected))
      .when(!w.active, (el) => el.hover((s) => s.bg(t.hover)))
      .on_click(() => run("space.select", { id: w.id }))
      .child(div().text_color(w.active ? t.foreground : t.muted).child(String(i + 1)))
      .child(div().absolute().right(5).text_color(tone(t, w.status)).child(glyph(w.status))));
  }

  render() {
    const t = theme();
    const width = find(layout(), 'sidebar')?.size?.px ?? Infinity;
    const collapsed = width < 160;
    const palette = ["ansi6", "ansi3", "ansi4", "ansi5", "ansi2", "ansi1"];
    const sp = spaces();
    const ps = panes();
    const summaries = collapsed ? null : agentSummaries(agents(), terminals());
    const byTerminal = collapsed ? null : new Map(ps.map(p => [p.terminal, p]));
    const ids = new Set(sp.map(p => p.id));
    const kept = Object.fromEntries(Object.entries(shared("space.colors") ?? {}).filter(([id]) => ids.has(id)));
    let changed = Object.keys(kept).length !== Object.keys(shared("space.colors") ?? {}).length;
    for (const p of sp) {
      if (kept[p.id] || p.name === "~") continue;
      const uses = c => Object.values(kept).filter(v => v === c).length;
      kept[p.id] = palette.reduce((best, c) => uses(c) < uses(best) ? c : best);
      changed = true;
    }
    if (changed) setShared("space.colors", kept);
    const current = scope(sp);
    const {active: selected, machine, label, notice} = current;
    const active = selected?.id;
    const rows = this.rows(sp, ps).filter(r => !notice && machineOf(r.w) === machine);
    const fromIndex = rows.find(r => r.w.id === this.pressed)?.i;
    if (fromIndex === undefined) this.pressed = this.over = null;
    const list = this.guidance(current, !rows.length, collapsed, t);
    this.activeAt = -1;
    for (const row of rows) {
      if (row.w.active) this.activeAt = list.length;
      if (collapsed) {
        list.push(this.compact(row, t));
        continue;
      }
      const summary = summaries.get(row.w.id);
      list.push(this.row({...row, counts: summary?.counts}, t, width, fromIndex));
      if (!summary) continue;
      for (const status of ['blocked', 'done']) {
        for (const entry of summary.attention) {
          if (entry.status === status) list.push(this.attentionRow(entry, byTerminal.get(entry.address), t));
        }
      }
    }
    // Bring the active space into view when it, or its place in the list, changes.
    if (active !== this.revealed || this.activeAt !== this.revealedAt) {
      this.revealed = active;
      this.revealedAt = this.activeAt;
      if (this.activeAt >= 0) this.scroll.scroll_to_item(this.activeAt);
    }
    return v_flex().size_full().min_h(0).bg(t.chrome).text_size(13)
      .child(h_flex().h(31).pl(16).pr(10).items_center().justify_between().text_size(11.5).text_color(t.dim)
        .when(collapsed, el => el.pl(0).pr(0).justify_center())
        .when(!collapsed, el => el.child("Spaces"))
        .when(!notice, el => el.child(div().id("space-new").size(26).flex_none().flex().items_center().justify_center().rounded(6).hover(s => s.bg(t.hover).text_color(t.foreground))
          .accessibility_label(`New Space on ${label}`).tooltip(`New Space on ${label}`)
          .on_click(() => {
            const current = scope(spaces());
            if (!current.notice && current.machine === machine) run('space.new', {machine: machine ?? ''});
          }).child(svg("mods/workspace-chrome/plus.svg").size(14)))))
      .child(v_flex().flex_1().min_h(0).px(collapsed ? 0 : 8).pb(14).overflow_y_scrollbar().mode("always").track_scroll(this.scroll)
        // A block above (another mod's) growing, or the window resizing, shrinks this list and can push the active space out.
        .on_size_change((_size, cx) => { if (this.activeAt >= 0) { this.scroll.scroll_to_item(this.activeAt); cx.notify(); } })
        .on_mouse_up("left", (_e, cx) => { this.pressed = null; cx.notify(); })
        .children(list));
  }
}
