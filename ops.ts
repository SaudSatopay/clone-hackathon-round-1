// State model from the Round 1 dossier: messages carry the labels, every change is an
// operation with an inverse, and a send is a small state machine kept in an outbox.
export type Id = string;
export type Message = { id: Id; threadId: Id; from: Id; to: Id[]; subject: string; body: string; at: number; labels: string[] };
export type Draft = { id: Id; threadId?: Id; to: Id[]; subject: string; body: string; rev: number };
export type SendState =
  'held' | 'queued' | 'sending' | 'sent' | 'failed';
export type Outgoing = { id: Id; draft: Draft; state: SendState; dueAt: number; tries: number };

export type Op =
  | { kind: 'label'; ids: Id[];          // message ids
      add: string[]; remove: string[] }
  | { kind: 'draft';
      before: Draft | null; after: Draft | null };

export type State = { messages: Record<Id, Message>; drafts: Record<Id, Draft> };

// Keep only real changes, grouped, so that undo restores each message exactly.
export function plan(s: State, ids: Id[], add: string[], remove: string[]): Op[] {
  const groups = new Map<string, Extract<Op, { kind: 'label' }>>();
  for (const id of ids) {
    const has = new Set(s.messages[id].labels);
    const a = add.filter(l => !has.has(l)), r = remove.filter(l => has.has(l));
    if (!a.length && !r.length) continue;
    const key = JSON.stringify([a, r]);
    const g = groups.get(key) ?? { kind: 'label' as const, ids: [], add: a, remove: r };
    g.ids.push(id);
    groups.set(key, g);
  }
  return [...groups.values()];
}

export function apply(s: State, op: Op): State {
  if (op.kind === 'label') {
    const messages = { ...s.messages };
    for (const id of op.ids) {
      const m = messages[id];
      messages[id] = { ...m, labels: [...m.labels.filter(l => !op.remove.includes(l)), ...op.add].sort() };
    }
    return { ...s, messages };
  }
  const drafts = { ...s.drafts };
  if (op.before) delete drafts[op.before.id];
  if (op.after) drafts[op.after.id] = op.after;
  return { ...s, drafts };
}

export const invert = (op: Op): Op =>
  op.kind === 'label'
    ? { ...op, add: op.remove, remove: op.add }
    : { kind: 'draft', before: op.after, after: op.before };

export const next = {
  held:    { undo: 'draft', due: 'queued' },
  queued:  { undo: 'draft', claim: 'sending' },
  sending: { ok: 'sent', fail: 'failed', lost: 'queued' },
  failed:  { retry: 'queued', undo: 'draft' },
  sent:    {},
} as const satisfies Record<SendState, Partial<Record<string, SendState | 'draft'>>>;
