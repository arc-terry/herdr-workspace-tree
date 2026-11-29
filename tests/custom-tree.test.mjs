// Exercise the real render() with a small Herdr snapshot, without changing live sessions.
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';

const state = {
  spaces: [
    { id: 's', name: 'project', active: true, tabs: [{ id: 'a', name: 'Build', active: true }, { id: 'b', name: 'Empty tab' }] },
    { id: 'other', name: 'other project', tabs: [{ id: 'other-tab', name: 'Build', active: true }] },
    { id: 'empty', name: 'Empty space', tabs: [] },
  ],
  shellCwd: '/work/scripts',
  remoteCwd: 'C:\\work\\feature one\\',
  narrow: false,
  shared: 'priority',
  runs: [],
};
const host = {
  spaces: () => state.spaces,
  agents: () => ['t1', 't2'].map(address => ({ address, space: 's', tab: 'a', pinned: address === 't2', program: { agent: true, name: 'Pi' } })),
  terminals: () => [
    { address: 't1', state: 'live', program: { agent: true, name: 'Pi' } },
    { address: 't2', state: 'live', parent: 't1', foreground: { cwd: '/work/review' }, program: { agent: true, name: 'Pi' } },
    { address: 't3', state: 'live', parent: 't1', foreground: { cwd: '/old' }, program: { agent: false, name: 'zsh' } },
    { address: 'remote/t4', state: 'live', cwd: '/launch', foreground: { cwd: state.remoteCwd }, program: { agent: false, name: 'zsh' } },
  ],
  panes: () => [{ terminal: 't1', tab: 'a', cwd: '/work/project' }, { terminal: 't3', tab: 'a', cwd: state.shellCwd }],
  shared: () => state.shared, focused: () => null, layout: () => state.narrow ? { id: 'sidebar', size: { px: 76 } } : null, props: () => null, theme: () => ({ selected: 'selected' }),
  setAgentOrder() {}, run(...args) { state.runs.push(args); }, setShared() {}, openOverlay() {}, closeOverlay() {}, window() {},
};
function element() {
  const node = { items: [], calls: [], onClick: null };
  return new Proxy(node, { get(target, key, el) {
    if (key in target) return target[key];
    return (...args) => {
      node.calls.push([key, args]);
      if (key === 'id') node.rowId = args[0];
      if (key === 'child') node.items.push(args[0]);
      if (key === 'children') node.items.push(...args[0]);
      if (key === 'on_click') node.onClick = args[0];
      if (key === 'when' && args[0]) args[1](el);
      return el;
    };
  } });
}
globalThis.fixture = { ...host, View: class {}, div: element, image: element, svg: element, v_flex: element, h_flex: element };
const exportsFor = { herdr: Object.keys(host), 'gpui-kit': ['View','div','image','svg'], 'gpui-base': ['v_flex','h_flex'] };
registerHooks({ resolve(name, context, next) {
  if (!(name in exportsFor)) return next(name, context);
  return { shortCircuit: true, url: 'data:text/javascript,' + encodeURIComponent(`export const {${exportsFor[name]}} = globalThis.fixture;`) };
} });
const { default: Agents } = await import('../mods/customer-agents/main.js');
const view = new Agents();
Object.assign(view, { folded: new Set(), changed: {}, pendingPins: [] });
globalThis.localStorage = { setItem() {} };
function list(node) {
  if (!node || typeof node !== 'object') return;
  if (node.rowId === 'ag-list') return node;
  return node.items.map(list).find(Boolean);
}
function find(node, rowId) {
  if (!node || typeof node !== 'object') return;
  if (node.rowId === rowId) return node;
  return node.items.map(child => find(child, rowId)).find(Boolean);
}
const text = (node) => typeof node === 'string' ? [node] : node?.items?.flatMap(text) ?? [];
const render = () => view.render();
const ids = () => list(render()).items.map(el => el.rowId);
const click = (node) => {
  const event = { stopped: false };
  node.onClick?.(null, { stop_propagation() { event.stopped = true; }, notify() {} });
  return event;
};
assert.deepEqual(ids(), ['sp-s', 'tab-a', 'ag-t1', 'sub-t2', 'sub-t3', 'tab-b', 'sp-other', 'tab-other-tab', 'sp-empty', 'other-terminals', 'unassigned-other-terminals', 'sub-remote/t4']);
assert.deepEqual(text(list(render())).filter(value => /^(?:t1|t2|t3|remote\/t4)$/.test(value)).sort(), ['remote/t4', 't1', 't2', 't3']);
const rowLabels = () => ['ag-t1', 'sub-t2', 'sub-t3', 'sub-remote/t4'].map(id => text(find(render(), id))[0]);
assert.deepEqual(rowLabels(), ['Pi · project', 'Pi · review', 'zsh · scripts', 'zsh · feature one']);
state.shellCwd = '/work/tests/';
assert.deepEqual(rowLabels(), ['Pi · project', 'Pi · review', 'zsh · tests', 'zsh · feature one']);
state.shellCwd = '/';
state.remoteCwd = 'C:\\';
assert.deepEqual(rowLabels().slice(2), ['zsh · /', 'zsh · C:\\']);
state.remoteCwd = null;
assert.equal(rowLabels()[3], 'zsh');
state.narrow = true;
assert.deepEqual(text(find(render(), 'ag-t1')), ['t1']);
state.narrow = false;
click(find(render(), 'fold-t1'));
assert(!ids().includes('sub-t2'));
assert(ids().includes('sub-t3'));
click(find(render(), 'fold-t1'));
assert(ids().includes('sub-t2'));
assert.match(text(render()).join(' '), /Workspace/);
assert.equal(find(render(), 'ag-sort'), undefined);
assert.equal(find(render(), 'fold-tab-b'), undefined);
assert(find(render(), 'tab-a').calls.some(([name, args]) => name === 'bg' && args[0] === 'selected'));
assert(!find(render(), 'tab-other-tab').calls.some(([name, args]) => name === 'bg' && args[0] === 'selected'));
state.runs.length = 0;
click(find(render(), 'sp-other'));
assert.deepEqual(state.runs, [['space.select', { id: 'other' }]]);
assert(!view.folded.has('sp-other'));
state.runs.length = 0;
click(find(render(), 'tab-other-tab'));
assert.deepEqual(state.runs, [['space.select', { id: 'other' }], ['tab.select', { id: 'other-tab' }]]);
assert(!view.folded.has('tab-other-tab'));
state.runs.length = 0;
const foldEvent = click(find(render(), 'fold-tab-a'));
assert(foldEvent.stopped);
assert(view.folded.has('tab-a'));
assert.deepEqual(state.runs, []);
state.spaces = [];
state.runs.length = 0;
click(find(render(), 'new-space'));
assert.deepEqual(state.runs, [['space.new']]);
console.log('PASS: Workspace tree navigates by host IDs and folds independently');
