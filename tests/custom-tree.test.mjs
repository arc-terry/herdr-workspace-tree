// Exercise the real render() with a small Herdr snapshot, without changing live sessions.
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import { panelSnapshot, assertBadges, assertWrapped, avatarFill, nodes, arg } from './panel-status.mjs';

const state = {
  spaces: [
    { id: 's', name: 'project', active: true, tabs: [{ id: 'a', name: 'Build', active: true }, { id: 'b', name: 'Empty tab' }] },
    { id: 'other', name: 'other project', tabs: [{ id: 'other-tab', name: 'Build', active: true }] },
    { id: 'empty', name: 'Empty space', tabs: [] },
  ],
  shellCwd: '/work/scripts',
  windowsCwd: 'C:\\work\\feature one\\',
  machines: [{ name: null, layout: 'ready' }, { name: 'remote', layout: 'ready' }],
  narrow: false,
  shared: {},
  storage: {},
  runs: [],
  focused: null,
  agentRecords: null,
  terminalRecords: null,
};
const scroll = { items: [], scroll_to_item(index) { this.items.push(index); } };
const host = {
  spaces: () => state.spaces,
  machines: () => state.machines,
  agents: () => state.agentRecords ?? ['t1', 't2'].map(address => ({ address, space: 's', tab: 'a', pinned: address === 't2', program: { agent: true, name: 'Pi' } })),
  terminals: () => state.terminalRecords ?? [
    { address: 't1', state: 'live', program: { agent: true, name: 'Pi' } },
    { address: 't2', state: 'live', parent: 't1', foreground: { cwd: '/work/review' }, program: { agent: true, name: 'Pi' } },
    { address: 't3', state: 'live', status: 'idle', parent: 't1', foreground: { cwd: '/old' }, program: { agent: false, name: 'zsh' } },
    { address: 't4', state: 'live', cwd: '/launch', foreground: { cwd: state.windowsCwd }, program: { agent: false, name: 'zsh' } },
    { address: 'remote/t4', state: 'live', program: { agent: false, name: 'zsh' } },
  ],
  panes: () => [{ terminal: 't1', tab: 'a', cwd: '/work/project' }, { terminal: 't3', tab: 'a', cwd: state.shellCwd }],
  shared: key => state.shared[key], focused: () => state.focused, layout: () => ({ id: 'sidebar', size: { px: state.narrow ? 76 : state.width ?? 268 } }), props: () => state.props, theme: () => ({ selected: 'selected', working: 'working', accent: 'accent', ansi2: '#228855', foreground: 'foreground', done: 'done' }),
  setAgentOrder() {}, run(...args) { state.runs.push(args); }, setShared(key, value) { state.shared[key] = value; }, openOverlay(spec) { state.popup = spec; }, closeOverlay(id) { state.closed = id; }, window() {},
};
function element(source) {
  const node = { source, items: [], calls: [], onClick: null, onSizeChange: null };
  return new Proxy(node, { get(target, key, el) {
    if (key in target) return target[key];
    return (...args) => {
      node.calls.push([key, args]);
      if (key === 'id') node.rowId = args[0];
      if (key === 'child') node.items.push(args[0]);
      if (key === 'children') node.items.push(...args[0]);
      if (key === 'on_click') node.onClick = args[0];
      if (key === 'on_size_change') node.onSizeChange = args[0];
      if (key === 'when' && args[0]) args[1](el);
      return el;
    };
  } });
}
globalThis.fixture = { ...host, View: class {}, div: element, image: element, svg: element, v_flex: element, h_flex: element, Button: { new: id => element().id(id) }, ScrollHandle: { new: () => scroll } };
const exportsFor = { herdr: Object.keys(host), 'gpui-kit': ['View','div','image','svg'], 'gpui-base': ['v_flex','h_flex','Button','ScrollHandle'] };
registerHooks({ resolve(name, context, next) {
  if (!(name in exportsFor)) return next(name, context);
  return { shortCircuit: true, url: 'data:text/javascript,' + encodeURIComponent(`export const {${exportsFor[name]}} = globalThis.fixture;`) };
} });
const { default: Agents } = await import('../mods/customer-agents/main.js');
const view = new Agents();
Object.assign(view, { folded: new Set(), changed: {}, pendingPins: [], scroll });
globalThis.localStorage = {
  getItem(key) { return state.storage[key] ?? null; },
  setItem(key, value) { state.storage[key] = String(value); },
  removeItem(key) { delete state.storage[key]; },
};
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
const spinner = (node) => node && typeof node === 'object' && (node.source === 'mods/workspace-chrome/spinner.svg' ? node : node.items.map(spinner).find(Boolean));
const hasSpinner = (node) => Boolean(spinner(node));
const styledText = (node, value) => {
  if (!node || typeof node !== 'object') return;
  if (node.items.includes(value)) return node;
  return node.items.map(child => styledText(child, value)).find(Boolean);
};
const assertAccentAddress = (node, address) => {
  const label = styledText(node, address);
  assert(label?.calls.some(([name]) => name === 'font_bold'), `${address} is bold`);
  assert(label.calls.some(([name, args]) => name === 'text_color' && args[0] === 'accent'), `${address} uses the theme accent`);
};
const render = () => view.render();
const ids = () => list(render()).items.map(el => el.rowId);
const click = (node) => {
  const event = { stopped: false };
  node.onClick?.(null, { stop_propagation() { event.stopped = true; }, notify() {} });
  return event;
};
assert.deepEqual(ids(), ['sp-s', 'tab-a', 'ag-t1', 'sub-t2', 'sub-t3', 'tab-b', 'sp-other', 'sp-empty', 'other-terminals', 'unassigned-other-terminals', 'sub-t4'], 'an unassigned remote shell never appears in the local Forest');
for (const id of ['other-terminals', 'unassigned-other-terminals']) assertBadges(find(render(), id), {});
assert(!view.folded.has('sp-s') && !view.folded.has('tab-a'), 'initial Forest shows the selected space and active tab');
assert(view.folded.has('sp-other'), 'initial Forest collapses non-active spaces');
scroll.items.length = 0;
state.focused = { terminal: 't3' };
render();
assert.deepEqual(scroll.items, [4], 'focus reveals the exact direct-terminal row');
scroll.items.length = 0;
state.focused = { terminal: 't2' };
render();
assert.deepEqual(scroll.items, [3], 'focus distinguishes terminals in the same tab');
scroll.items.length = 0;
const focusedList = list(render());
focusedList.onSizeChange?.(null, { notify() {} });
assert.deepEqual(scroll.items, [3], 'resize replays the focused row rather than the active heading');
scroll.items.length = 0;
render();
assert.deepEqual(scroll.items, [], 'passive repeated render does not scroll');
state.focused = null;
render();
state.focused = { terminal: 't2' };
render();
assert.deepEqual(scroll.items, [3], 'focus leave and return re-reveals the terminal');
view.folded.add('t1');
state.focused = { terminal: 't3' };
click(find(render(), 'fold-tab-a'));
scroll.items.length = 0;
state.focused = { terminal: 't2' };
render();
assert(!view.folded.has('tab-a'), 'focus opens the containing tab');
assert(!view.folded.has('t1'), 'focus opens a folded parent-agent row');
assert.deepEqual(scroll.items, [3], 'focused child remains at its exact row after unfolding');
click(find(render(), 'fold-t1'));
scroll.items.length = 0;
const foldedList = list(render());
assert(!foldedList.items.some(row => row.rowId === 'sub-t2'), 'manual fold hides the focused child');
foldedList.onSizeChange(null, { notify() {} });
assert.deepEqual(scroll.items, [], 'resize does not scroll to an unrelated row when the focused child is folded');
assert(!find(render(), 'sub-t2'), 'passive renders respect the manual fold');
click(find(render(), 'fold-t1'));
state.focused = null;
state.shared['forest.mode'] = 'space';
state.storage['forest.mode'] = 'space';
state.focused = { terminal: 't4' };
scroll.items.length = 0;
render();
assert.deepEqual(scroll.items, [], 'a focused row hidden by Space mode does not scroll another row');
state.shared['forest.mode'] = 'machine';
state.storage['forest.mode'] = 'machine';
render();
assert.deepEqual(scroll.items, [10], 'a hidden focused row scrolls when it becomes visible again');
state.shared['forest.mode'] = 'space';
render();
scroll.items.length = 0;
state.shared['forest.mode'] = 'machine';
render();
assert.deepEqual(scroll.items, [10], 'returning to Machine mode reveals the same focused terminal again');
state.narrow = true;
scroll.items.length = 0;
state.focused = { terminal: 't1' };
render();
assert.deepEqual(scroll.items, [1], 'compact rail scrolls only to a matching focused row');
state.focused = { terminal: 't4' };
scroll.items.length = 0;
render();
assert.deepEqual(scroll.items, [], 'compact rail does not scroll for a non-rendered shell row');
state.narrow = false;
state.focused = null;
assert.deepEqual(text(list(render())).filter(value => /^t[1-4]$/.test(value)).sort(), ['t1', 't2', 't3', 't4']);
assertAccentAddress(find(render(), 'ag-t1'), 't1');
assertAccentAddress(find(render(), 'sub-t2'), 't2');
assertAccentAddress(find(render(), 'sub-t4'), 't4');
const rowLabels = () => ['ag-t1', 'sub-t2', 'sub-t3', 'sub-t4'].map(id => text(find(render(), id))[0]);
assert.deepEqual(rowLabels(), ['Pi · project', 'Pi · review', 'zsh · scripts', 'zsh · feature one']);
assert(text(find(render(), 'sub-t3')).includes('<1m'), 'ordinary shell rows show the same first-minute elapsed suffix as agents');
state.shellCwd = '/work/tests/';
assert.deepEqual(rowLabels(), ['Pi · project', 'Pi · review', 'zsh · tests', 'zsh · feature one']);
state.shellCwd = '/';
state.windowsCwd = 'C:\\';
assert.deepEqual(rowLabels().slice(2), ['zsh · /', 'zsh · C:\\']);
state.windowsCwd = null;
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
assertAccentAddress(find(render(), 'ag-t1'), 't1');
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
assert.deepEqual(text(list(render())), ['Select a Space'], 'no selected space must not imply this computer');

