// Exercise the Machine panel against a small Herdr host snapshot.
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';

const state = {
  machines: [
    { name: null, layout: 'ready' },
    { name: 'remote', layout: 'ready' },
    { name: 'loading', layout: 'loading' },
    { name: 'away', layout: 'unavailable' },
    { name: 'empty', layout: 'ready' },
  ],
  spaces: [
    { id: 'local-a', name: 'Local', active: true },
    { id: 'remote-a', machine: 'remote', name: 'Remote A' },
    { id: 'remote-b', machine: 'remote', name: 'Remote B' },
  ],
  narrow: false,
  runs: [],
  storage: {},
};
const host = {
  machines: () => state.machines,
  spaces: () => state.spaces,
  layout: () => state.narrow ? { id: 'sidebar', size: { px: 76 } } : null,
  theme: () => ({ chrome: 'chrome', foreground: 'foreground', muted: 'muted', dim: 'dim', selected: 'selected', hover: 'hover', border: 'border', working: 'working', blocked: 'blocked' }),
  run(...args) { state.runs.push(args); },
};
function element(source) {
  const node = { source, items: [], calls: [], onClick: null };
  return new Proxy(node, { get(target, key, el) {
    if (key in target) return target[key];
    return (...args) => {
      node.calls.push([key, args]);
      if (key === 'id') node.rowId = args[0];
      if (key === 'child') node.items.push(args[0]);
      if (key === 'children') node.items.push(...args[0]);
      if (key === 'on_click') node.onClick = args[0];
      return el;
    };
  } });
}
globalThis.fixture = { ...host, View: class {}, div: element, v_flex: element, h_flex: element };
const exportsFor = { herdr: Object.keys(host), 'gpui-kit': ['View', 'div'], 'gpui-base': ['v_flex', 'h_flex'] };
registerHooks({ resolve(name, context, next) {
  if (!(name in exportsFor)) return next(name, context);
  return { shortCircuit: true, url: 'data:text/javascript,' + encodeURIComponent(`export const {${exportsFor[name]}} = globalThis.fixture;`) };
} });
const { default: Machines } = await import('../mods/customer-machines/main.js');
globalThis.localStorage = {
  getItem(key) { return state.storage[key] ?? null; },
  setItem(key, value) { state.storage[key] = String(value); },
};
const view = new Machines();
const render = () => view.render();
const text = node => typeof node === 'string' ? [node] : node?.items?.flatMap(text) ?? [];
function find(node, rowId) {
  if (!node || typeof node !== 'object') return;
  if (node.rowId === rowId) return node;
  return node.items.map(child => find(child, rowId)).find(Boolean);
}
const click = node => node.onClick?.();
const label = node => node.calls.find(([name]) => name === 'accessibility_label')?.[1][0];

assert.deepEqual(text(render()).filter(value => ['Machine', 'This computer', 'remote', 'loading', 'away', 'empty', 'Ready', 'Loading', 'Unavailable', 'No spaces'].includes(value)), [
  'Machine', 'This computer', 'Ready', 'remote', 'Ready', 'loading', 'Loading', 'away', 'Unavailable', 'empty', 'No spaces',
], 'the panel lists local and every remote availability state');
assert(find(render(), 'machine-local').calls.some(([name, args]) => name === 'bg' && args[0] === 'selected'), 'the active Space marks its local machine row selected');
assert.equal(find(render(), 'machine-loading').onClick, null, 'loading rows cannot select a stale Space');
assert.equal(find(render(), 'machine-away').onClick, null, 'unavailable rows cannot select a stale Space');
assert.equal(find(render(), 'machine-empty').onClick, null, 'ready rows without Spaces stay disabled');
state.runs.length = 0;
click(find(render(), 'machine-remote'));
assert.deepEqual(state.runs, [['space.select', { id: 'remote-a' }]], 'a ready machine falls back to its first current Space');
assert.equal(JSON.parse(state.storage['machines.last-space']).remote, 'remote-a', 'a fallback selection is remembered before the host publishes its new active Space');

state.spaces = state.spaces.map(space => ({ ...space, active: space.id === 'remote-b' }));
render();
assert.equal(JSON.parse(state.storage['machines.last-space']).remote, 'remote-b', 'the active remote Space becomes that machine’s remembered target');
state.runs.length = 0;
click(find(render(), 'machine-remote'));
assert.deepEqual(state.runs, [['space.select', { id: 'remote-b' }]], 'a ready machine returns to its remembered Space');

state.spaces = state.spaces.map(space => ({ ...space, active: space.id === 'local-a' }));
state.storage['machines.last-space'] = JSON.stringify({ remote: 'deleted-space' });
state.runs.length = 0;
click(find(render(), 'machine-remote'));
assert.deepEqual(state.runs, [['space.select', { id: 'remote-a' }]], 'a stale remembered ID falls back to a current Space on the same machine');

state.narrow = true;
const compactRemote = find(render(), 'machine-remote');
assert.match(label(compactRemote), /remote.*Ready.*selectable/, 'the compact row remains accessible with host state and selection availability');
console.log('PASS: Machine panel lists host states and selects validated remembered Spaces');
