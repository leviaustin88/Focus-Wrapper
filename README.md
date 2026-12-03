# Host

A phone-first tool for running a dining room: the book, the waitlist, the floor, seat-by-seat ordering and payment. A facade on LiQUID, in the Lilli Lab look.

It is a working prototype. Everything is one self-contained file, `index.html`. Fonts, styles, brand files and code are inlined, so it opens on any phone or browser with no server and no signal.

## Open it

1. Open `index.html`.
2. Choose **Continue with QUID**.
3. Pick a person. There are no passkeys in a prototype, so the sheet stands in for one.

| Person | Role | Lands on |
|---|---|---|
| Alex Rivera | Host | Book |
| Sam Patel | Server, Dining Room | Floor |
| Jordan Lee | Server, Dining Room | Floor |
| Riley Chen | Server, Garden Room | Floor |
| Noor Haddad | General manager | Book |

The demo opens mid-service at 7:07 PM and then runs in real time. **Leaf → Restart the night** resets it.

## The frame

Four corner keys, placed by the Corner Keys Fibonacci guide, composition E (the golden frame), at phone size.

| Corner | Key | Size | Here it opens |
|---|---|---|---|
| Top left | Leaf | 34 tall, 21 margin | The house: tonight's figures, pace, light, ledger, the identity rules |
| Top right | Invite | 34 tall | Bring a guest in: book a table, seat a walk-in, add to the waitlist |
| Bottom left | Pearl | 34 | You: your QUID, your tables, today |
| Bottom right | Wise Lotus | 55, glyph 34 | LILLI: five questions answered from tonight's book |

- The bottom row shares one center line. The lotus, the largest key, touches the margin.
- Between pearl and lotus sit the four tabs, or the one primary action of the view.
- No fifth key. No key leaves its corner.
- The keys are put away in two places: the door, before anyone has signed in, and the payment screens a guest holds.

## A two-minute tour

1. **Sign in as Alex.** *Tonight* shows three figures, each tagged for what it is: seated (observed), covers to come (committed), the wait for two (forecast).
2. **Seat Daniel Reyes**, at the door. Tables are ranked with their reasons: fit, time free, what the guest likes, server load.
3. **Elise Fontaine is 22 minutes late.** Open her booking and mark it missed. Table 14 is released. *Undo* restores it, and the ledger gains a reversal instead of losing an event.
4. **Invite → Book a table.** Each time slot says what it is: open, last table, over pace, full.
5. **Guests → the scan button → Simulate a guest showing theirs.** A person who has never been here arrives with only what they share for dining.
6. **Open Camille Laurent.** She has no QUID, so the record is an anon record. Allergies read *Not asked*, not *None*.
7. **Sign in as Sam.** Check in Maya Okafor, seat her at 22. Her tree nut allergy is on her record, so the Cheese Plate stops before it is added, and the Romesco option says why.
8. **Pay.** The guest screens carry no keys. Then the device comes back to the server.
9. **Leaf → Ledger → Verify chain.**

## Look

Sources, newest ruling first. Nothing was invented where a source existed.

| Element | Source | Used as |
|---|---|---|
| Ground, ink, hairline, status and action colors; glass surface; radius 14, 18, 22, pill | Lilli Lab Design System v0.1, light register | Tokens on `:root` in `src/styles.css` |
| Noto Serif Display, Source Sans 3, IBM Plex Mono, Nothing You Could Do | Same | Display and titles; body; ids, counts and fields; one aside per page, upper right |
| Black Pearl: `#0a0a0a`, sand `#c9b79a`, Cormorant Garamond 300 | LILLILAB-BUILD-PROMPT and `lilli-style.js` | The low-light register. Follows the device, or set it in the house |
| Corner keys, sizes, margins, lotus glyph | Corner Keys Fibonacci, composition E; the CornerKeys component | The frame of every signed-in screen |
| Sign-in door: ringed dot, place name between hairlines, one solid pill, one outlined | Lilli Brand Guidelines, SignInDoor | The first screen |
| Powered by LiQUID capsule, light and Black Pearl | QUID Brand Kit Rev. 04 | Door, house, guest payment screens. Linked to gotquid.com |
| LILLI LAB wordmark, ink and nacre | QUID Brand Kit Rev. 04 | Once, in the house footer |
| Lilli leaf | LLAB ROLL UP assets | The top-left key |
| Violet mono, four groups, never truncated; dashed ANON tag | Design System, Identifiers | Every QUID and anon id |
| States written out; claim-status tags; blank versus missing; "As of" on live views | Design System, States and Data honesty | Pills, tags and fields throughout |