state.spaces = [
  { id: 's', name: 'project', active: true, status: 'blocked', tabs: [{ id: 'a', name: 'Build', active: true }] },
  { id: 'remote/s', machine: 'remote', name: 'remote project', status: 'blocked', tabs: [{ id: 'remote/a', name: 'Build', active: true }] },
];
state.agentRecords = [
  { address: 't1', space: 's', tab: 'a', status: 'blocked', program: { agent: true, name: 'Pi' } },
  { address: 't2', space: 's', tab: 'a', status: 'done', program: { agent: true, name: 'Pi' } },
  { address: 't4', space: 's', tab: 'a', status: 'blocked', program: { agent: true, name: 'Pi' } },
  { address: 't5', space: 's', tab: 'a', status: 'working', program: { agent: true, name: 'Pi' } },
  { address: 't6', space: 's', tab: 'a', status: 'working', program: { agent: true, name: 'Pi' } },
  { address: 'remote/t7', space: 'remote/s', tab: 'remote/a', status: 'working', program: { agent: true, name: 'Pi' } },
];
state.terminalRecords = [
  { address: 't1', state: 'live', program: { agent: true, name: 'Pi' } },
  { address: 't2', state: 'live', status: 'done', parent: 't1', program: { agent: true, name: 'Pi' } },
  { address: 't3', state: 'live', status: 'working', parent: 't1', program: { agent: true, name: 'Pi' } },
  { address: 't8', state: 'live', status: 'done', parent: 't1', program: { agent: true, name: 'Pi' } },
  { address: 't4', state: 'live', program: { agent: true, name: 'Pi' } },
  { address: 't5', state: 'live', program: { agent: true, name: 'Pi' } },
  { address: 't6', state: 'live', program: { agent: true, name: 'Pi' } },
  { address: 'remote/t7', state: 'live', program: { agent: true, name: 'Pi' } },
  { address: 'remote/t8', state: 'live', status: 'error', parent: 'remote/t7', program: { agent: true } },
  { address: 'remote/t9', state: 'live', labels: { 'herdr.tab': 'a', 'herdr.space': 's' }, program: { agent: false } },
  { address: 'remote/t10', state: 'live', program: { agent: false } },
  { address: 'remote2/t7', state: 'live', status: 'working', parent: 'remote/t7', program: { agent: true } },
];
const heading = id => find(render(), `sp-${id}`);
view.folded.clear();
assertBadges(heading('s'), {blocked: '!2', working: '3', idle: '1', done: '✓ Finished 1'});
assert.equal(avatarFill(heading('s'), 'P'), '#22a99a');
assert(!nodes(heading('s')).some(n => arg(n, 'size') === 6), 'no second completion dot');
assert(nodes(find(render(), 'sub-t2')).some(n => arg(n, 'bg') === 'done'), 'individual agent still has a done dot');
assertBadges(find(render(), 'tab-a'), {});
assert(hasSpinner(find(render(), 'sp-s')), 'the working count stays beside the Forest heading spinner');
assert(spinner(find(render(), 'sp-s')).calls.some(([name, args]) => name === 'text_color' && args[0] === 'working'), 'the heading spinner keeps its working color');
assert(!hasSpinner(find(render(), 'tab-a')), 'status counts are shown on the space heading, not its tab');
assert(!find(render(), 'sp-remote/s'), 'no heading or counts from another machine');
view.folded.add('sp-s');
assertBadges(heading('s'), {blocked: '!2', working: '3', idle: '1', done: '✓ Finished 1'});
state.narrow = true;
assert.equal(find(render(), 'sp-s'), undefined, 'compact Forest continues to omit space headings');
assert(!ids().includes('ag-remote/t7'), 'compact rail excludes remote agents while local is selected');
state.spaces[0].active = false;
state.spaces[1].active = true;
assert.deepEqual(ids(), ['ag-remote/t7'], 'compact rail follows the selected machine');
state.narrow = false;
const remoteRows = ids();
assertBadges(heading('remote/s'), {blocked: '!1', working: '1'});
assert.deepEqual(remoteRows.slice(0, 5), ['sp-remote/s', 'tab-remote/a', 'ag-remote/t7', 'sub-remote/t8', 'sub-remote/t9'], 'bare remote shell labels resolve within their own machine');
assert(remoteRows.includes('sub-remote/t10'), 'a same-machine unassigned shell remains reachable');
assert(!remoteRows.includes('sp-s') && !remoteRows.includes('sub-remote2/t7'));
click(find(render(), 'fold-remote/t7'));
state.spaces[1].active = false;
state.spaces[0].active = true;
render();
state.spaces[0].active = false;
state.spaces[1].active = true;
assert(!ids().includes('sub-remote/t8'), 'returning to a machine preserves manual agent folds');

