// Exercise the Machines panel against a small Herdr host snapshot.
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import { readFileSync } from 'node:fs';
import { panelSnapshot, assertBadges, assertInline, assertWrapped, avatarFill } from './panel-status.mjs';

const state = {
  machines: [
    { name: null, layout: 'ready' },
    { name: 'remote', layout: 'ready' },
    { name: 'local', layout: 'ready' },
    { name: 'loading', layout: 'loading' },
    { name: 'away', layout: 'unavailable' },
    { name: 'empty', layout: 'ready' },
  ],
  spaces: [
    { id: 'local-a', name: 'Local', active: true },
    { id: 'remote-a', machine: 'remote', name: 'Remote A' },
    { id: 'remote-b', machine: 'remote', name: 'Remote B' },
    { id: 'remote-local-a', machine: 'local', name: 'Remote Local' },
  ],
  narrow: false,
  runs: [],
  storage: {},
};
const host = {
  machines: () => state.machines,
  agents: () => state.agents ?? [],
  terminals: () => state.terminals ?? [],
  spaces: () => state.spaces,
  layout: () => ({ id: 'sidebar', size: { px: state.narrow ? 76 : state.width ?? 268 } }),
  theme: () => ({ chrome: 'chrome', foreground: 'foreground', muted: 'muted', dim: 'dim', selected: 'selected', hover: 'hover', border: 'border', working: 'working', blocked: 'blocked', idle: 'idle', ansi2: '#228855' }),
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
      if (key === 'when' && args[0]) args[1](el);
      return el;
    };
  } });
}
globalThis.fixture = { ...host, View: class {}, div: element, svg: element, v_flex: element, h_flex: element, Button: { new: id => element('Button').id(id) } };
const exportsFor = { herdr: Object.keys(host), 'gpui-kit': ['View', 'div', 'svg'], 'gpui-base': ['v_flex', 'h_flex', 'Button'] };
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

assert.deepEqual(text(render()).filter(value => ['Machines', 'This computer', 'remote', 'local', 'loading', 'away', 'empty', 'Ready', 'Loading', 'Unavailable', 'No spaces'].includes(value)), [
  'Machines', 'This computer', 'Ready', 'remote', 'Ready', 'local', 'Ready', 'loading', 'Loading', 'away', 'Unavailable', 'empty', 'No spaces',
], 'the panel lists local and every remote availability state');
assert.equal(JSON.parse(readFileSync(new URL('../mods/customer-machines/mod.json', import.meta.url))).title, 'Machines');
const localRow = find(render(), 'machine-local');
const remoteRow = find(render(), 'machine-remote-remote');
const remoteNamedLocalRow = find(render(), 'machine-remote-local');
assert.equal(localRow.source, 'Button', 'a selectable local row uses Button keyboard semantics');
assert.equal(remoteRow.source, 'Button', 'a selectable remote row uses Button keyboard semantics');
assert(remoteRow.calls.some(([name]) => name === 'focus'), 'a selectable remote row has a keyboard focus style');
assert.equal(remoteNamedLocalRow.source, 'Button', 'a remote named local remains independently selectable');
assert.notEqual(localRow.rowId, remoteNamedLocalRow.rowId, 'local and a remote named local have distinct row IDs');
assert(localRow.calls.some(([name, args]) => name === 'bg' && args[0] === 'selected'), 'the active Space marks its local machine row selected');
assert.equal(find(render(), 'machine-remote-loading').onClick, null, 'loading rows cannot select a stale Space');
assert.equal(find(render(), 'machine-remote-away').onClick, null, 'unavailable rows cannot select a stale Space');
assert.equal(find(render(), 'machine-remote-empty').onClick, null, 'ready rows without Spaces stay disabled');
state.runs.length = 0;
click(find(render(), 'machine-remote-remote'));
assert.deepEqual(state.runs, [['space.select', { id: 'remote-a' }]], 'a ready machine falls back to its first current Space');
assert.equal(JSON.parse(state.storage['machines.last-space']).remote, 'remote-a', 'a fallback selection is remembered before the host publishes its new active Space');

