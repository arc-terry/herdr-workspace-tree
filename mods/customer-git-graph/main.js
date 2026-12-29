// Lane drawing adapted from rabeeh-ta/herdr-git-graph (see LICENSE).
import { View, div, PathBuilder } from "gpui-kit";
import { h_flex, v_flex, v_virtual_list, Input, InputState, VirtualListScrollHandle } from "gpui-base";
import { checking, closeOverlay, exec, focused, props, settings, setShared, spaces, theme } from "herdr";
import { layoutLanes } from "./lanes.js";

function localRepo() {
  const f = focused();
  if (!f?.terminal || !f.cwd?.startsWith("/")) return null;
  const space = spaces().find(s => s.active && s.id === f.space);
  if (!space) return null;
  const qualified = [f.terminal, f.shown].filter(id => id?.includes("/"));
  // Herdr qualifies its local Linux guest as wsl when a distro is configured.
  const on = (space.machine === "wsl" || qualified.length) && settings()?.wsl ? "wsl" : undefined;
  if (space.machine !== null && space.machine !== on) return null;
  if (qualified.some(id => !on || !id.startsWith("wsl/"))) return null;
  return { cwd: f.cwd, on };
}

async function history(cwd, on) {
  // Don't inherit a different GIT_DIR, transport helpers or a caller's Git configuration.
  const result = await exec("/usr/bin/env", ["-i", "GIT_ALLOW_PROTOCOL=", "GIT_CONFIG_NOSYSTEM=1",
    "git", "--no-lazy-fetch", "--no-optional-locks", "log", "--no-show-signature", "--no-notes", "--no-patch",
    "--date-order", "-n300", "--decorate=full", "-z", "--format=%H%x00%P%x00%D%x00%s",
    "--branches", "--tags", "--remotes", "--ignore-missing", "HEAD", "--"], { cwd, on, timeout: 5000 });
  if (result.code !== 0) throw new Error("Git log unavailable");
  const fields = result.stdout.split("\0"), commits = [];
  const oid = /^(?:[0-9a-f]{40}|[0-9a-f]{64})$/;
  for (let i = 0; i < fields.length - 1; i += 4) {
    const [hash, ancestry, refs, subject] = fields.slice(i, i + 4);
    const parents = ancestry ? ancestry.split(" ") : [];
    if (!oid.test(hash) || !parents.every(p => oid.test(p)) || subject === undefined) throw new Error("Invalid history");
    const labels = [];
    for (const ref of refs.split(", ")) {
      if (ref === "HEAD") { labels.push({ title: "HEAD" }); continue; }
      const match = /^(HEAD -> )?(?:tag: )?refs\/(heads|remotes|tags)\/(.+)$/.exec(ref);
      if (!match) continue;
      const [, head, kind, name] = match, tag = kind === "tags", remote = kind === "remotes";
      labels.push({ name, tag, remote, title: (head ? "HEAD → " : tag ? "tag: " : "") + name });
    }
    commits.push({ hash, parents, labels, subject });
  }
  return { commits, ...layoutLanes(commits) };
}

const HEIGHT = 26, LANE = 16;
function badge(ref, t) {
  return div().flex_none().max_w(230).truncate().rounded(4).px(5).bg(t.raised)
    .text_color(ref.tag ? t.ansi5 : ref.remote ? t.ansi6 : t.accent).tooltip(ref.title).child(ref.title);
}

function graphRow(graph, i, t, selected) {
  const { lane, segments } = graph.rows[i], { labels, subject } = graph.commits[i];
  const colors = [t.ansi4, t.ansi2, t.ansi5, t.ansi3, t.ansi6, t.ansi1];
  const color = j => colors[j % colors.length] ?? t.accent;
  const x = j => 9 + j * LANE;
  const paths = segments.map(([a, start, b, end, c]) => {
    const y = start * HEIGHT, bottom = end * HEIGHT, mid = (y + bottom) / 2;
    const p = PathBuilder.stroke(1.5).move_to(x(a), y);
    const line = a === b ? p.line_to(x(b), bottom) : p.cubic_bezier_to(x(b), bottom, x(a), mid, x(b), mid);
    return window.paint_path(line.build(), color(c)).absolute().top(0).left(0).size_full();
  });
  const row = h_flex().id(`commit-${graph.commits[i].hash}`).w_full().h(HEIGHT).px(8).gap(6).items_center().text_size(12).overflow_hidden();
  if (i === selected) row.bg(t.selected);
  return row
    .child(div().relative().flex_none().w(x(graph.width)).h(HEIGHT).children(paths)
      .child(div().absolute().left(x(lane) - 4).top(HEIGHT / 2 - 4).size(8).rounded(4).bg(color(lane))))
    .children(labels.map(ref => badge(ref, t)))
    .child(div().flex_1().min_w(0).truncate().text_color(t.foreground).child(subject));
}

