// Exercise the owned Spaces render against attributed local and remote agent snapshots.
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import { panelSnapshot, assertBadges, assertInline, assertWrapped, avatarFill, arg } from './panel-status.mjs';

const state = {
  narrow: false,
  spaceReads: 0,
  runs: [],
  shared: {},
  scroll: [],
  machines: [null, 'remote', 'local'].map(name => ({ name, layout: 'ready' })),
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
  spaces() { state.spaceReads++; return state.spaces; },
  agents: () => state.agents,
  terminals: () => state.terminals,
  panes: () => state.panes ?? [],
  machines: () => state.machines,
  run(...args) { state.runs.push(args); },
  openOverlay(options) { state.overlay = options; },
  exec: async () => ({ code: 1, stdout: '', stderr: '' }),
  hc: async args => state.hc?.(args) ?? ({ code: 1, stdout: '', stderr: '' }),
  notify: message => { state.notification = message; },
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
globalThis.fixture = { ...host, View: class {}, Button: {new: id => element('Button').id(id)}, div: element, svg: element, v_flex: element, h_flex: element, ScrollHandle: { new: () => ({ scroll_to_item() {} }) } };
globalThis.localStorage = { getItem: () => null, setItem() {} };
const exportsFor = { herdr: Object.keys(host), 'gpui-kit': ['View', 'div', 'svg'], 'gpui-base': ['v_flex', 'h_flex', 'ScrollHandle', 'Button'] };
registerHooks({ resolve(name, context, next) {
  if (!(name in exportsFor)) return next(name, context);
  return { shortCircuit: true, url: 'data:text/javascript,' + encodeURIComponent(`export const {${exportsFor[name]}} = globalThis.fixture;`) };
} });

const { default: CustomerSpaces } = await import('../mods/customer-spaces/main.js');
const view = new CustomerSpaces();
Object.assign(view, {
  git: {}, checked: {}, unsure: new Set(), pending: new Set(), busy: {}, ready: {}, at: {}, watching: new Map(),
  shown: new Set(state.spaces.map(space => space.id)), born: {}, pressed: null, over: null,
  scroll: { scroll_to_item(i) { state.scroll.push(i); } }, activeAt: -1, machines: [], reconnecting: {}, folded: new Set(),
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

function activate(id) {
  for (const space of state.spaces) space.active = space.id === id;
}
const visibleIds = () => descendants(render()).map(n => n.rowId).filter(id => typeof id === 'string' && id.startsWith('space-') && id !== 'space-new').map(id => id.slice(6));
const headerPlus = () => find(render(), 'space-new');
assert.deepEqual(visibleIds(), ['local', 'quiet'], 'local scope excludes remote Spaces');
const local = row('local');
assertBadges(local, {blocked: '!2', working: '4', idle: '1', done: '✓ 1'});
assert.deepEqual(markerText(local), ['!2', '4', '1'], 'blocked, working, and idle badges retain the approved order');
assert.equal(spinnerCount(local), 1, 'the working badge uses the shared spinner');
assert.deepEqual(tooltips(local).filter(value => /agents?$/.test(value)), ['2 blocked agents', '4 working agents', '1 idle agent'], 'every badge exposes its status and count');
assert(!text(local).some(value => ['blocked', 'working', 'idle'].includes(value)), 'wide rows contain no visible status words');
assertBadges(row('quiet'), {});
activate('remote/project');
assert.deepEqual(markerText(row('remote/project')), ['!1', '1'], 'remote IDs receive only their own attributed agents');
activate('local');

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
state.width = 232;
const linked = row('local');
assertInline(linked, {blocked: '!2', working: '1', idle: '1', done: '✓ 1'});
assert.equal(avatarFill(linked, '🧑‍💻'), '#345678');
assert(!descendants(linked).some(n => n.source === 'mods/workspace-chrome/branch.svg'));
assert.equal(arg(linked, 'px'), arg(row('quiet'), 'px'));
assert(text(linked).includes('demo · feature') && text(linked).includes('↑2'));
assertBadges(row('quiet'), {done: '✓ 1'});
activate('remote/project');
assertBadges(row('remote/project'), {working: '1'});
assert.equal(state.shared['space.colors'].local, '#345678');
activate('local');
state.width = 160;
assertWrapped(row('local'), {blocked: '!2', working: '1', idle: '1', done: '✓ 1'});
assert(text(row('local')).includes('demo · feature'));
activate('remote/project');
assert(!row('remote/project').items.some(n => n.calls?.some(([key]) => key === 'flex_wrap')), 'a lone spinner still fits inline');
state.width = 268;
activate('local');
state.agents[0].status = 'idle';
assertBadges(row('local'), {blocked: '!2', working: '1', idle: '2'});
assertBadges(row('quiet'), {done: '✓ 1'});
const [project, main, remote] = state.spaces;
delete project.machine;
state.agents = state.terminals = [];
state.spaces = [project, remote, main, { id: 'local/r', machine: 'local', name: 'Not this computer' }];
view.shown.add('local/r');
view.machines = [{name: 'remote', state: 'needs_login'}];
for (const width of [268, 160, 76]) {
  state.width = width;
  activate('quiet');
  assert.deepEqual(visibleIds(), ['local', 'quiet']);
  assert.equal(view.activeAt, 1);
  assert.equal(state.scroll.at(-1), 1);
  assert(!text(render()).join(' ').includes('hc machine login'));
  assert(!find(render(), 'machine-local'));
  trigger(headerPlus(), 'on_click');
  assert.deepEqual(state.runs.pop(), ['space.new', {machine: ''}]);
  const stale = headerPlus();
  activate('local/r');
  trigger(stale, 'on_click');
  assert.deepEqual(state.runs, [], 'a stale + cannot create on the previous host');
  assert.deepEqual(visibleIds(), ['local/r']);
  assert.equal(view.activeAt, 0);
  if (width < 160) {
    assert.deepEqual(text(row('local/r')), ['4', '·']);
    trigger(row('local/r'), 'on_click');
    assert.deepEqual(state.runs.pop(), ['space.select', {id: 'local/r'}]);
  }
  trigger(headerPlus(), 'on_click');
  assert.deepEqual(state.runs.pop(), ['space.new', {machine: 'local'}]);
  activate(null);
  assert.deepEqual(visibleIds(), []);
  assert.equal(view.activeAt, -1);
  assert(!headerPlus());
  if (width >= 160) assert(text(render()).includes('Select a machine'));
  activate('remote/project');
  const machine = state.machines.splice(1, 1)[0];
  assert.deepEqual(visibleIds(), []);
  assert(!headerPlus());
  state.machines.splice(1, 0, machine);
  for (const layout of ['loading', 'unavailable']) {
    machine.layout = layout;
    assert.deepEqual(visibleIds(), []);
    assert(!headerPlus());
    const info = [...text(render()), ...tooltips(render())].join(' ');
    assert.match(info, layout === 'loading' ? /Loading/ : /unavailable/);
  }
  if (width >= 160) assert(text(render()).includes('hc machine login remote'));
  machine.layout = 'ready';
}
state.width = 268;
state.machines[1].layout = 'unavailable';
view.machines = [{name:'remote', state:'unreachable', why:'a different core answers there ("replacement")'}];
const connect = find(render(), 'machine-connect-remote');
assert(connect);
state.machines[1].layout = 'ready';
view.shown.delete(remote.id);
assert(!find(render(), 'machine-connect-remote'), 'pending Git cannot offer to remove a ready host');
trigger(connect, 'on_click', undefined, {spawn() { assert.fail('stale Connect must not remove a ready host'); }});
state.machines[1].layout = 'unavailable';
activate('local');
trigger(connect, 'on_click', undefined, {spawn() { assert.fail('cannot reconnect after switching machines'); }});
activate('remote/project');
state.hc = ([, action]) => {
  if (action === 'rm') {
    activate('local'); // Removing the host also lost its active Space.
    return {code: 0};
  }
  return {code: 1, stderr: 'Connection failed'};
};
let repair;
const cx = { notify() {}, spawn(fn) { repair = fn(cx); } };
trigger(connect, 'on_click', undefined, cx);
await repair;
assert(view.reconnecting.remote.removed);
assert(!find(render(), 'machine-connect-remote'));
assert.match(state.notification?.title ?? '', /remote/, 'failed re-add is reported outside the scoped list');
assert.deepEqual(state.notification.action, {name: 'app.settings', args: {section: 'machines'}});
view.reconnecting = {};
view.machines = [];
state.machines[1].layout = 'ready';
activate('remote/project');
trigger(headerPlus(), 'on_click');
assert.deepEqual(state.runs.pop(), ['space.new', {machine: 'remote'}]);
view.shown.delete(remote.id);
assert.deepEqual(visibleIds(), []);
assert.match(text(render()).join(' '), /Loading/);
view.shown.add(remote.id);
activate('local');
view.shown.delete('local');
const git = view.git;
view.git = {};
assert.deepEqual(visibleIds(), ['quiet'], 'scope follows the active Space even before its Git data arrives');
view.git = git;
trigger(row('local'), 'on_mouse_down', 'right');
assert.deepEqual(state.overlay.props.target, {id: 'local'});
function drag(from, to, beforeDrop = () => {}) {
  trigger(row(from), 'on_mouse_down', 'left');
  state.spaceReads = 0;
  const target = row(to);
  assert.equal(state.spaceReads, 1, 'drag redraw reads the global list once, not once per row');
  trigger(target, 'on_mouse_move');
  beforeDrop();
  trigger(target, 'on_mouse_up', 'left');
}
drag('local', 'quiet', () => activate('remote/project'));
assert.deepEqual(state.runs, [], 'host switch cancels a stale drag');
activate('local');
state.spaces = [remote, project, main];
remote.folder = project.folder;
view.git[JSON.stringify(['remote', remote.folder])] = {name:'demo', branch:'remote-only', repo:'remote/demo'};
assert.deepEqual(visibleIds(), ['local','quiet'], 'linked checkout stays ahead of main');
assert(!text(render()).includes('remote-only'));
assert.deepEqual(state.runs, [], 'rendering linked Spaces never writes order');
drag('local', 'quiet');
assert.deepEqual(state.runs.splice(0), [['space.move', {id:'local', index:3}]]);
state.spaces = [remote, main, project];
assert.deepEqual(visibleIds(), ['quiet', 'local']);
assert.deepEqual(state.runs, [], 'host reorder is not reversed');
Object.assign(state, panelSnapshot());
activate('quiet');
state.panes = [{terminal:'t3', pane:'p3', tab:'quiet'}];
Object.assign(state.agents[1], {pane:'p1', pane_name:'Approve migration'});
state.agents[0].title = 'Review results';
state.terminals.push({address:'t6', state:'live', name:'Verify release', program:{agent:true}});
const errorChild = state.terminals.find(t => t.address === 't4');
errorChild.template = 'Check tests';
const listIds = () => render().items.at(-1).items.map(item => item.rowId);
const attention = address => find(render(), `attention-${address}`);
for (const width of [160, 268]) {
  state.width = width;
  assert.deepEqual(listIds(), ['space-local', 'attention-t1', 'attention-t4', 'attention-t3', 'space-quiet', 'attention-t6'], 'attention rows follow counts, blocked first, kept children only under their root');
  assert(text(attention('t6')).includes('Verify release'), 'listed roots retain their terminal names');
  assert.equal(view.activeAt, 4);
  assert.equal(state.scroll.at(-1), 4);
  assertBadges(row('local'), {blocked:'!2', working:'1', idle:'1', done:'✓ 1'});
  for (const [address, mark, label] of [['t1','!','Approve migration'], ['t4','!','Check tests'], ['t3','✓','Review results']]) {
    const button = attention(address);
    assert.equal(button.source, 'Button');
    assert(arg(button,'pl') > arg(row('local'),'px'));
    assert(button.calls.some(([key]) => key === 'justify_start'), 'short and long labels start at the same indent');
    assert(arg(button,'focus'));
    assert(!button.calls.some(([method]) => method.startsWith('on_mouse_')));
    for (const value of [mark, address, label]) assert(text(button).includes(value));
    for (const value of [address, label]) assert(arg(button,'accessibility_label').includes(value) && tooltips(button)[0].includes(value));
    assert(descendants(button).some(n => n.items.includes(label) && n.calls.some(([key]) => key === 'truncate')));
  }
}
state.width = 159;
assert.deepEqual(visibleIds(), ['local','quiet']);
assert.deepEqual(text(row('quiet')), ['2','·']);
assert(!attention('t1') && !attention('t3'));
state.width = 268;
function clickAttention(address, expected) {
  trigger(attention(address), 'on_click');
  assert.deepEqual(state.runs.splice(0), [expected]);
}
clickAttention('t1', ['pane.focus', {pane:'p1'}]);
clickAttention('t4', ['terminal.peek', {terminal:'t4'}]);
state.panes.push({terminal:'t4', pane:'p4'});
clickAttention('t4', ['pane.focus', {pane:'p4'}]);
clickAttention('t3', ['pane.focus', {pane:'p3'}]);
assert(attention('t3'), 'click is not acknowledgement');
state.agents[0].status = 'idle';
assert(!attention('t3'), 'native seen state wins over raw done');
assertBadges(row('local'), {blocked:'!2', working:'1', idle:'2'});
assert.equal(state.scroll.at(-1), 3);
errorChild.status = 'working';
assert(!attention('t4'));
assert.equal(state.scroll.at(-1), 2);
drag('local', 'quiet');
assert.deepEqual(state.runs.splice(0), [['space.move',{id:'local', index:2}]]);
activate('remote/project');
state.agents.at(-1).status = 'blocked';
assert.deepEqual(listIds(), ['space-remote/project','attention-remote/t1']);
assert(text(attention('remote/t1')).includes('remote/t1'));
clickAttention('remote/t1', ['pane.focus', {terminal:'remote/t1'}]);
console.log('PASS: scoped peer Spaces preserve host order, controls, counts and native agent attention');
