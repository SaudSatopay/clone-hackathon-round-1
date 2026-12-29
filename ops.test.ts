import test from 'node:test';
import assert from 'node:assert/strict';
import { apply, invert, next, plan, type Op, type State } from './ops.ts';

let seed = 7;
const rnd = (n: number) => (seed = (seed * 1103515245 + 12345) & 0x7fffffff) % n;
const L = ['bills', 'inbox', 'starred', 'unread', 'work'];

test('500 random histories undo to the exact start and redo to the exact end', () => {
  for (let run = 0; run < 500; run++) {
    let s: State = { messages: {}, drafts: {} };
    for (let i = 0; i < 12; i++) {
      s.messages['m' + i] = { id: 'm' + i, threadId: 't' + (i % 5), from: 'a', to: ['b'], subject: 's', body: '', at: i, labels: L.filter(() => rnd(2)) };
    }
    const start = s, log: Op[] = [];
    for (let k = 0; k < 20; k++) {
      const x = rnd(5), y = (x + 1 + rnd(4)) % 5;
      const ops: Op[] = rnd(4)
        ? plan(s, Object.keys(s.messages).filter(() => rnd(3) === 0), [L[x]], [L[y]])
        : [{ kind: 'draft', before: s.drafts.d ?? null, after: { id: 'd', to: [], subject: '', body: 'v' + k, rev: k } }];
      for (const op of ops) { s = apply(s, op); log.push(op); }
    }
    const end = s;
    for (const op of [...log].reverse()) s = apply(s, invert(op));
    assert.deepEqual(s, start);
    for (const op of log) s = apply(s, op);
    assert.deepEqual(s, end);
  }
});

test('archiving a mixed selection and undoing it does not add inbox to mail that never had it', () => {
  const m = (id: string, labels: string[]) => ({ id, threadId: id, from: 'a', to: ['b'], subject: '', body: '', at: 0, labels });
  const s: State = { messages: { a: m('a', ['inbox']), b: m('b', ['work']) }, drafts: {} };
  const ops = plan(s, ['a', 'b'], [], ['inbox']);
  assert.deepEqual(ops, [{ kind: 'label', ids: ['a'], add: [], remove: ['inbox'] }]);
  assert.deepEqual(ops.reduceRight((acc, op) => apply(acc, invert(op)), ops.reduce(apply, s)), s);
});

test('every unsent state can still reach sent or draft, and sent is final', () => {
  const table = next as Record<string, Record<string, string>>;
  const reach = (from: string, seen = new Set<string>()): Set<string> => {
    if (!seen.has(from)) { seen.add(from); Object.values(table[from] ?? {}).forEach(to => reach(to, seen)); }
    return seen;
  };
  for (const s of ['held', 'queued', 'sending', 'failed']) assert(reach(s).has('sent') && reach(s).has('draft'), s);
  assert.deepEqual(next.sent, {});
  assert(!('undo' in next.sending));
});
