// Exercise the real render() with a small Herdr snapshot, without changing live sessions.
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';

const host = {
  spaces: () => [
    { id: 's', name: 'project', tabs: [{ id: 'a', name: 'Build' }, { id: 'b', name: 'Empty tab' }] },
    { id: 'empty', name: 'Empty space', tabs: [] },
  ],
  agents: () => ['t1', 't2'].map(address => ({ address, space: 's', tab: 'a', pinned: address === 't2', program: { agent: true, name: 'Pi' } })),
  terminals: () => [
    { address: 't1', state: 'live', program: { agent: true, name: 'Pi' } },
    { address: 't2', state: 'live', parent: 't1', program: { agent: true, name: 'Pi' } },
    { address: 't3', state: 'live', parent: 't1', program: { agent: false, name: 'zsh' } },
    { address: 'remote/t4', state: 'live', program: { agent: false, name: 'zsh' } },
  ],
  panes: () => ['t1', 't2', 't3'].map(terminal => ({ terminal, tab: 'a' })),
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
const text = (node) => typeof node === 'string' ? [node] : node?.items?.flatMap(text) ?? [];
assert.deepEqual(ids(), ['sp-s', 'tab-a', 'ag-t1', 'sub-t2', 'sub-t3', 'tab-b', 'sp-empty', 'other-terminals', 'unassigned-other-terminals', 'sub-remote/t4']);
assert.deepEqual(text(list(view.render())).filter(value => /^(?:t1|t2|t3|remote\/t4)$/.test(value)).sort(), ['remote/t4', 't1', 't2', 't3']);
view.folded.add('t1');
assert.deepEqual(ids(), ['sp-s', 'tab-a', 'ag-t1', 'sub-t3', 'tab-b', 'sp-empty', 'other-terminals', 'unassigned-other-terminals', 'sub-remote/t4']);
view.folded.add('tab-a');
assert.deepEqual(ids(), ['sp-s', 'tab-a', 'tab-b', 'sp-empty', 'other-terminals', 'unassigned-other-terminals', 'sub-remote/t4']);
console.log('PASS: complete Custom tree keeps empty host groups and separates child agents from shells');
