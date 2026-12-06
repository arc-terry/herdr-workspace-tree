// Exercise the real render() with a small Herdr snapshot, without changing live sessions.
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';

const state = {
  spaces: [
    { id: 's', name: 'project', active: true, tabs: [{ id: 'a', name: 'Build', active: true }, { id: 'b', name: 'Empty tab' }] },
    { id: 'other', name: 'other project', tabs: [{ id: 'other-tab', name: 'Build', active: true }] },
    { id: 'empty', name: 'Empty space', tabs: [] },
  ],
  shellCwd: '/work/scripts',
  remoteCwd: 'C:\\work\\feature one\\',
  narrow: false,
  shared: 'priority',
  runs: [],
  agentRecords: null,
  terminalRecords: null,
};
const scroll = { items: [], scroll_to_item(index) { this.items.push(index); } };
const host = {
  spaces: () => state.spaces,
  agents: () => state.agentRecords ?? ['t1', 't2'].map(address => ({ address, space: 's', tab: 'a', pinned: address === 't2', program: { agent: true, name: 'Pi' } })),
  terminals: () => state.terminalRecords ?? [
    { address: 't1', state: 'live', program: { agent: true, name: 'Pi' } },
    { address: 't2', state: 'live', parent: 't1', foreground: { cwd: '/work/review' }, program: { agent: true, name: 'Pi' } },
    { address: 't3', state: 'live', status: 'idle', parent: 't1', foreground: { cwd: '/old' }, program: { agent: false, name: 'zsh' } },
    { address: 'remote/t4', state: 'live', cwd: '/launch', foreground: { cwd: state.remoteCwd }, program: { agent: false, name: 'zsh' } },
  ],
  panes: () => [{ terminal: 't1', tab: 'a', cwd: '/work/project' }, { terminal: 't3', tab: 'a', cwd: state.shellCwd }],
  shared: () => state.shared, focused: () => null, layout: () => state.narrow ? { id: 'sidebar', size: { px: 76 } } : null, props: () => null, theme: () => ({ selected: 'selected' }),
  setAgentOrder() {}, run(...args) { state.runs.push(args); }, setShared() {}, openOverlay() {}, closeOverlay() {}, window() {},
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
globalThis.fixture = { ...host, View: class {}, div: element, image: element, svg: element, v_flex: element, h_flex: element, ScrollHandle: { new: () => scroll } };
const exportsFor = { herdr: Object.keys(host), 'gpui-kit': ['View','div','image','svg'], 'gpui-base': ['v_flex','h_flex','ScrollHandle'] };
registerHooks({ resolve(name, context, next) {
  if (!(name in exportsFor)) return next(name, context);
  return { shortCircuit: true, url: 'data:text/javascript,' + encodeURIComponent(`export const {${exportsFor[name]}} = globalThis.fixture;`) };
} });
const { default: Agents } = await import('../mods/customer-agents/main.js');
const view = new Agents();
Object.assign(view, { folded: new Set(), changed: {}, pendingPins: [], scroll });
globalThis.localStorage = { setItem() {} };
function list(node) {
  if (!node || typeof node !== 'object') return;
  if (node.rowId === 'ag-list') return node;
  return node.items.map(list).find(Boolean);
}
function find(node, rowId) {
  if (!node || typeof node !== 'object') return;
  if (node.rowId === rowId) return node;
  return node.items.map(child => find(child, rowId)).find(Boolean);
}
const text = (node) => typeof node === 'string' ? [node] : node?.items?.flatMap(text) ?? [];
const hasSpinner = (node) => Boolean(node && typeof node === 'object' && (node.source === 'mods/workspace-chrome/spinner.svg' || node.items.some(hasSpinner)));
const render = () => view.render();
const ids = () => list(render()).items.map(el => el.rowId);
const click = (node) => {
  const event = { stopped: false };
  node.onClick?.(null, { stop_propagation() { event.stopped = true; }, notify() {} });
  return event;
};
assert.deepEqual(ids(), ['sp-s', 'tab-a', 'ag-t1', 'sub-t2', 'sub-t3', 'tab-b', 'sp-other', 'sp-empty', 'other-terminals', 'unassigned-other-terminals', 'sub-remote/t4']);
assert(!view.folded.has('sp-s') && !view.folded.has('tab-a'), 'initial Forest shows the selected space and active tab');
assert(view.folded.has('sp-other'), 'initial Forest collapses non-active spaces');
assert.deepEqual(text(list(render())).filter(value => /^(?:t1|t2|t3|remote\/t4)$/.test(value)).sort(), ['remote/t4', 't1', 't2', 't3']);
const rowLabels = () => ['ag-t1', 'sub-t2', 'sub-t3', 'sub-remote/t4'].map(id => text(find(render(), id))[0]);
assert.deepEqual(rowLabels(), ['Pi · project', 'Pi · review', 'zsh · scripts', 'zsh · feature one']);
assert(text(find(render(), 'sub-t3')).includes('<1m'), 'ordinary shell rows show the same first-minute elapsed suffix as agents');
state.shellCwd = '/work/tests/';
assert.deepEqual(rowLabels(), ['Pi · project', 'Pi · review', 'zsh · tests', 'zsh · feature one']);
state.shellCwd = '/';
state.remoteCwd = 'C:\\';
assert.deepEqual(rowLabels().slice(2), ['zsh · /', 'zsh · C:\\']);
state.remoteCwd = null;
assert.equal(rowLabels()[3], 'zsh');
render();
scroll.items.length = 0;
view.folded.add('sp-other');
view.folded.add('tab-other-tab');
state.spaces = state.spaces.map(space => ({ ...space, active: space.id === 'other', tabs: space.tabs.map(tab => ({ ...tab, active: tab.id === 'other-tab' })) }));
render();
assert(!view.folded.has('sp-other') && !view.folded.has('tab-other-tab'), 'the newly active space and tab path are unfolded');
assert(view.folded.has('sp-s') && view.folded.has('sp-empty'), 'all other Forest space branches collapse');
assert.deepEqual(scroll.items, [2], 'Forest reveals the newly active tab header');
view.folded.add('sp-other');
view.folded.add('tab-other-tab');
render();
assert(view.folded.has('sp-other') && view.folded.has('tab-other-tab'), 'manual folds remain until the active selection changes');
state.spaces = [...state.spaces, { id: 'new', name: 'loading space', tabs: [] }];
render();
assert(view.folded.has('sp-new'), 'a newly loaded non-active space starts collapsed');
assert(view.folded.has('sp-other') && view.folded.has('tab-other-tab'), 'loading a space does not reopen manual folds');
state.spaces = state.spaces.filter(space => space.id !== 'new');
scroll.items.length = 0;
view.folded.add('sp-empty');
state.spaces = state.spaces.map(space => ({ ...space, active: space.id === 'empty', tabs: space.tabs.map(tab => ({ ...tab, active: false })) }));
render();
assert(!view.folded.has('sp-empty'), 'the active empty space is unfolded');
assert.deepEqual(scroll.items, [2], 'Forest reveals the active space header when no active tab exists');
state.spaces = state.spaces.map(space => ({ ...space, active: space.id === 's', tabs: space.tabs.map(tab => ({ ...tab, active: tab.id === 'a' })) }));
render();
const spacesBeforeLoading = state.spaces;
state.spaces = [];
render();
scroll.items.length = 0;
view.folded.add('sp-s');
view.folded.add('tab-a');
state.spaces = spacesBeforeLoading;
render();
assert(!view.folded.has('sp-s') && !view.folded.has('tab-a'), 'a reappearing active path is revealed after a loading snapshot');
assert.deepEqual(scroll.items, [1], 'Forest defers the active-tab reveal until its space returns');
state.narrow = true;
assert.deepEqual(text(find(render(), 'ag-t1')), ['t1']);
state.narrow = false;
click(find(render(), 'fold-t1'));
assert(!ids().includes('sub-t2'));
assert(ids().includes('sub-t3'));
click(find(render(), 'fold-t1'));
assert(ids().includes('sub-t2'));
assert.match(text(render()).join(' '), /Forest/);
assert.equal(find(render(), 'ag-sort'), undefined);
assert.equal(find(render(), 'fold-tab-b'), undefined);
assert(find(render(), 'tab-a').calls.some(([name, args]) => name === 'bg' && args[0] === 'selected'));
assert.equal(find(render(), 'tab-other-tab'), undefined, 'accordion hides the inactive space tab');
state.runs.length = 0;
click(find(render(), 'sp-other'));
assert.deepEqual(state.runs, [['space.select', { id: 'other' }]]);
assert(view.folded.has('sp-other'), 'Forest waits for the host active-space update before opening the clicked branch');
view.folded.delete('sp-other');
view.folded.delete('tab-other-tab');
render();
state.runs.length = 0;
click(find(render(), 'tab-other-tab'));
assert.deepEqual(state.runs, [['space.select', { id: 'other' }], ['tab.select', { id: 'other-tab' }]]);
assert(!view.folded.has('tab-other-tab'));
state.runs.length = 0;
const foldEvent = click(find(render(), 'fold-tab-a'));
assert(foldEvent.stopped);
assert(view.folded.has('tab-a'));
assert.deepEqual(state.runs, []);
state.spaces = [];
state.runs.length = 0;
click(find(render(), 'new-space'));
assert.deepEqual(state.runs, [['space.new']]);

state.spaces = [
  { id: 's', name: 'project', active: true, status: 'blocked', tabs: [{ id: 'a', name: 'Build', active: true }] },
  { id: 'remote/s', name: 'remote project', status: 'blocked', tabs: [{ id: 'remote/a', name: 'Build' }] },
];
state.agentRecords = [{ address: 't1', space: 's', tab: 'a', status: 'working', program: { agent: true, name: 'Pi' } }];
state.terminalRecords = [
  { address: 't1', state: 'live', program: { agent: true, name: 'Pi' } },
  { address: 't2', state: 'live', status: 'idle', parent: 't1', program: { agent: true, name: 'Pi' } },
];
view.folded.clear();
assert(hasSpinner(find(render(), 'sp-s')), 'a working root marks its Forest space heading');
assert(!hasSpinner(find(render(), 'tab-a')), 'working presence is shown on the space heading, not its tab');
state.agentRecords[0].status = 'blocked';
state.terminalRecords[1].status = 'working';
assert(hasSpinner(find(render(), 'sp-s')), 'a pane-less working child marks its blocked root agent space');
state.terminalRecords[1].status = 'idle';
assert(!hasSpinner(find(render(), 'sp-s')), 'a blocked aggregate without a working agent does not mark a space');
state.agentRecords[0].status = 'working';
view.folded.add('sp-s');
assert(hasSpinner(find(render(), 'sp-s')), 'a folded space heading retains its working spinner');
view.folded.delete('sp-s');
state.agentRecords = [
  { address: 't1', space: 's', tab: 'a', status: 'blocked', program: { agent: true, name: 'Pi' } },
  { address: 'remote/t5', space: 'remote/s', tab: 'remote/a', status: 'working', program: { agent: true, name: 'Pi' } },
];
state.terminalRecords.push({ address: 'remote/t5', state: 'live', program: { agent: true, name: 'Pi' } });
assert(!hasSpinner(find(render(), 'sp-s')), 'a local blocked space stays unmarked');
assert(hasSpinner(find(render(), 'sp-remote/s')), 'a working remote agent matches its remote space ID');
state.narrow = true;
assert.equal(find(render(), 'sp-s'), undefined, 'compact Forest continues to omit space headings');
console.log('PASS: Workspace tree navigates by host IDs and folds independently');
