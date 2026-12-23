import assert from 'node:assert/strict';

// Kept grandchild is listed before its ancestor, with a pane in another Space.
export function panelSnapshot() {
  const space = (id, name, machine = null) => ({ id, name, machine, folder: `/${id}`, active: id === 'local', tabs: [{ id, name: 'Build', active: true }] });
  const agent = (address, space, status) => ({ address, space, tab: space, status, program: { agent: true } });
  const child = (address, status, parent = 't1') => ({ address, parent, status, state: 'live', program: { agent: true } });
  return {
    spaces: [space('local', '🧑‍💻 Project'), space('quiet', 'Quiet'), space('remote/project', 'Remote', 'remote')],
    agents: [agent('t3', 'quiet', 'done'), agent('t1', 'local', 'blocked'), agent('t6', 'quiet', 'done'), agent('remote/t1', 'remote/project', 'working')],
    terminals: [
      child('t2', 'working'), child('t3', 'done', 't2'), child('t4', 'error'), child('t5', 'done'),
      { ...child('t7', 'blocked'), state: 'finished' },
      { ...child('t8', 'working'), program: { agent: false }, labels: { 'herdr.space': 'local' } },
      child('remote/t9', 'working'),
    ],
  };
}

export const nodes = node => node && typeof node === 'object' ? [node, ...node.items.flatMap(nodes)] : [];
export const arg = (node, method) => node?.calls.find(([name]) => name === method)?.[1][0];
export const avatarFill = (row, glyph) => arg(nodes(row).find(n => n.items.includes(glyph)), 'bg');

export function assertInline(row, expected) {
  assertBadges(row, expected);
  assert(!nodes(row).some(n => n.calls.some(([key]) => key === 'flex_wrap')), `${row.rowId} compact checkmark fits inline`);
}

export function assertWrapped(row, expected) {
  assertBadges(row, expected);
  assert.equal(arg(row, 'h'), undefined, 'a dense row must grow to fit the badge line');
  const line = row.items.find(n => n.calls?.some(([key]) => key === 'flex_wrap'));
  assert(line, `${row.rowId} keeps counts on a separate, wrappable line`);
  assertBadges(line, expected);
}

export function assertBadges(row, expected) {
  assert(row, 'row is visible');
  const all = nodes(row);
  const markers = all.flatMap(n => n.items.filter(v => typeof v === 'string' && /^(?:!|✓ )?\d+$/.test(v)));
  assert.deepEqual(markers, Object.values(expected), `${row.rowId} visible agent counts`);
  const tips = Object.entries(expected).map(([kind, value]) => {
    const count = value.match(/\d+$/)[0];
    return `${count} ${kind === 'done' ? 'unseen result' : `${kind} agent`}${count === '1' ? '' : 's'}`;
  });
  assert.deepEqual(all.map(n => arg(n, 'tooltip')).filter(t => / (agents?|results?)$/.test(t)), tips);
  assert.deepEqual(all.filter(n => n.source === 'mods/workspace-chrome/spinner.svg').map(n => arg(n, 'spin')), expected.working ? [900] : []);
  assert.equal(all.filter(n => arg(n, 'spin')).length, expected.working ? 1 : 0);
  const rings = all.filter(n => arg(n, 'border') === 1.5);
  assert.equal(rings.length, expected.idle ? 1 : 0);
  assert.equal(arg(rings[0], 'bg'), undefined);
  if (expected.done) {
    const pill = all.find(n => n.items.includes(expected.done));
    assert.match(arg(pill, 'bg'), /^#228855[1-4][a-f0-9]$/i);
    assert.equal(arg(pill, 'text_color'), 'foreground');
    assert(arg(pill, 'rounded') > 0);
    assert.equal(arg(pill, 'accessibility_label'), tips.at(-1));
  }
}
