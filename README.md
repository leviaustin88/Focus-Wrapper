# Hosted by LILLI

A mobile-first app for running a dining room: reservations, the waitlist, the floor, seat-by-seat ordering and payment, built around the Lilli QUID.

It is a working prototype. Everything is one self-contained file, `index.html` (fonts, styles and code are inlined), so it opens on any phone or browser with no server and no signal. Add it to a home screen and it runs full-screen.

**Demo sign-in codes**

| Code | Who | Lands on |
|---|---|---|
| `1234` | Alex Rivera, maître d’ | Book |
| `5678` | Sam Patel, server (Canopy Walk) | Floor |
| `2468` | Jordan Lee, server (Canopy Walk) | Floor |
| `1357` | Riley Chen, server (The Conservatory) | Floor |
| `1111` | Noor Haddad, general manager | Book |

The demo always opens mid-service at 7:07 PM and then runs in real time, so the floor looks live whenever you open it. **More → Restart the demo night** resets it.

## A two-minute tour

1. **Sign in as `1234`.** *Tonight* shows covers booked, seated and still to come, a pacing chart against the kitchen's limit, and the book grouped by what needs attention: at the door, running late, coming up, seated.
2. **Seat Daniel Reyes** (at the door). Tables are ranked with reasons: exact fit, how long the table is free, the guest's seating preference, and which server has the fewest covers.
3. **Elise Fontaine is 22 minutes late.** Mark her a no-show and table 14 is released. The waitlist party of two can now be seated there.
4. **Tap +** to book. Pick a party size and a day; each time slot shows whether it is open, the last table, over pace or full. Tap the scan button and **Scan (demo)** to bring in a guest by QUID: their allergies and seating preferences arrive with them.
5. **Floor** is a plan of each room. Rings and seats show state at a glance; a spectrum ring means a guest with a verified QUID is at that table. *Up next* lists who to seat next.
6. **Sign in as `5678`**, check in Maya Okafor and seat her at 22. Her tree-nut allergy is on her QUID, so the Cheese Plate is flagged before you add it, the Romesco option is marked, and the alert prints inverted on the kitchen ticket.
7. **Pay**: the screen turns cream to show it is the guest's turn (gratuity, tap, receipt), then asks for the device back. The table goes to *Reset*.
8. **More → Ledger → Verify chain** re-hashes every event.

## Brand

Sources are in the Lilli Google Drive. Nothing here was invented where a source existed.

| Element | Source | Used as |
|---|---|---|
| LILLI wordmark, five monoline strokes in a mint → cyan → violet → magenta spectrum | `Lilli Multicolor.png` | Redrawn as vector for sign-in, the footer and the guest-facing screens. **It is a redraw from the PNG: swap in the official vector when you have it** (`wordmark()` in `src/js/01-icons.js`). |
| Midnight, gold and cream palette; warm rust and gold glows; star field | `lilli_displacement_calculus.html` (2026 house style) | Every colour in `src/styles.css` is one of its tokens or a tint of one. |
| Cinzel, Cormorant Garamond italic, Inter, JetBrains Mono | Same document | Cinzel capitals for titles and actions, Cormorant italic for names and the brand voice, Inter for anything read at speed, mono for times, money and QUIDs. |
| The gold "L in a circle" mark, `§` section marks, hairline dividers, gold-edged cards | Same document | Header mark, section labels, cards. |
| Thin concentric circles | Centauri House screens | Avatars, table rings on the floor plan, the pay screen. |
| "Hauled by LILLI", "Flowers by LILLI", "Wines bL" | The org chart in `Launch Goals` | The name **Hosted by LILLI**, and the Wines bL, Spirits bL, Brewed bL, Zero-Proof bL and Fermented bL menu sections. |
| Studio 555: Canopy Walk ("Dining and live kitchen. Foraging brought home.") and The Conservatory ("Sky bar and garden. The pollination surface.") | `Lilli — Places Register` | The demo venue, its two rooms and their place ids. |
| "Genuine hospitality & service excellence", "Understated sophistication", "Focus less on the product, more on the feeling" | `Lilli Notes` | The tagline and the design brief. |