export default class GitGraph extends View {
  init(_props, cx) {
    this.historyScroll = VirtualListScrollHandle.new();
    this.resultScroll = VirtualListScrollHandle.new();
    this.handle = cx.focus_handle();
    this.refreshFocus = cx.focus_handle();
    this.freezeFocus = cx.focus_handle();
    this.closeFocus = cx.focus_handle();
    this.input = InputState.new({ placeholder: "Regex on branch or tag name" });
    this.input.on("change", (_e, cx) => { if (this.picker) this.filter(cx); });
    this.input.on("submit", (_e, cx) => this.jump(this.picker?.matches[this.at], cx));
  }

  filter(cx) {
    const matches = [], query = this.input.value();
    let error;
    try {
      const re = new RegExp(query);
      this.read.graph.commits.forEach(({ labels }, index) => {
        for (const ref of labels) if (ref.name && re.test(ref.name)) matches.push({ ref, index });
      });
    } catch { error = "Invalid regular expression"; }
    this.picker = { matches, error };
    this.at = 0;
    if (matches.length) this.resultScroll.scroll_to_item(0, "top");
    cx.notify();
  }

  dismiss(cx) {
    this.picker = null;
    this.input.blur();
    this.handle.focus();
    cx.notify();
  }

  jump(match, cx) {
    if (!match) return;
    this.selected = match.index;
    this.dismiss(cx);
    this.historyScroll.scroll_to_item(match.index, "center");
  }

  refPicker(graph, t) {
    const { matches, error } = this.picker;
    const panel = v_flex().id("ref-picker").flex_none().px(10).py(4).gap(3).bg(t.popover)
      .on_key_down((e, cx) => {
        if (e.key === "escape") this.dismiss(cx);
        else if (matches.length && (e.key === "up" || e.key === "down")) {
          this.at = (this.at + (e.key === "up" ? -1 : 1) + matches.length) % matches.length;
          this.resultScroll.scroll_to_item(this.at, "center");
          cx.notify();
        } else return;
        cx.stop_propagation();
      })
      .child(Input.new(this.input).h(30).text_color(t.foreground))
      .child(div().text_size(11).text_color(t.muted).child(error ?? (matches.length ? `${matches.length} matching refs · ↑↓ choose · Enter to jump · Esc to cancel` : "No matching refs")));
    if (!matches.length) return panel;
    return panel.child(v_virtual_list("ref-matches", matches.length, HEIGHT, i => String(i), range =>
      matches.slice(range.start, range.end).map((match, j) => {
        const i = range.start + j, { hash, subject } = graph.commits[match.index];
        const row = h_flex().id(`ref-result-${i}`).h(HEIGHT).items_center().gap(6).px(6).cursor_pointer()
          .hover(el => el.bg(t.hover));
        if (i === this.at) row.bg(t.selected);
        return row.child(badge(match.ref,t)).child(div().text_color(t.dim).child(hash.slice(0,7)))
          .child(div().flex_1().min_w(0).truncate().text_color(t.foreground).child(subject));
      })).on_item_click((key, cx) => this.jump(matches[Number(key)], cx))
      .track_scroll(this.resultScroll).h(Math.min(matches.length, 5) * HEIGHT));
  }

