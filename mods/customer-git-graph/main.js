// Lane drawing adapted from rabeeh-ta/herdr-git-graph (see LICENSE).
import { View, div, PathBuilder } from "gpui-kit";
import { h_flex, v_flex, v_virtual_list } from "gpui-base";
import { checking, closeOverlay, exec, focused, props, setShared, spaces, theme } from "herdr";
import { layoutLanes } from "./lanes.js";

function localFolder() {
  const f = focused();
  if (!f?.terminal || f.terminal.includes("/") || f.shown?.includes("/") || !f.cwd?.startsWith("/")) return null;
  return spaces().some(s => s.active && s.id === f.space && s.machine === null) ? f.cwd : null;
}

async function history(cwd) {
  // Don't inherit a different GIT_DIR, transport helpers or a caller's Git configuration.
  const result = await exec("/usr/bin/env", ["-i", "GIT_ALLOW_PROTOCOL=", "GIT_CONFIG_NOSYSTEM=1",
    "git", "--no-lazy-fetch", "--no-optional-locks", "log", "--no-show-signature", "--no-notes", "--no-patch",
    "--date-order", "-n300", "--decorate=full", "-z", "--format=%H%x00%P%x00%D%x00%s",
    "--branches", "--tags", "--remotes", "--ignore-missing", "HEAD", "--"], { cwd, timeout: 5000 });
  if (result.code !== 0) throw new Error("Git log unavailable");
  const fields = result.stdout.split("\0"), commits = [];
  const oid = /^(?:[0-9a-f]{40}|[0-9a-f]{64})$/;
  for (let i = 0; i < fields.length - 1; i += 4) {
    const [hash, ancestry, refs, subject] = fields.slice(i, i + 4);
    const parents = ancestry ? ancestry.split(" ") : [];
    if (!oid.test(hash) || !parents.every(p => oid.test(p)) || subject === undefined) throw new Error("Invalid history");
    const labels = refs.split(", ").filter(r => /^(HEAD$|(?:HEAD -> )?refs\/(heads|remotes)\/|tag: refs\/tags\/)/.test(r))
      .map(r => r.replace(/refs\/(heads|remotes|tags)\//, ""));
    commits.push({ hash, parents, labels, subject });
  }
  return { commits, ...layoutLanes(commits) };
}

const HEIGHT = 26, LANE = 16;
function graphRow(graph, i, t) {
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
  return h_flex().h(HEIGHT).px(8).gap(6).items_center().text_size(12).overflow_hidden()
    .child(div().relative().flex_none().w(x(graph.width)).h(HEIGHT).children(paths)
      .child(div().absolute().left(x(lane) - 4).top(HEIGHT / 2 - 4).size(8).rounded(4).bg(color(lane))))
    .children(labels.length ? [div().flex_none().max_w(230).truncate().rounded(4).px(5).bg(t.selected).text_color(t.foreground).child(labels.join(", "))] : [])
    .child(div().flex_1().min_w(0).truncate().text_color(t.foreground).child(subject));
}

export default class GitGraph extends View {
  render(cx) {
    const t = theme(), overlay = props()?.overlay, cwd = checking() ? null : localFolder();
    if (this.read?.cwd !== cwd) {
      const read = this.read = { cwd, message: cwd ? "Loading history…" : "Focus a local terminal to view its history." };
      if (cwd) cx.spawn(async cx => {
        try {
          read.graph = await history(cwd);
          read.message = "No commits yet.";
        } catch {
          read.message = "Cannot read history. Check the focused Git repository and Git installation.";
        }
        if (this.read === read) cx.notify();
      });
    }
    const { graph, message } = this.read;
    return v_flex().size_full().bg(t.surface)
      .child(h_flex().id("graph-title").h(36).flex_none().px(12).items_center().border_b(1).border_color(t.border)
        .child(div().flex_1().font_semibold().text_color(t.foreground).child("Git Graph"))
        .child(div().id("graph-close").p(4).rounded(5).text_color(t.muted).cursor_pointer().hover(el => el.bg(t.hover).text_color(t.foreground))
          .on_mouse_down("left", (_e, cx) => cx.stop_propagation())
          .on_click(() => { setShared("customer-graph-open", false); closeOverlay(overlay); }).child("×")))
      .child(graph?.commits.length ? div().id("graph-scroll").flex_1().min_h(0).overflow_x_scrollbar()
        .child(div().w_full().min_w(graph.width * LANE + 460).h_full().child(
          v_virtual_list("commit-history", graph.commits.length, HEIGHT, i => graph.commits[i].hash,
            range => graph.rows.slice(range.start, range.end).map((_, j) => graphRow(graph, range.start + j, t))).size_full()))
        : div().p(12).text_color(t.muted).child(message));
  }
}
