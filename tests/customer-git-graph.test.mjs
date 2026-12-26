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
for (const [ref, hash] of [['heads/main', tip], ['heads/topic', right], ['tags/v1', base], ['stash', commit('Not a branch')]]) {
  git('-C', repo, 'update-ref', 'refs/' + ref, hash);
}
writeFileSync(join(repo, 'untracked'), 'No working tree');
const space = { id: 's', active: true, machine: null, folder: repo };
let focus = { space: 's', terminal: 't1', cwd: repo }, checking = true, suspend;
const calls = [], tasks = [], closed = [], shared = {};
const host = {
  checking: () => checking, focused: () => focus, spaces: () => [space], theme: () => ({}),
  props: () => ({ overlay: 'graph' }), closeOverlay: id => closed.push(id), setShared: (k,v) => { shared[k] = v; },
  async exec(cmd, args, options) {
    calls.push({cmd, args, options});
    if (suspend) await suspend;
    const r = spawnSync(cmd, args, { cwd: options.cwd, encoding: 'utf8', env: { ...env, GIT_DIR: join(repo, '.git') } });
    return { stdout: r.stdout, stderr: r.stderr, code: r.status };
  },
};
function el() {
  return new Proxy({ items: [], down: null }, { get(node, key, self) {
    if (key in node) return node[key];
    return (...args) => {
      if (key === 'id') node.idValue = args[0];
      if (key === 'min_w') node.minimum = args[0];
      if (key === 'overflow_x_scrollbar') node.scrollX = true;
      if (key === 'child') node.items.push(args[0]);
      if (key === 'children') node.items.push(...args[0]);
      if (key === 'on_click') node.click = args[0];
      if (key === 'on_mouse_down') node.down = args[1];
      return self;
    };
  } });
}
let lines = 0;
globalThis.window = { paint_path() { lines++; return el(); } };
globalThis.fixture = { ...host, View: class {}, div: el, svg: el, h_flex: el, v_flex: el, PathBuilder: { stroke: el },
  v_virtual_list: (_, n, h, key, rows) => el().children(rows({start: 0, end: n})) };
const exportsFor = { herdr: Object.keys(host), 'gpui-kit': ['View','div','svg','PathBuilder'], 'gpui-base': ['h_flex','v_flex','v_virtual_list'] };
registerHooks({ resolve(name, context, next) {
  if (!(name in exportsFor)) return next(name, context);
  return { shortCircuit: true, url: 'data:text/javascript,' + encodeURIComponent(`export const {${exportsFor[name]}} = globalThis.fixture;`) };
} });
const { default: Graph } = await import('../mods/customer-git-graph/main.js');
const cx = { spawn(fn) { tasks.push(fn(cx)); }, notify() {} };
const view = new Graph();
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
// An octopus merge can fill the entire window with lanes alone.
const { layoutLanes } = await import('../mods/customer-git-graph/lanes.js');
const commits = [{ hash: 'tip', parents: Array.from({length: 42}, (_, i) => String(i)), labels: [], subject: 'Wide merge' }];
view.read.graph = { commits, ...layoutLanes(commits) };
const scroller = render().find(n => n.scrollX === true);
assert(scroller && scroller.items[0].minimum >= 42 * 16 + 180, 'wide lanes must leave scrollable room for the subject');
space.machine = 'remote';
assert(!text().includes('Wide merge'), 'clear graph on remote focus');
const find = id => render().find(n => n.idValue === id);
assert.equal(find('graph-title').down, null);
const close = find('graph-close');
let stopped = false;
close.down(null, { stop_propagation() { stopped = true; } });
assert(stopped);
close.click();
assert.deepEqual(closed, ['graph']);
assert.equal(shared['customer-graph-open'], false);
console.log('PASS: local committed merge graph, no fallback, stale reads, drag and close');
