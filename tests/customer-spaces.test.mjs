// Exercise the owned Spaces render against attributed local and remote agent snapshots.
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import { panelSnapshot, assertBadges, assertWrapped, avatarFill } from './panel-status.mjs';

const state = {
  narrow: false,
  runs: [],
  shared: {},
  spaces: [
    { id: 'local', name: 'Project', active: true, tabs: [] },
    { id: 'quiet', name: 'Quiet', tabs: [] },
    { id: 'remote/project', machine: 'remote', name: 'Remote', tabs: [] },
  ],
  agents: [
    { address: 'root-blocked', space: 'local', status: 'blocked' },
    { address: 'root-working', space: 'local', status: 'working' },
    { address: 'kept-working', space: 'local', status: 'working' },
    { address: 'root-done', space: 'local', status: 'done' },
    { address: 'remote-root', space: 'remote/project', status: 'idle' },
  ],
  terminals: [
    { address: 'root-blocked', state: 'live', program: { agent: true } },
    { address: 'root-working', state: 'live', program: { agent: true } },
    { address: 'kept-working', state: 'live', parent: 'root-blocked', program: { agent: true } },
    { address: 'root-done', state: 'live', program: { agent: true } },
    { address: 'child-working', state: 'live', parent: 'root-blocked', status: 'working', program: { agent: true } },
    { address: 'grandchild-working', state: 'live', parent: 'child-working', status: 'working', program: { agent: true } },
    { address: 'child-done', state: 'live', parent: 'root-blocked', status: 'done', program: { agent: true } },
    { address: 'child-error', state: 'live', parent: 'root-blocked', status: 'error', program: { agent: true } },
    { address: 'labelled-shell', state: 'live', labels: { 'herdr.space': 'local' }, status: 'blocked', program: { agent: false } },
    { address: 'plain-shell', state: 'live', status: 'working', program: { agent: false } },
    { address: 'remote-root', state: 'live', program: { agent: true } },
    { address: 'remote-error', state: 'live', parent: 'remote-root', status: 'error', program: { agent: true } },
  ],
};
const host = {
  spaces: () => state.spaces,
  agents: () => state.agents,
  terminals: () => state.terminals,
  panes: () => [],
  machines: () => [{ name: 'remote', state: 'connected', layout: 'ready' }],
  run(...args) { state.runs.push(args); },
  openOverlay() {},
  exec: async () => ({ code: 1, stdout: '', stderr: '' }),
  hc: async () => ({ code: 1, stdout: '', stderr: '' }),
  theme: () => ({ chrome: 'chrome', selected: 'selected', hover: 'hover', foreground: 'foreground', dim: 'dim', muted: 'muted', blocked: 'blocked', working: 'working', idle: 'idle', ansi2: '#228855', ansi6: 'ansi6', accent: 'accent' }),
  shared: key => state.shared[key],
  setShared(key, value) { state.shared[key] = value; },
  watchFolder: () => ({ cancel() {} }),
  window: () => ({ active: false }),
  layout: () => state.narrow ? { id: 'sidebar', size: { px: 76 } } : { id: 'sidebar', size: { px: state.width ?? 268 } },
};
function element(source) {
  const node = { source, items: [], calls: [] };
  return new Proxy(node, { get(target, key, el) {
    if (key in target) return target[key];
    return (...args) => {
      node.calls.push([key, args]);
      if (key === 'id') node.rowId = args[0];
      if (key === 'child') node.items.push(args[0]);
      if (key === 'children') node.items.push(...args[0]);
      if (key === 'when' && args[0]) args[1](el);
      return el;
    };
  } });
}
globalThis.fixture = { ...host, View: class {}, div: element, svg: element, v_flex: element, h_flex: element, ScrollHandle: { new: () => ({ scroll_to_item() {} }) } };
globalThis.localStorage = { getItem: () => null, setItem() {} };
const exportsFor = { herdr: Object.keys(host), 'gpui-kit': ['View', 'div', 'svg'], 'gpui-base': ['v_flex', 'h_flex', 'ScrollHandle'] };
registerHooks({ resolve(name, context, next) {
  if (!(name in exportsFor)) return next(name, context);
  return { shortCircuit: true, url: 'data:text/javascript,' + encodeURIComponent(`export const {${exportsFor[name]}} = globalThis.fixture;`) };
} });

const { default: CustomerSpaces } = await import('../mods/customer-spaces/main.js');
const view = new CustomerSpaces();
Object.assign(view, {
  git: {}, checked: {}, unsure: new Set(), pending: new Set(), busy: {}, ready: {}, at: {}, watching: new Map(),
  shown: new Set(state.spaces.map(space => space.id)), born: {}, pressed: null, over: null,
  scroll: { scroll_to_item() {} }, activeAt: -1, machines: [{ name: 'remote', state: 'connected' }], reconnecting: {}, folded: new Set(),
});

