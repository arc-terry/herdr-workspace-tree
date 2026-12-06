// Customer top bar opens Files in one keyed window and leaves Changes docked.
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
    return 'files-overlay';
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
const files = find(render(), 'panel-files');
assert(files, 'Files button is present');
click(files);
assert.deepEqual(state.runs, [], 'Files does not select or show the docked panel');
assert.equal(state.overlays.length, 1, 'Files has one active keyed window');
const first = state.overlays[0];
assert.deepEqual({ kind: first.kind, key: first.key, width: first.width, height: first.height }, { kind: 'window', key: 'customer-files-window', width: 520, height: 640 });
assert.equal(first.keep, undefined, 'Files does not reopen automatically after restart');
assert.deepEqual(first.layout.children.map((block) => block.content.mod), ['customer-files-window', 'customer-files']);
assert.equal(state.shared['customer-files-open'], true, 'opening Files marks it open');
click(find(render(), 'panel-files'));
assert.deepEqual(state.closed, ['files-overlay'], 'second Files click closes the opened window');
assert.equal(state.shared['customer-files-open'], false, 'second Files click clears the open state');
assert.equal(state.overlays.length, 1, 'second click does not replace the keyed window');

click(find(render(), 'panel-files'));
const reloaded = new CustomerTabs();
reloaded.init();
click(find(reloaded.render(), 'panel-files'));
assert.deepEqual(state.closed, ['files-overlay'], 'a reloaded toolbar does not close an unknown overlay ID');
assert.equal(state.shared['customer-files-open'], true, 'a reloaded toolbar replaces the keyed window as open');

state.runs.length = 0;
click(find(render(), 'panel-changes'));
assert.deepEqual(state.runs, [['layout.select', { stack: 'panel-body', child: 'changes' }], ['layout.show', { id: 'panel' }]]);
console.log('PASS: customer top bar opens keyed Files window and keeps Changes docked');