**Marks are never redrawn.** `build.mjs` embeds the approved files byte for byte from `src/brand/`. The only filter applied is a soft shadow on the leaf so it holds on a light ground.

The fonts are embedded under the SIL Open Font License.

## What it holds to

From the build prompt and the brand guidelines.

- **One QUID per person.** Sixteen digits: scheme version, fourteen random, a Luhn check digit. Validated before any lookup. This app never mints one.
- **Linking is the person's act.** Two records are never matched by phone, device or name. An anon record merges forward only when the person presents their QUID, and the merge can be undone.
- **One venue, one view.** The venue sees what a person shares for dining. It never sees where else they are known.
- **Every read is written.** Opening a person record adds a line to its access log: who, when, why. The log is on the record.
- **Blank is not none.** Allergies have four states, each shown as itself: stated, none (with who checked and when), not shared, not asked.
- **Nothing is edited.** Events are appended and hash-chained with SHA-256. A correction is `event.reversed`.
- **No personal data in the ledger.** Names, numbers and notes stay in the guest book. An invitation address is stored as a hash. A payment is a token.
- **No percentage for health or confidence.** States are words. Forward figures carry OBSERVED, COMMITTED or FORECAST.
- **No text message as a sign-in factor.** Texts are notices only.

## Events

Every event carries `event_id` (a ULID), `actor_id`, `place_id`, `thing_id`, `tenant_id`, `node_id`, `event_type`, `occurred_at`, `received_at` and `payload`. `prev_hash` and `hash` are this node's chain.

Types are `object.verb`, past tense.

- **Identity:** `invitation.issued`, `invitation.accepted`, `quid.issued`, `person.identified`, `person.merged`
- **Door:** `door.entered`, `door.refused`, `session.started`, `session.ended`
- **Preference:** `preference.captured`
- **Place:** `place.registered`, `place.visited`
- **Commerce:** `payment.recorded`
- **Correction:** `event.reversed`
- **Hospitality, proposed by this app:** `reservation.booked`, `reservation.confirmed`, `reservation.cancelled`, `reservation.missed`, `waitlist.joined`, `waitlist.notified`, `waitlist.left`, `order.sent`, `check.closed`

## What is simulated

- **The venue.** Sample House, its two rooms, its menu, its staff and every guest are sample data. `NODE-HOS-000` and `tnt_sample` are placeholders, not registry entries.
- **The id layer.** QUIDs and anon ids come from a seeded generator. Three people who hold a QUID and have never visited live in `DIRECTORY` in `src/js/02-data.js`. In production these are calls to the id layer.
- **Passkeys, text messages, card payments, printing, scanning.** The controls work. Nothing leaves the device.
- **LILLI.** The five answers are computed from state on the device. No model is called.
- **Storage.** State lives in the browser. Two devices do not see each other.

## Judgment calls worth a look

- **Invite as "bring a guest in."** The top-right key keeps its name and shape and opens booking, walk-in and waitlist. If that key should stay strictly about sharing, the three actions need another home.
- **Keys away on guest screens.** A guest holding the device should not be able to open the house.
- **Anon ids.** Shown as sixteen digits opening `0000`, as in the design system. Who issues them, and when they expire, is not specified in what I read.
- **The actor on a booking.** `actor_id` is the guest when the guest acts, and staff when staff act. A booking taken by phone uses the guest as actor.
- **Reading a list is not logged.** Only opening a record, or resolving a QUID, writes the access log.

## Tests

Both need Playwright and a built `index.html`.

- `node tests/walkthrough.js` is a scripted click-through of both roles with 272 checks: key geometry, 44 px tap targets, identity rules, event fields, voice (no exclamation marks, no stray values, no truncated ids).
- `node tests/stress.js` is a random-tap run of 4,500 actions across three roles, auditing the chain, the ledger for personal data, and the frame for overflow.

## Working on it

```
src/
  index.html      page shell
  styles.css      tokens and components
  js/             utilities, icons, data, state and ledger, logic, screens, sheets, actions
  fonts/          the typefaces (OFL)
  brand/          approved mark files, untouched
tests/            walkthrough and stress scripts
build.mjs         inlines everything into index.html
```

Edit files in `src/`, then run `node build.mjs`. There are no dependencies.