function find(node, rowId) {
  if (!node || typeof node !== 'object') return undefined;
  if (node.rowId === rowId) return node;
  return node.items.map(child => find(child, rowId)).find(Boolean);
}
function text(node) {
  return typeof node === 'string' ? [node] : node?.items?.flatMap(text) ?? [];
}
function descendants(node) {
  return !node || typeof node !== 'object' ? [] : [node, ...node.items.flatMap(descendants)];
}
function trigger(node, name, button, cx = { notify() {} }) {
  const call = node.calls.find(([method, args]) => method === name && (button === undefined || args[0] === button));
  assert(call, `${node.rowId} retains ${button ?? 'a'} ${name}`);
  call[1].at(-1)(null, cx);
}
const render = () => view.render();
const row = id => {
  const result = find(render(), `space-${id}`);
  assert(result, `Space row ${id} renders`);
  return result;
};
const markerText = node => text(node).filter(value => /^![0-9]+$|^[0-9]+$/.test(value));
const spinnerCount = node => descendants(node).filter(item => item.source === 'mods/workspace-chrome/spinner.svg').length;
const tooltips = node => descendants(node).flatMap(item => item.calls.filter(([name]) => name === 'tooltip').map(([, args]) => args[0]));

const local = row('local');
assertBadges(local, {blocked: '!2', working: '4', idle: '1', done: '✓ Finished 1'});
assert.deepEqual(markerText(local), ['!2', '4', '1'], 'blocked, working, and idle badges retain the approved order');
assert.equal(spinnerCount(local), 1, 'the working badge uses the shared spinner');
assert.deepEqual(tooltips(local).filter(value => /agents?$/.test(value)), ['2 blocked agents', '4 working agents', '1 idle agent'], 'every badge exposes its status and count');
assert(!text(local).some(value => ['blocked', 'working', 'idle'].includes(value)), 'wide rows contain no visible status words');
assertBadges(row('quiet'), {});
assert.deepEqual(markerText(row('remote/project')), ['!1', '1'], 'remote IDs receive only their own attributed agents');

trigger(local, 'on_mouse_down', 'left');
trigger(local, 'on_mouse_up', 'left');
assert.deepEqual(state.runs.pop(), ['space.select', { id: 'local' }], 'wide rows retain native Space selection');
trigger(local, 'on_mouse_down', 'left');
const quiet = row('quiet');
trigger(quiet, 'on_mouse_move', undefined);
trigger(quiet, 'on_mouse_up', 'left');
assert.deepEqual(state.runs.pop(), ['space.move', { id: 'local', index: 2 }], 'wide rows retain native drag reorder');

state.narrow = true;
const compact = row('local');
assert.deepEqual(text(compact), ['1', '·'], 'the compact rail remains the unbadged native Space rail');
assert.equal(spinnerCount(compact), 0, 'the compact rail has no working badge');
state.narrow = false;
Object.assign(state, panelSnapshot());
state.shared['space.colors'] = { local: '#345678' };
view.git[JSON.stringify([null, '/quiet'])] = { name: 'demo', repo: 'demo', branch: 'main' };
view.git[JSON.stringify([null, '/local'])] = { name: 'demo', repo: 'demo', branch: 'feature', linked: true, ahead: 2 };
const linked = row('local');
assertBadges(linked, {blocked: '!2', working: '1', idle: '1', done: '✓ Finished 1'});
assert.equal(avatarFill(linked, '🧑‍💻'), '#345678');
assert(descendants(linked).some(n => n.source === 'mods/workspace-chrome/branch.svg'));
assert(text(linked).includes('feature') && text(linked).includes('↑2'));
assertBadges(row('quiet'), {done: '✓ Finished 1'});
assertBadges(row('remote/project'), {working: '1'});
state.width = 160;
assertWrapped(row('local'), {blocked: '!2', working: '1', idle: '1', done: '✓ Finished 1'});
assert(text(row('local')).includes('feature'));
assert(!row('remote/project').items.some(n => n.calls?.some(([key]) => key === 'flex_wrap')), 'a lone spinner still fits inline');
state.width = 268;
state.agents[0].status = 'idle';
assertBadges(row('local'), {blocked: '!2', working: '1', idle: '2'});
assertBadges(row('quiet'), {done: '✓ Finished 1'});
console.log('PASS: customer Spaces attributes wide-row agent status without changing native controls');
