/* ==========================================================================
   LiQUID platform: state, the clock, and the append-only ledger every app writes to.
   An app defines KEY (its storage key), VENUE (tenant, node, place), STAFF and me(), and adds its own
   event types to EV with Object.assign. The types below are the ones every LiQUID app shares.
   ========================================================================== */

let S = null;
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} };

/* Each demo runs on its own clock: it opens at a set moment and then ticks in real time. */
const now = () => S.clock.sim0 + (Date.now() - S.clock.real0);

/* ---------- event types: object.verb, past tense ----------
   Identity, the door, places and corrections belong to the platform. Each app adds its own groups.
   Each type says who the actor is and what else the event carries. `by` marks an event another service emits. */
const EV = {
  'invitation.issued': { group: 'identity', carries: 'actor (inviter) + place' },
  'invitation.accepted': { group: 'identity', carries: 'actor (new person)' },
  'quid.issued': { group: 'identity', carries: 'actor', by: 'id layer' },
  'person.identified': { group: 'identity', carries: 'actor' },
  'person.merged': { group: 'identity', carries: 'actor', by: 'id layer' },
  'door.entered': { group: 'door', carries: 'actor + place' },
  'door.refused': { group: 'door', carries: 'place' },
  'session.started': { group: 'door', carries: 'actor + place' },
  'session.ended': { group: 'door', carries: 'actor' },
  'place.registered': { group: 'place', carries: 'place', by: 'place service' },
  'event.reversed': { group: 'correction', carries: 'event_id in payload' },
};

/* ---------- ledger: append-only, hash-chained, never edited ----------
   Five identifiers on every event: actor_id (who), place_id (where), thing_id (what), event_id (happened),
   tenant_id (whose). The chain fields prev_hash and hash are this node's proof that nothing was edited.     */
const GENESIS = '0'.repeat(64);
const eventBody = e => JSON.stringify([e.event_id, e.event_type, e.actor_id, e.place_id, e.thing_id, e.tenant_id, e.node_id, e.occurred_at, e.received_at, e.payload]);
function chainPush(st, e) {
  const prev = st.ledger.length ? st.ledger[st.ledger.length - 1].hash : GENESIS;
  e.prev_hash = prev;
  e.hash = sha256(prev + eventBody(e));
  st.ledger.push(e);
  return e;
}
function mkEvent(type, o, rng) {
  const def = EV[type], at = isoAt(o.at);
  return {
    event_id: ulid(o.at, rng), event_type: type, actor_id: o.actor || null, place_id: o.place || null, thing_id: o.thing || null,
    tenant_id: VENUE.tenant, node_id: VENUE.node, occurred_at: at, received_at: at,
    payload: { ...(o.payload || {}), ...(def.by ? { emitter: def.by, simulated: true } : {}) },
  };
}
function emit(type, o = {}) { return chainPush(S, mkEvent(type, { ...o, at: o.at || now() })).event_id; }
function reversedSet() { return new Set(S.ledger.filter(e => e.event_type === 'event.reversed').map(e => e.payload.event_id)); }
/* The only way to correct. Never an edit. */
function reverseEvent(eventId, reason) {
  if (!eventId || reversedSet().has(eventId)) return null;
  const src = S.ledger.find(e => e.event_id === eventId);
  if (!src) return null;
  return emit('event.reversed', { actor: me() ? me().pid : null, payload: { event_id: eventId, event_type: src.event_type, reason } });
}
/* newest event of a type that has not been reversed and matches */
function lastEvent(type, match) {
  const rev = reversedSet();
  for (let i = S.ledger.length - 1; i >= 0; i--) {
    const e = S.ledger[i];
    if (e.event_type === type && !rev.has(e.event_id) && match(e)) return e;
  }
  return null;
}
function verifyChain() {
  let prev = GENESIS;
  for (let i = 0; i < S.ledger.length; i++) {
    const e = S.ledger[i];
    if (e.prev_hash !== prev || sha256(prev + eventBody(e)) !== e.hash) return { ok: false, at: i, id: e.event_id };
    prev = e.hash;
  }
  return { ok: true, n: S.ledger.length };
}