One rule gives the spectrum meaning: **it only appears where a QUID is involved** (the seal beside a verified guest, the ring around their table, the top edge of their card). Everything else stays midnight and gold.

The fonts are embedded under the SIL Open Font License. The menu and all guests are sample data.

## QUID compatibility

Built against `Lilli — Event Type Vocabulary` and `Lilli — Places Register`.

**What the app does**

- **Validates a QUID before any lookup.** The vocabulary says "Scheme version + 14 random + Luhn". This app reads that as 16 decimal digits: 1 version digit, 14 random, 1 Luhn check digit. An unknown version or a bad check digit is refused. *This reading is an assumption; confirm the exact format.*
- **Never mints a QUID.** Minting belongs to the id layer. The one place a QUID appears from nowhere (accepting an invitation) is labelled as simulated.
- **Provisional identities.** A phone booking or walk-in gets a provisional person id. When a QUID is presented it becomes a real one (`person.identified`) and reservations, checks and history move with it.
- **Reversible merges.** Merging duplicates writes `person.merged` and keeps a full snapshot; *Undo* restores both records and writes `event.reversed`.
- **Append-only, hash-chained ledger.** Each event stores the SHA-256 hash of the one before. Nothing is edited. Undoing a check-in, restoring a cancelled booking, changing a booking and reopening a check all write `event.reversed`.
- **No personal data in the ledger.** Names, phone numbers and notes stay in the venue's guest book. Invitation emails are stored only as a hash. Payments are a token. This was checked by an automated run of several thousand random actions.
- **Every event knows its place.** Tenant `lilli`, node `studio555`, and a `place_id` from the Places Register. Each table is a child place, for example `s555-canopy-walk-t22`.
- **Stated and revealed preference.** Allergies, diet and seating are captured as stated; what a guest orders is captured as revealed when the check closes.

**Core event types used:** `invitation.issued`, `invitation.accepted`, `quid.issued`, `person.identified`, `person.merged`, `door.entered`, `door.refused`, `session.started`, `session.ended`, `preference.captured`, `place.registered`, `place.visited`, `payment.recorded`, `event.reversed`.

**Proposed event types (not in the vocabulary yet).** Reservations, the waitlist, orders and closed checks have no core type, so the app adds a `hospitality` group. They are marked *proposed* in the ledger so they can be reviewed:

`reservation.booked`, `reservation.confirmed`, `reservation.cancelled`, `reservation.no_show`, `waitlist.joined`, `waitlist.notified`, `waitlist.left`, `order.sent`, `check.closed`.

**Judgement calls worth a look**

- A verified QUID at check-in writes `door.entered`; seating writes `place.visited` with the table as the place. A provisional guest writes no door event, because no identity crossed.
- A QUID that fails validation writes `door.refused` with no person attached.
- A changed booking reverses the original `reservation.booked` and writes a new one.

## What is simulated

- **The id layer.** Three people who hold a QUID elsewhere in Lilli but have never visited are kept in a local directory (`DIRECTORY` in `src/js/02-data.js`). In production this is a network call.
- **Text messages, card payments, printing and QUID scanning.** The buttons work; nothing leaves the device.
- **Storage.** State lives in the browser. There is no shared backend, so two devices do not see each other.

## Built for one hand

- Primary actions sit in the bottom dock or the bottom sheet; headers hold only status and navigation.
- One tap does the next right thing on every row: *Check in*, then *Seat*, then *Open*.
- Tap targets are at least 44 px (smaller-looking chips carry an extended hit area). Nothing needs a double tap, a long press or a hover.
- Works with notches and home indicators, and keeps scroll position and typing focus when the screen updates.

## Working on it

```
src/
  index.html      page shell
  styles.css      brand tokens and components
  js/             utilities, icons, data, state and ledger, logic, screens, sheets, actions
  fonts/          the four brand fonts (OFL)
build.mjs         inlines everything into index.html
```

Edit files in `src/`, then run `node build.mjs`. There are no dependencies.
