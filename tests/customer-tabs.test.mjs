// The toolbar never selects or resizes a dock.
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';

const state = { overlays: [], closed: [], runs: [], shared: {} };
const host = {
  spaces: () => [{ id: 'space-1', name: 'Project', active: true, tabs: [{ id: 'tab-1', name: 'Build', named: true, active: true }] }],
  panes: () => [],
  run(...args) { state.runs.push(args); },
  openOverlay(spec) {
    const index = state.overlays.findIndex((current) => current.key === spec.key);
    if (index >= 0) state.overlays[index] = spec;
    else state.overlays.push(spec);
    return 'graph-overlay';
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
globalThis.fixture = { ...host, View: class {}, div: element, svg: element, image: element, h_flex: element, ScrollHandle: { new: () => ({ scroll_to_item() {} }) } };
globalThis.localStorage = { getItem: () => null, setItem() {} };
const exportsFor = { herdr: Object.keys(host), 'gpui-kit': ['View', 'div', 'svg', 'image'], 'gpui-base': ['h_flex', 'ScrollHandle'] };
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
function click(node) { node.onClick?.(null, { stop_propagation() {} }); }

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
