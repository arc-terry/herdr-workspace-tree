// The Files window drags only from its title bar; browser controls keep their clicks.
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';

const state = { closed: [], shared: {} };
const host = {
  props: () => ({ overlay: 'files-overlay' }),
  closeOverlay: (id) => { state.closed.push(id); },
  setShared: (key, value) => { state.shared[key] = value; },
  spaces: () => [], panes: () => [], focused: () => null,
  exec: async () => ({ code: 1, stdout: '', stderr: '' }), readTextFile: async () => null, watchFolder: () => ({ cancel() {} }),
  theme: () => ({ background: 'background', border: 'border', foreground: 'foreground', dim: 'dim', muted: 'muted' }),
  settings: () => ({ font_size: 13, font_family: 'monospace' }), window: () => null,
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
globalThis.fixture = {
  ...host, View: class {}, div: element, svg: element, v_flex: element, h_flex: element,
  Editor: { new: () => element() }, EditorState: { new: () => ({ release() {} }) },
};
const exportsFor = {
  herdr: Object.keys(host), 'gpui-kit': ['View', 'div', 'svg'], 'gpui-base': ['v_flex', 'h_flex', 'Editor', 'EditorState'],
};
registerHooks({ resolve(name, context, next) {
  if (!(name in exportsFor)) return next(name, context);
  return { shortCircuit: true, url: 'data:text/javascript,' + encodeURIComponent(`export const {${exportsFor[name]}} = globalThis.fixture;`) };
} });
const { default: FilesWindow } = await import('../mods/customer-files-window/main.js');
const { default: Files } = await import('../mods/customer-files/main.js');
function find(node, rowId) {
  if (!node || typeof node !== 'object') return undefined;
  if (node.rowId === rowId) return node;
  return node.items.map(child => find(child, rowId)).find(Boolean);
}

const titlebar = new FilesWindow().render();
assert.equal(titlebar.onMouseDown, null, 'title bar leaves presses for host window dragging');
const close = find(titlebar, 'customer-files-close');
let stopped = false;
close.onMouseDown(null, { stop_propagation() { stopped = true; } });
assert(stopped, 'close control does not begin dragging');
close.onClick();
assert.deepEqual(state.closed, ['files-overlay']);
assert.equal(state.shared['customer-files-open'], false, 'header close clears the Files open state');

const browser = new Files();
const cx = { timer: { every() {} }, notify() {}, spawn() {} };
browser.init({}, cx);
const root = browser.render(cx);
stopped = false;
root.onMouseDown(null, { stop_propagation() { stopped = true; } });
assert(stopped, 'Files root keeps browser presses out of the window drag handler');
console.log('PASS: Files window header closes and browser blocks drag propagation');