state.spaces = state.spaces.map(space => ({ ...space, active: space.id === 'remote-b' }));
render();
assert.equal(JSON.parse(state.storage['machines.last-space']).remote, 'remote-b', 'the active remote Space becomes that machine’s remembered target');
state.runs.length = 0;
click(find(render(), 'machine-remote-remote'));
assert.deepEqual(state.runs, [['space.select', { id: 'remote-b' }]], 'a ready machine returns to its remembered Space');

state.spaces = state.spaces.map(space => ({ ...space, active: space.id === 'local-a' }));
state.storage['machines.last-space'] = JSON.stringify({ remote: 'deleted-space' });
state.runs.length = 0;
click(find(render(), 'machine-remote-remote'));
assert.deepEqual(state.runs, [['space.select', { id: 'remote-a' }]], 'a stale remembered ID falls back to a current Space on the same machine');

state.narrow = true;
const compactRemote = find(render(), 'machine-remote-remote');
assert.match(label(compactRemote), /remote.*Ready.*selectable/, 'the compact row remains accessible with host state and selection availability');
Object.assign(state, panelSnapshot());
assertBadges(find(render(), 'machine-local'), {});
assert.equal(avatarFill(find(render(), 'machine-local'), 'T'), undefined);
state.narrow = false;
state.width = 232;
const busy = find(render(), 'machine-local');
assert(text(busy).includes('Ready'));
assertInline(busy, {blocked: '!2', working: '1', idle: '1', done: '✓ 2'});
assert.match(label(busy), /Ready.*selectable.*2 blocked.*1 working.*1 idle.*2 unseen results/);
assertBadges(find(render(), 'machine-remote-remote'), {working: '1'});
assertBadges(find(render(), 'machine-remote-local'), {});
assertBadges(find(render(), 'machine-remote-empty'), {});
state.width = 160;
const dense = find(render(), 'machine-local');
assertWrapped(dense, {blocked: '!2', working: '1', idle: '1', done: '✓ 2'});
assert(text(dense).includes('Ready') && text(dense).includes('This computer'));
assert.equal(dense.source, 'Button');
state.width = 268;
state.agents[0].status = 'idle';
assertBadges(find(render(), 'machine-local'), {blocked: '!2', working: '1', idle: '2', done: '✓ 1'});
state.machines.reverse();
const restarted = new Machines().render();
for (const [row, glyph] of [[localRow, 'T'], [remoteRow, 'R'], [remoteNamedLocalRow, 'L']]) {
  const fill = avatarFill(row, glyph);
  assert.match(fill, /^#[0-9a-f]{6}$/i);
  assert.equal(avatarFill(find(restarted, row.rowId), glyph), fill, 'machine colors survive reordering and restart');
}
state.runs = [];
const populated = state.spaces;
const empty = state.machines.find(m => m.name === 'empty');
for (const narrow of [false, true]) {
  state.narrow = narrow;
  state.spaces = populated;
  for (const id of ['local', 'remote-remote', 'remote-loading', 'remote-away']) assert(!find(render(), `machine-new-${id}`));
  state.spaces = [];
  const memory = state.storage['machines.last-space'];
  for (const [id, machine] of [['local',''], ['remote-local','local'], ['remote-empty','empty']]) {
    const tree = render();
    assert.equal(find(tree, `machine-${id}`).onClick, null);
    const button = find(tree, `machine-new-${id}`);
    assert(button, 'a ready empty machine has a separate first-Space action');
    assert.equal(button.source, 'Button');
    assert(label(button).includes(machine || 'This computer'));
    assert(button.calls.some(([key]) => key === 'focus'));
    click(button);
    assert.deepEqual(state.runs.splice(0), [['space.new',{machine}]]);
  }
  assert.equal(state.storage['machines.last-space'], memory);
  const stale = find(render(), 'machine-new-remote-empty');
  empty.layout = 'loading';
  click(stale);
  empty.layout = 'ready';
  state.spaces = [{id:'new', machine:'empty'}];
  click(stale);
  assert.deepEqual(state.runs, [], 'stale first-Space button cannot target a loading or now populated host');
}
console.log('PASS: Machines preserves availability, selection and totals with separate first-Space creation');