view.folded.clear();
state.runs.length = 0;
click(find(render(), 'forest-mode'));
state.props = { ...state.popup.props, overlay: 'space-popup' };
assert.deepEqual(text(render()), [
  '✓ Machine', 'Follows selected Space · remote',
  'Space', 'Follows selected Space · remote project',
], 'Machine remains the initial Forest mode alongside Space');
const popupFocus = { calls: 0, focus() { this.calls++; } };
const modePopup = new Agents();
modePopup.init(null, { focus_handle: () => popupFocus });
const popupMenu = modePopup.render();
const trackedFocus = node => node.calls.find(([name]) => name === 'track_focus')?.[1][0];
assert.equal(popupFocus.calls, 1, 'the Mode popup initializes focus');
assert.equal(trackedFocus(find(popupMenu, 'mode-machine')), popupFocus, 'the checked mode receives popup focus');
assert.equal(trackedFocus(find(popupMenu, 'mode-space')), undefined, 'the unchecked mode keeps its keyed focus');
click(find(render(), 'mode-space'));
assert.equal(state.storage['forest.mode'], 'space', 'selecting Space persists the mode');
assert.equal(state.shared['forest.mode'], 'space', 'selecting Space updates the open Forest');
assert.equal(state.closed, 'space-popup');
state.props = null;
assert(text(render()).includes('Forest · remote project'), 'Space mode names the selected Space in the Forest heading');
assert(!ids().includes('sp-s') && !ids().includes('sub-remote/t10'), 'Space mode excludes other Spaces and unassigned same-machine shells');
assert(ids().includes('ag-remote/t7') && ids().includes('sub-remote/t8') && ids().includes('sub-remote/t9'), 'Space mode keeps its agents, descendants, and qualified labelled shell');
assertBadges(heading('remote/s'), {blocked: '!1', working: '1'});
state.narrow = true;
assert.deepEqual(ids(), ['ag-remote/t7'], 'the compact rail keeps only agents from the selected Space');
state.narrow = false;
state.spaces[0].active = true;
state.spaces[1].active = false;
assert(text(render()).includes('Forest · project'), 'Space mode follows the newly selected native Space');
assert(!ids().includes('sp-remote/s'), 'Space mode retains remote-ID isolation after selection changes');
state.runs.length = 0;
click(find(render(), 'tab-a'));
assert.deepEqual(state.runs, [['tab.select', { id: 'a' }]], 'Space-mode tab headings keep native ID navigation');