  render(cx) {
    const t = theme(), overlay = props()?.overlay, repo = this.frozen ?? (checking() ? null : localRepo());
    const cwd = repo?.cwd ?? null, on = repo?.on;
    if (this.read?.cwd !== cwd || this.read?.on !== on) {
      this.picker = null;
      this.selected = -1;
      const read = this.read = { cwd, on, message: cwd ? "Loading history…" : "Focus a local terminal to view its history." };
      if (cwd) cx.spawn(async cx => {
        try {
          read.graph = await history(cwd, on);
          read.message = "No commits yet.";
        } catch {
          read.message = "Cannot read history. Check the focused Git repository and Git installation.";
        }
        read.ready = true;
        if (this.read === read) cx.notify();
      });
    }
    const read = this.read, { graph, message } = read;
    const refresh = (_e, cx) => {
      if (this.read !== read || !read.ready) return;
      if (this.picker) { this.picker = null; this.input.blur(); }
      this.read = null;
      cx.notify();
    };
    const freeze = (_e, cx) => {
      this.frozen = this.frozen ? null : repo;
      cx.notify();
    };
    const control = (id, title, hint, handle, action, disabled = false, pressed = false, color = t.accent) =>
      div().id(id).track_focus(handle).tab_stop(!disabled).px(8).py(4).rounded(5).cursor_pointer()
        .text_color(disabled ? t.muted : color).disabled(disabled).pressed(pressed)
        .hover(el => disabled ? el : el.bg(t.hover))
        .active(el => disabled ? el : el.bg(t.selected))
        .focus(el => disabled ? el : el.bg(t.selected).border(1).border_color(t.accent))
        .accessibility_label(title).tooltip(hint)
        .on_mouse_down("left", (_e, cx) => cx.stop_propagation())
        .on_click((e, cx) => { if (!disabled) action(e, cx); })
        .on_key_down((e, cx) => {
          if (e.key !== "enter" && e.key !== "space") return;
          cx.stop_propagation();
          if (!disabled) action(e, cx);
        }).child(id === "graph-close" ? "×" : title === "Refresh Git history" ? "Refresh" : this.frozen ? "Unfreeze" : "Freeze");
    const available = Boolean(read.ready && read.cwd);
    const root = v_flex().size_full().bg(t.surface)
      .child(h_flex().id("graph-title").h(36).flex_none().px(12).items_center().border_b(1).border_color(t.border)
        .child(div().flex_1().font_semibold().text_color(t.foreground).child("Git Graph"))
        .child(control("graph-refresh", "Refresh Git history", "Reread local history without fetching", this.refreshFocus, refresh, !available))
        .child(control("graph-freeze", this.frozen ? "Unfreeze Git history" : "Freeze Git history", this.frozen ? "Follow the focused local repository" : "Keep showing this local repository", this.freezeFocus, freeze, !available, Boolean(this.frozen)))
        .child(control("graph-close", "Close Git Graph", "Close Git Graph", this.closeFocus, () => { this.frozen = null; setShared("customer-graph-open", false); closeOverlay(overlay); }, false, false, t.muted)));
    if (graph?.commits.length) {
      const toggle = (_e, cx) => {
        if (this.picker) return this.dismiss(cx);
        this.input.set_value("");
        this.filter(cx);
        this.input.focus();
      };
      root.child(div().id("find-ref").track_focus(this.handle).tab_stop(true).flex_none().px(12).py(4)
        .text_color(t.accent).cursor_pointer().hover(el => el.bg(t.hover)).on_click(toggle)
        .on_key_down((e, cx) => { if (e.key === "enter" || e.key === "space") { cx.stop_propagation(); toggle(e, cx); } })
        .accessibility_label("Find branch or tag").child("Find branch or tag…"));
    }
    if (this.picker) root.child(this.refPicker(graph, t));
    return root.child(graph?.commits.length ? div().id("graph-scroll").flex_1().min_h(0).overflow_x_scrollbar()
        .child(div().w_full().min_w(graph.width * LANE + 460).h_full().child(
          v_virtual_list("commit-history", graph.commits.length, HEIGHT, i => graph.commits[i].hash,
            range => graph.rows.slice(range.start, range.end).map((_, j) => graphRow(graph, range.start + j, t, this.selected))).track_scroll(this.historyScroll).size_full()))
        : div().p(12).text_color(t.muted).child(message));
  }
}
