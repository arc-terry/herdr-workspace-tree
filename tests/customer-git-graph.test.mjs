import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const root = mkdtempSync(join(tmpdir(), 'graph '));
process.on('exit', () => rmSync(root, { recursive: true, force: true }));
const repo = join(root, 'repo'), empty = join(root, 'empty');
const env = { PATH: process.env.PATH, HOME: root, GIT_CONFIG_NOSYSTEM: '1', GIT_ALLOW_PROTOCOL: '' };
function git(...args) {
  const r = spawnSync('git', ['-c', 'user.name=Test', '-c', 'user.email=test@example.invalid', ...args], { env, cwd: root, encoding: 'utf8' });
  assert.equal(r.status, 0, r.stderr);
  return r.stdout.trim();
}
for (const dir of [repo, empty]) git('init', '-q', '-b', 'main', dir);
const commit = (subject, ...parents) => git('-C', repo, 'commit-tree', git('-C', repo, 'mktree'), '-m', subject, ...parents.flatMap(p => ['-p', p]));
const base = commit('Root'), left = commit('Left', base), right = commit('Right', base);
const tip = commit('Merge • café | 42', left, right);
for (const [ref, hash] of [['heads/main', tip], ['heads/topic', right], ['remotes/origin/main', tip], ['tags/v1', base], ['heads/v1', right], ['stash', commit('Not a branch')]]) {
  git('-C', repo, 'update-ref', 'refs/' + ref, hash);
}
writeFileSync(join(repo, 'untracked'), 'No working tree');
const space = { id: 's', active: true, machine: null, folder: repo };
let focus = { space: 's', terminal: 't1', cwd: repo }, checking = true, suspend, wsl;
const calls = [], tasks = [], closed = [], shared = {};
let palette = { accent: 'branch', ansi5: 'tag', ansi6: 'remote', selected: 'selected' };
const host = {
  checking: () => checking, focused: () => focus, spaces: () => [space], theme: () => palette,
  settings: () => ({ wsl }),
  props: () => ({ overlay: 'graph' }), closeOverlay: id => closed.push(id), setShared: (k,v) => { shared[k] = v; },
  async exec(cmd, args, options) {
    calls.push({cmd, args, options});
    if (suspend) await suspend;
    const r = spawnSync(cmd, args, { cwd: options.cwd, encoding: 'utf8', env: { ...env, GIT_DIR: join(repo, '.git') } });
    return { stdout: r.stdout, stderr: r.stderr, code: r.status };
  },
};
function el() {
  return new Proxy({ items: [], down: null, disabledValue: undefined, pressedValue: undefined, tabStop: undefined,
    tooltipValue: undefined, accessibilityLabel: undefined, hoverStyle: undefined, activeStyle: undefined, focusStyle: undefined }, { get(node, key, self) {
    if (key in node) return node[key];
    return (...args) => {
      if (key === 'id') node.idValue = args[0];
      if (key === 'min_w') node.minimum = args[0];
      if (key === 'overflow_x_scrollbar') node.scrollX = true;
      if (key === 'child') node.items.push(args[0]);
      if (key === 'children') node.items.push(...args[0]);
      if (key === 'bg') node.background = args[0];
      if (key === 'text_color') node.ink = args[0];
      if (key === 'on_key_down') node.keydown = args[0];
      if (key === 'on_click') node.click = args[0];
      if (key === 'on_item_click') node.itemClick = args[0];
      if (key === 'on_mouse_down') node.down = args[1];
      if (key === 'disabled') node.disabledValue = args[0];
      if (key === 'pressed') node.pressedValue = args[0];
      if (key === 'tab_stop') node.tabStop = args[0];
      if (key === 'tooltip') node.tooltipValue = args[0];
      if (key === 'accessibility_label') node.accessibilityLabel = args[0];
      if (key === 'hover') node.hoverStyle = args[0];
      if (key === 'active') node.activeStyle = args[0];
      if (key === 'focus') node.focusStyle = args[0];
      if (key === 'track_focus') node.focusHandle = args[0];
      return self;
    };
  } });
}
let lines = 0;
globalThis.window = { paint_path() { lines++; return el(); } };
const input = { q: '', handlers: {}, set_value(q) { this.q = q; }, value() { return this.q; }, on(k, f) { this.handlers[k] = f; }, focus() {}, blur() {} };
const scrolls = [];
globalThis.fixture = { ...host, View: class {}, div: el, svg: el, h_flex: el, v_flex: el, PathBuilder: { stroke: el },
  InputState: { new: () => input }, Input: { new: el }, VirtualListScrollHandle: { new: () => ({ scroll_to_item(...args) { scrolls.push(args); } }) },
  v_virtual_list: (id, n, h, key, rows) => el().id(id).children(rows({start: 0, end: n})) };