state.shared = {};
state.storage['forest.mode'] = 'space';
const restoredSpaceMode = new Agents();
restoredSpaceMode.init(null, { timer: { every() {} } });
assert(text(restoredSpaceMode.render()).includes('Forest · project'), 'Space mode survives a new view after restart');
state.storage['forest.mode'] = 'invalid';
const defaultMode = new Agents();
defaultMode.init(null, { timer: { every() {} } });
assert(text(defaultMode.render()).includes('Forest · This computer'), 'missing or invalid stored modes fall back to Machine');

state.shared = { 'forest.mode': 'machine' };
state.storage['forest.mode'] = 'machine';
state.spaces[0].active = false;
state.spaces[1].active = true;
for (const [layout, message] of [['loading', 'Loading remote…'], ['unavailable', 'remote unavailable']]) {
  state.machines[1].layout = layout;
  assert.deepEqual(text(list(render())), [message], 'unready machines hide even stale host rows');
}
state.machines[1].layout = 'ready';
state.agentRecords = [];
state.terminalRecords = [];
assert.deepEqual(ids(), ['sp-remote/s', 'tab-remote/a'], 'a ready but empty machine retains its real space and tab');
assert.equal(find(render(), 'new-space'), undefined);
assert(text(render()).includes('Forest · remote'));
assert(text(find(render(), 'forest-mode')).includes('Mode ▾'), 'Forest offers Mode in place of New space');
state.runs.length = 0;
click(find(render(), 'forest-mode'));
assert.equal(state.popup.kind, 'popup');
assert.equal(state.popup.mod, 'customer-agents');
state.props = { ...state.popup.props, overlay: 'test-popup' };
assert.deepEqual(text(render()), ['✓ Machine', 'Follows selected Space · remote', 'Space', 'Follows selected Space · remote project'], 'the menu offers Machine and Space, not a machine picker');
state.spaces[0].active = true;
state.spaces[1].active = false;
assert.deepEqual(text(render()), ['✓ Machine', 'Follows selected Space · This computer', 'Space', 'Follows selected Space · project']);
click(find(render(), 'mode-machine'));
assert.equal(state.closed, 'test-popup');
assert.deepEqual(state.runs, [], 'choosing the active mode does not navigate or create a space');
state.props = null;
state.narrow = true;
assert.equal(find(render(), 'forest-mode'), undefined, 'no menu control in the compact rail');
state.narrow = false;
const snapshot = panelSnapshot();
Object.assign(state, { spaces: snapshot.spaces, agentRecords: snapshot.agents, terminalRecords: snapshot.terminals, focused: null });
state.shared['space.colors'] = {local: '#345678'};
assertBadges(heading('local'), {blocked: '!2', working: '1', idle: '1', done: '✓ Finished 1'});
state.width = 160;
assertWrapped(heading('local'), {blocked: '!2', working: '1', idle: '1', done: '✓ Finished 1'});
assert(click(find(render(), 'fold-sp-local')).stopped);
assertWrapped(heading('local'), {blocked: '!2', working: '1', idle: '1', done: '✓ Finished 1'});
assert.equal(avatarFill(heading('local'), '🧑‍💻'), '#345678');
assert.deepEqual(state.runs, []);
assertBadges(heading('quiet'), {done: '✓ Finished 1'});
click(heading('quiet'));
assert.deepEqual(state.runs, [['space.select', {id: 'quiet'}]]);
state.shared['forest.mode'] = 'space';
state.spaces[0].active = false;
state.spaces[1].active = true;
assertBadges(heading('quiet'), {done: '✓ Finished 1'});
state.agentRecords[0].status = 'idle';
assertBadges(heading('quiet'), {done: '✓ Finished 1'});
state.spaces[1].active = false;
state.spaces[0].active = true;
assertBadges(heading('local'), {blocked: '!2', working: '1', idle: '2'});
state.spaces[0].active = false;
state.spaces[2].active = true;
assertBadges(heading('remote/project'), {working: '1'});
console.log('PASS: Forest preserves machine and Space scoped navigation and counts');
