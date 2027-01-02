// The toolbar never selects or resizes a dock.
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';

const state = { overlays: [], closed: [], runs: [], shared: {} };
const host = {
  spaces: () => [{ id: 'space-1', name: 'Project', active: true, tabs: [{ id: 'tab-1', name: 'Build', named: true, active: true }] }],
  panes: () => [],
  focused: () => state.focus,
  terminals: () => state.terminals ?? [],
  props: () => ({ overlay: 'todos-overlay' }),
  run(...args) { state.runs.push(args); },
  openOverlay(spec) {
    const index = state.overlays.findIndex((current) => current.key === spec.key);
    if (index >= 0) state.overlays[index] = spec;
    else state.overlays.push(spec);
    return spec.mod === 'customer-pier-todos' ? 'todos-overlay' : 'graph-overlay';
  },
  closeOverlay(id) { state.closed.push(id); },
  theme: () => ({ chrome: 'chrome', border: 'border', dim: 'dim', foreground: 'foreground', hover: 'hover', selected: 'selected', raised: 'raised' }),
  window: () => ({ platform: 'linux', titlebar: 'none', buttons: false }),
  shared: (key) => key === 'workspace.panels' ? ['files', 'changes'] : state.shared[key],
  setShared(key, value) { state.shared[key] = value; },
  layout: () => ({ id: 'root', children: [{ id: 'sidebar' }, { id: 'work', children: [{ id: 'tabs' }, { id: 'work-body', children: [{ id: 'main' }, { id: 'panel', hidden: true, children: [{ id: 'panel-body', active: 'changes' }] }] }] }] }),
  settings: () => ({ zoom: 1 }),
};
function element() {
  const node = { items: [], calls: [], onClick: null, onMouseDown: null };
  return new Proxy(node, { get(target, key, el) {
    if (key in target) return target[key];
    return (...args) => {
      node.calls.push([key, args]);
      if (key === 'id') node.rowId = args[0];
      if (key === 'child') node.items.push(args[0]);
      if (key === 'children') node.items.push(...args[0]);
      if (key === 'on_click') node.onClick = args[0];
      if (key === 'on_mouse_down') node.onMouseDown = args[1];
      if (key === 'when' && args[0]) args[1](el);
      return el;
    };
  } });
}
globalThis.fixture = { ...host, View: class {}, div: element, svg: element, image: element, h_flex: element, v_flex: element, ScrollHandle: { new: () => ({ scroll_to_item() {} }) } };
globalThis.localStorage = { getItem: () => null, setItem() {} };
const exportsFor = { herdr: Object.keys(host), 'gpui-kit': ['View', 'div', 'svg', 'image'], 'gpui-base': ['h_flex', 'v_flex', 'ScrollHandle'] };
registerHooks({ resolve(name, context, next) {
  if (!(name in exportsFor)) return next(name, context);
  return { shortCircuit: true, url: 'data:text/javascript,' + encodeURIComponent(`export const {${exportsFor[name]}} = globalThis.fixture;`) };
} });
const { default: CustomerTabs } = await import('../mods/customer-tabs/main.js');
const view = new CustomerTabs();
view.init();
function find(node, rowId) {
  if (!node || typeof node !== 'object') return undefined;
  if (node.rowId === rowId) return node;
  return node.items.map(child => find(child, rowId)).find(Boolean);
}
function click(node) { node.onClick(null, { stop_propagation() {}, notify() {} }); }

const render = () => view.render();
assert.deepEqual(render().items.map(item => item.rowId), ['tab-scroll', 'tab-new', 'git-graph']);
const toggle = () => click(find(render(), 'git-graph'));
toggle();
const first = state.overlays[0];
assert.equal(first.kind, 'window');
assert.equal(first.mod, 'customer-git-graph');
assert(first.key && !first.keep);
assert.equal(state.shared['customer-graph-open'], true);
toggle();
assert.deepEqual(state.closed, ['graph-overlay']);
assert.equal(state.shared['customer-graph-open'], false);
toggle();
state.shared['customer-graph-open'] = false; // closed from its title bar
const previous = state.overlays[0];
toggle();
assert.notEqual(previous, state.overlays[0]);
assert.equal(state.overlays.length, 1);
assert.deepEqual(state.closed, ['graph-overlay']);
assert.deepEqual(state.runs, []);
click(find(render(), 'tab-new'));
assert.equal(state.overlays.at(-1).mod, 'new-menu');
console.log('PASS: + and keyed Git Graph toggle without layout commands');

