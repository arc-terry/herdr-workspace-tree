// Exercise the real render() with a small Herdr snapshot, without changing live sessions.
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';

const host = {
  spaces: () => [{ id: 's', name: 'project', tabs: [{ id: 'a', name: 'Build' }, { id: 'b', name: 'Shells' }] }],
  agents: () => ['t1', 't2'].map(address => ({ address, space: 's', tab: 'a', pinned: address === 't2', program: { agent: true, name: 'Pi' } })),
  terminals: () => ['t1', 't2', 't3', 'remote/t3'].map((address, i) => ({ address, state: 'live', parent: i === 1 ? 't1' : null, program: { agent: i < 2, name: i < 2 ? 'Pi' : 'zsh' } })),
  panes: () => ['t1', 't2', 't3', 'remote/t3'].map((terminal, i) => ({ terminal, tab: i === 3 ? 'b' : 'a' })),
  shared: () => 'custom', focused: () => null, layout: () => null, props: () => null, theme: () => ({}),
  setAgentOrder() {}, run() {}, setShared() {}, openOverlay() {}, closeOverlay() {}, window() {},
};
function element() {
  const node = { items: [] };
  return new Proxy(node, { get(target, key, el) {
    if (key in target) return target[key];
    return (...args) => {
      if (key === 'id') node.rowId = args[0];
      if (key === 'child') node.items.push(args[0]);
      if (key === 'children') node.items.push(...args[0]);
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
const ids = () => list(view.render()).items.map(el => el.rowId);
assert.deepEqual(ids(), ['sp-s', 'tab-a', 'ag-t1', 'sub-t2', 'sub-t3', 'tab-b', 'sub-remote/t3']);
view.folded.add('t1');
assert.deepEqual(ids(), ['sp-s', 'tab-a', 'ag-t1', 'sub-t3', 'tab-b', 'sub-remote/t3']);
view.folded.add('tab-a');
assert.deepEqual(ids(), ['sp-s', 'tab-a', 'tab-b', 'sub-remote/t3']);
console.log('PASS: tab hierarchy, pinned child deduplication, shell-only tab and folding');