const exportsFor = { herdr: Object.keys(host), 'gpui-kit': ['View','div','svg','PathBuilder'], 'gpui-base': ['h_flex','v_flex','v_virtual_list','Input','InputState','VirtualListScrollHandle'] };
registerHooks({ resolve(name, context, next) {
  if (!(name in exportsFor)) return next(name, context);
  return { shortCircuit: true, url: 'data:text/javascript,' + encodeURIComponent(`export const {${exportsFor[name]}} = globalThis.fixture;`) };
} });
const { default: Graph } = await import('../mods/customer-git-graph/main.js');
const cx = { spawn(fn) { tasks.push(fn(cx)); }, notify() {} };
const view = new Graph();
cx.focus_handle = () => ({ focus() {} });
cx.stop_propagation = () => {};
view.init(null,cx);
const nodes = n => typeof n === 'string' ? [n] : [n, ...n.items.flatMap(nodes)];
const render = () => nodes(view.render(cx));
const text = () => render().filter(n => typeof n === 'string').join(' ');
render();
checking = false;
const local = focus;
for (focus of [null, {...local, cwd: null}, {...local, cwd: 'relative'}, {...local, space: 'other'}, {...local, terminal: 'remote/t1'}, {...local, shown: 'remote/t2'}, {...local, terminal: null}]) render();
focus = local;
space.machine = 'remote';
render();
assert.equal(calls.length, 0, 'no checks, remote or missing focus may spawn a process');
space.machine = null;
let resume;
suspend = new Promise(resolve => { resume = resolve; });
render();
suspend = null;
focus = { ...local, cwd: empty };
render();
await tasks[1];
resume();
await tasks[0];
assert.match(text(), /No commits/i, 'stale results and inherited GIT_DIR must not replace empty history');
assert(render().some(n => n.idValue === 'graph-refresh'), 'empty repositories can be refreshed after their first commit');
focus = local;
render();
await tasks.at(-1);
assert.match(text(), /Merge • café \| 42/);
for (const label of ['main','topic','v1','Root','Left','Right']) assert(text().includes(label), label);
assert(!/Not a branch|untracked/.test(text()));
assert(lines > 0, 'paint ancestry');
assert.equal(calls.length, 3, 'one read per focused cwd');
for (const {args, options} of calls) {
  assert.equal(options.on, undefined);
  assert(args.includes('--no-lazy-fetch') && args.includes('GIT_ALLOW_PROTOCOL=') && args.includes('log'));
}
const find = id => render().find(n => n.idValue === id);
const openPicker = () => find('find-ref').click(null, cx);
const query = q => { input.set_value(q); input.handlers.change(null, cx); };
assert(render().some(n => n.items?.includes('tag: v1') && n.ink === 'tag'), 'tag has its own themed badge');
assert(render().some(n => n.items?.includes('v1') && n.ink === 'branch'), 'same-named branch has a different badge');
assert(render().some(n => n.items?.includes('origin/main') && n.ink === 'remote'), 'remote-tracking branch has its own themed badge');
assert(render().some(n => n.items?.includes('HEAD → main')), 'current branch stays marked');
palette = { accent: 'dark-branch', ansi5: 'dark-tag', ansi6: 'dark-remote', selected: 'dark-selected' };
assert(render().some(n => n.items?.includes('HEAD → main') && n.ink === 'dark-branch'), 'local branches follow the active dark theme');
assert(render().some(n => n.items?.includes('origin/main') && n.ink === 'dark-remote'), 'remote branches follow the active dark theme');
assert(render().some(n => n.items?.includes('tag: v1') && n.ink === 'dark-tag'), 'tags follow the active dark theme');
palette = { accent: 'branch', ansi5: 'tag', ansi6: 'remote', selected: 'selected' };
openPicker(); query('['); assert.match(text(), /Invalid regular expression/);
query('^Root$'); assert.match(text(), /No matching refs/);
query('^v1$'); assert.match(text(), /2 matching refs/);
query('^origin\\/main$');
assert(nodes(find('ref-result-0')).some(n => n.items?.includes('origin/main') && n.ink === 'remote'), 'picker keeps the remote-tracking branch color');
query('^v1$');
find('ref-picker').keydown({key:'down'},cx); input.handlers.submit(null,cx);
const indexOf = hash => view.read.graph.commits.findIndex(c => c.hash === hash);
assert.deepEqual(scrolls.at(-1), [indexOf(base),'center']);
assert.equal(find('commit-' + base).background, 'selected');
assert(text().includes('Left'), 'surrounding commits stay visible');
openPicker(); query('^v1$'); find('ref-matches').itemClick('0',cx);
assert.deepEqual(scrolls.at(-1), [indexOf(right),'center']);
openPicker(); query('main'); find('ref-picker').keydown({key:'escape'},cx);
assert(!find('ref-picker')); assert.equal(find('commit-' + right).background,'selected');
assert.equal(calls.length,3); assert.equal(git('-C',repo,'rev-parse','HEAD'),tip);
// Freeze pins the displayed local repository across an invalid focus, then Unfreeze follows that focus.
const freeze = find('graph-freeze');
assert(freeze, 'local graph offers Freeze');
for (const [control, label, hint] of [[find('graph-refresh'), 'Refresh Git history', 'Reread local history without fetching'], [freeze, 'Freeze Git history', 'Keep showing this local repository'], [find('graph-close'), 'Close Git Graph', 'Close Git Graph']]) {
  assert.equal(control.disabledValue, false, `${label} is enabled for a ready local graph`);
  assert.equal(control.pressedValue, false, `${label} starts unpressed`);
  assert.equal(control.tabStop, true, `${label} accepts keyboard focus`);
  assert.equal(control.accessibilityLabel, label);
  assert.equal(control.tooltipValue, hint);
  assert(control.hoverStyle && control.activeStyle && control.focusStyle, `${label} has hover, pressed, and focus styling`);
}
assert.notEqual(find('graph-close').focusHandle, find('find-ref').focusHandle, 'Close has its own keyboard focus state');
let preventedFreezeDrag = false;
freeze.down(null, { stop_propagation() { preventedFreezeDrag = true; } });
assert(preventedFreezeDrag);
freeze.click(null, cx);
assert.match(text(), /Unfreeze/);
focus = { ...local, cwd: empty };
render();
assert.match(text(), /Merge • café \| 42/, 'frozen graph survives a different local repository focus');
git('-C', repo, 'tag', 'frozen-refresh', tip);
find('graph-refresh').click(null, cx);
render();
await tasks.at(-1);
assert.match(text(), /tag: frozen-refresh/, 'Refresh rereads the frozen repository');
assert.equal(calls.at(-1).options.cwd, repo, 'frozen refresh never follows the newly focused repository');
space.machine = 'remote';
render();
assert.match(text(), /Merge • café \| 42/, 'frozen graph survives invalid focus');
find('graph-freeze').keydown({ key: 'space' }, cx);
assert.match(text(), /Focus a local terminal/i, 'keyboard unfreeze follows invalid focus');
assert.equal(find('graph-refresh').disabledValue, true, 'Refresh disables without a local repository');
assert.equal(find('graph-freeze').disabledValue, true, 'Freeze disables without a local repository');
space.machine = null;
focus = local;
render();
await tasks.at(-1);
// A new ref created outside the mod becomes visible without reopening the overlay.
git('-C', repo, 'tag', 'after-open', tip);
assert(!text().includes('after-open'));
openPicker();
const refresh = find('graph-refresh');
assert(refresh, 'local graph offers Refresh');
let preventedDrag = false;
refresh.down(null, { stop_propagation() { preventedDrag = true; } });
assert(preventedDrag);
suspend = new Promise(resolve => { resume = resolve; });
refresh.click(null, cx);
render();
assert(!find('ref-picker') && find('graph-refresh').disabledValue, 'no stale picker or duplicate request during reload');
refresh.click(null, cx); render();
assert.equal(calls.length, 6);
suspend = null; resume(); await tasks.at(-1);
assert.match(text(), /tag: after-open/);
assert.equal(calls.at(-1).options.cwd, repo);
assert.deepEqual(calls.at(-1).args, calls[0].args, 'refresh uses the same read-only Git command');
assert.deepEqual(closed, []);
find('graph-refresh').keydown({ key: 'enter' }, cx);
render(); await tasks.at(-1);
assert.equal(calls.length, 7, 'keyboard refresh issues one read');
const frozenForClose = find('graph-freeze');
frozenForClose.click(null, cx);
assert.deepEqual(view.frozen, { cwd: repo, on: undefined }, 'Freeze stores the displayed repository and its machine route');
const close = find('graph-close');
let stopped = false;
close.down(null, { stop_propagation() { stopped = true; } });
assert(stopped);
close.keydown({ key: 'enter' }, cx);
assert.equal(view.frozen, null, 'closing clears session-only frozen state');
assert.deepEqual(closed, ['graph']);
assert.equal(shared['customer-graph-open'], false);
// An octopus merge can fill the entire window with lanes alone.
const { layoutLanes } = await import('../mods/customer-git-graph/lanes.js');
const commits = [{ hash: 'tip', parents: Array.from({length: 42}, (_, i) => String(i)), labels: [], subject: 'Wide merge' }];
view.read.graph = { commits, ...layoutLanes(commits) };
const scroller = render().find(n => n.scrollX === true);
assert(scroller && scroller.items[0].minimum >= 42 * 16 + 180, 'wide lanes must leave scrollable room for the subject');
space.machine = 'remote';
assert(!text().includes('Wide merge'), 'clear graph on remote focus');
assert(find('graph-refresh').disabledValue, 'Refresh is disabled on remote focus');
assert.equal(find('graph-title').down, null);
// A qualified WSL terminal is local only when Herdr has WSL enabled.
space.id = 'wsl/s';
space.machine = 'wsl';
focus = { ...local, space: space.id, terminal: 'wsl/t1' };
const wslFocus = focus;
const beforeWsl = calls.length;
assert.match(text(), /Focus a local terminal/);
assert.equal(calls.length, beforeWsl);
wsl = 'Ubuntu';
assert.match(text(), /Loading history/);
await tasks.at(-1);
assert.match(text(), /Merge • café/);
assert.equal(calls.at(-1).options.on, 'wsl');

find('graph-freeze').click(null, cx);
space.id = local.space;
space.machine = null;
focus = local;
find('graph-refresh').click(null, cx);
assert.match(text(), /Loading history/);
await tasks.at(-1);
assert.equal(calls.at(-1).options.on, 'wsl', 'frozen refresh stays in WSL');
find('graph-freeze').click(null, cx);
assert.match(text(), /Loading history/, 'same cwd on another machine is a new read');
await tasks.at(-1);
assert.equal(calls.at(-1).options.on, undefined);

space.id = wslFocus.space;
space.machine = 'wsl';
focus = { ...wslFocus, shown: 'remote/t2' };
const beforeRemote = calls.length;
assert.match(text(), /Focus a local terminal/);
assert.equal(calls.length, beforeRemote, 'an active WSL space cannot make a remote replacement local');
focus = wslFocus;
space.machine = 'remote';
assert.match(text(), /Focus a local terminal/);
assert.equal(calls.length, beforeRemote, 'WSL addresses do not allow a remote space');
console.log('PASS: local and WSL Git Graph, remote exclusion, stale reads, freeze, drag and close');