function text(node) {
  return typeof node === 'string' ? node : node.items.map(text).join(' ');
}
const snapshot = (items, revision = 1) => JSON.stringify({ version: 1, revision, items });
const terminal = (address, raw) => ({ address, state: 'live', pid: 123, labels: { 'pier.todo.v1': raw } });
const items = [
  { content: 'Compile', status: 'completed', phase: 'Build' },
  { content: 'Ship', status: 'blocked', phase: 'Release', blocker: 'Await approval' },
  { content: 'Check 🧪', status: 'in_progress', phase: 'Build' },
  { content: 'Write docs', status: 'pending' },
  { content: 'Retired', status: 'abandoned' },
];
const local = terminal('t1', snapshot([{ content: 'Local only', status: 'completed' }]));
const remote = terminal('lab/t1', snapshot(items));
state.terminals = [local, remote, { address: 'other', state: 'live', get labels() { throw Error('unrelated label read'); } }];
state.focus = { terminal: 't1', shown: 'lab/t1' };
const toolbar = () => find(render(), 'todos');
assert.equal(text(toolbar()), 'Pier Todos 1/4');
assert.ok(toolbar().calls.some(([key, [label]]) => key === 'accessibility_label' && label === 'Pier Todos 1/4'));
assert.ok(toolbar().calls.some(([key, [hint]]) => key === 'tooltip' && hint === 'Inspect Pier Todos for the focused terminal'));
click(toolbar());
assert.deepEqual(state.overlays.at(-1), { mod: 'customer-pier-todos', kind: 'window', key: 'customer-pier-todos', width: 400, height: 480 });
const { default: CustomerPierTodos } = await import('../mods/customer-pier-todos/main.js');
const inspector = new CustomerPierTodos();
inspector.init();
const panel = () => inspector.render();
const body = () => text(panel());
assert.match(body(), /^Pier Todos lab\/t1.*1\/4.*Build.*Compile.*Check 🧪.*Release.*Ship.*Await approval.*Write docs.*Retired/);
assert.doesNotMatch(body(), /Local only/);
assert.ok(find(panel(), 'todos-scroll').calls.some(([key]) => key === 'overflow_y_scrollbar'));
click(find(panel(), 'phase-0'));
assert.doesNotMatch(body(), /Compile|Check 🧪/);
assert.match(body(), /Ship/);
click(find(panel(), 'todos-pin'));
state.focus = { terminal: 't1' };
assert.match(text(toolbar()), /1\/1/);
assert.match(body(), /lab\/t1.*Ship/);
remote.labels['pier.todo.v1'] = snapshot([{ content: 'Updated', status: 'pending' }], 2);
assert.match(body(), /Updated/);
remote.state = 'finished';
assert.doesNotMatch(body(), /Updated|Local only/);
click(find(panel(), 'todos-pin'));
assert.match(body(), /Local only/);
state.focus = null;
assert.doesNotMatch(body(), /Local only/);
assert.equal(text(toolbar()), 'Pier Todos');
assert.ok(toolbar().calls.some(([key, [hint]]) => key === 'tooltip' && hint === 'Close Pier Todos'));
click(toolbar()); // can close even with no snapshot
assert.equal(state.closed.at(-1), 'todos-overlay');
assert.equal(toolbar(), undefined);
state.focus = { terminal: 't1' };
click(toolbar());
const close = find(panel(), 'todos-close');
for (const prop of ['tooltip', 'accessibility_label']) assert.ok(close.calls.some(([key, [label]]) => key === prop && label === 'Close Pier Todos'));
let stopped = false;
close.onMouseDown(null, { stop_propagation() { stopped = true; } });
assert.ok(stopped);
click(close);
assert.equal(state.shared['customer-pier-todos-open'], false);
assert.equal(state.shared['customer-graph-open'], true);
assert.deepEqual(state.runs, []);
assert.doesNotMatch(JSON.stringify(state.shared), /lab\/t1|Ship|Local only/);
local.pid = null; // A lost terminal retains state: 'live' and its previous labels.
assert.equal(toolbar(), undefined);
assert.doesNotMatch(body(), /Local only/);
local.pid = 456;
const valid = snapshot(items);
const minimal = { content: 'A', status: 'pending' };
const pad = 16384 - Buffer.byteLength(snapshot([minimal]));
local.labels['pier.todo.v1'] = snapshot([{ ...minimal, content: 'A' + 'x'.repeat(pad) }]);
assert.match(text(toolbar()), /0\/1/);
assert.match(body(), /Axxx/);
for (const raw of [null, '{', 'null', snapshot([]), valid.replace('"version":1', '"version":2'), snapshot(items, -1),
  ...[{ status: 'constructor' }, { content: ' ' }, { phase: 7 }, { blocker: {} }, { content: '中'.repeat(5500) }]
    .map(bad => snapshot([items[0], { ...minimal, ...bad }])), snapshot([null])]) {
  local.labels = { 'pier.todo': 'summary only', 'pier.todo.v1': raw };
  assert.equal(toolbar(), undefined);
  assert.match(body(), /No todo snapshot/);
  assert.doesNotMatch(body(), /Compile|Local only|summary only|Axxx/);
}
console.log('PASS: read-only Pier Todos, exact focus, pin, phases, updates, invalidation and close');
