# TABLESIDE

A phone-first tool for running a dining room, designed from the guest's evening outward: the book, the floor, the steps of service, seat-by-seat ordering and payment. A facade on LiQUID, in the Lilli Lab look.

The thinking behind it is in the brief, *TABLESIDE · The Brief*. This file describes what the prototype does.

It is a working prototype. Everything is one self-contained file, `index.html`. Fonts, styles, brand files and code are inlined, so it opens on any phone or browser with no server and no signal.

The same repository builds three more apps on the same platform: **OUI CHEF**, the back of house, in `ouichef.html`; **F&BI COMMAND**, the building's command center, in `command.html`; and **POCKET OPS**, the operating environment that publishes tomorrow across the building, in `pocketops.html`. They are described in [OUI CHEF](#oui-chef), [F&BI COMMAND](#fbi-command) and [POCKET OPS](#pocket-ops) below. **Fingertip Home**, in `fingertip.html`, is a touch-first sample of the Home Screen and the corner keys across all four; see [Fingertip Home](#fingertip-home). The **Asset Manager**, in `assets.html`, is its own app on the same touch frame: every asset managed end to end in one closed loop, with places for supply, refrigeration, thermometers and machines, every asset filed by type, and one Universal Object Record behind each object; see [Asset Manager](#asset-manager).

## Open it

1. Open `index.html`.
2. Choose **Continue with QUID**.
3. Pick a person. There are no passkeys in a prototype, so the sheet stands in for one.

| Person | Role | Seat | Lands on |
|---|---|---|---|
| Alex Rivera | Maître d’ | Manager | Book |
| Sam Patel | Server, Dining Room | Associate | Floor |
| Rowan Lee | Captain, Dining Room | Team lead | Floor |
| Riley Chen | Server, Garden Room | Associate | Floor |
| Noor Haddad | General manager | GM | Book |
| Dana Whitfield | Operator | Admin | Book |

The demo opens mid-service at 7:07 PM and then runs in real time. **Leaf → Restart the night** resets it.

## The frame

Four corner keys, placed by the Corner Keys Fibonacci guide, composition E (the golden frame), at phone size. On a tablet or a desktop they keep the same corners on a 34 margin; see [Tablet and desktop](#tablet-and-desktop).

| Corner | Key | Size | Here it opens |
|---|---|---|---|
| Top left | Leaf | 34 tall, 21 margin | The house: tonight's figures, pace, the steps-of-service standard, ledger, the identity rules |
| Top right | Invite | 34 tall | Bring a guest in: book a table, seat a walk-in, add to the waitlist |
| Bottom left | Pearl | 34 | You: your QUID, your tables, today, and your settings |
| Bottom right | Wise Lotus | 55, glyph 34 | LILLI: five questions answered from tonight's book |

- The bottom row shares one center line. The lotus, the largest key, touches the margin.
- Between pearl and lotus sit the four tabs, or the one primary action of the view.
- No fifth key. No key leaves its corner.
- The keys are put away in two places: the door, before anyone has signed in, and the payment screens a guest holds.

## Tablet and desktop

Every app has a tablet and a desktop version, in landscape and in portrait: TABLESIDE, OUI CHEF, F&BI COMMAND, POCKET OPS, Fingertip Home and the Asset Manager. It is the same file. The layout follows the screen.

| Screen | Checked at | Layout |
|---|---|---|
| Phone | 390 x 844, and 360, 375 and 430 wide | One column, as designed |
| Tablet, portrait | 820 x 1180 | Two columns. Tabs with icons. Sheets rise from the bottom, centered |
| Tablet, landscape | 1180 x 820 | The workspace: a rail of icons, panes side by side, an inspector at the right |
| Desktop, landscape | 1440 x 900 | The workspace, up to 1,480 px of content |
| Desktop, portrait | 1080 x 1920 | Two columns. Tabs with icons. Sheets rise from the bottom, centered |

- **The line.** At 700 px wide and 560 px tall or more, an app takes the whole screen. Below that it keeps the phone layout, so a phone turned on its side stays a phone.
- **The corner keys.** They keep their corners, on a 34 margin instead of 21, the next step of the guide's sequence. The row between the pearl and the lotus keeps to the middle, at most 600 wide.
- **Held sideways, the workspace.** Landscape is laid out as a desktop tool, not a phone in columns.
  - **The rail.** The tabs stand at the left edge, between the leaf and the pearl, each with its icon and what waits on it. Every view keeps them, including the ones opened from a tab, such as a check or a recipe. In Fingertip Home and the Asset Manager the rail holds Home and the four places.
  - **Panes.** A view's sections stand side by side, each in its own glass pane that scrolls on its own. A section starts at a heading or a fold. What comes before the first heading (the filters and the list they filter) is the lead pane.
  - **The head band.** The figures that open a view stand beside its title.
  - **The toolbar.** Filters, searches and notes with nothing under them yet sit above the panes, not in a pane of their own.
  - **The inspector.** A sheet docks at the right, between the top-right key and the lotus, and the panes make room for it. The view stays live beside it: tap another row and the inspector shows that one.
  - **The corner keys** do not move.
- **Columns, in portrait.** A view's head stays full width. What it lists flows into columns, each at least 330 wide, about a phone's width. A row never splits across two columns, and a heading stays with what follows it.
- **Sheets.** In portrait they rise from the bottom, centered, at most 660 wide. In landscape they dock as the inspector, at most 440 wide.
- **The door.** One centered column.
- **TABLESIDE's floor.** The plan keeps its own layout: large, with Up next beside it in landscape and under it in portrait.
- **Fingertip Home and the Asset Manager.** Home lays every card out at once, two to a row, and the rail marks the card it names instead of turning the deck. In landscape the greeting and the rings stand at the left. Inside a place, its head stays full width and the rest flows into columns. Every gesture works the same way: slide to read, swipe, hold, the left edge and the fans.
- **Turning the screen.** The view lays itself out again, and an open sheet moves to its new place.

## TABLESIDE PRO

Where the house is set, by the people who hold a seat. Powered by LiQUID. **Leaf → TABLESIDE PRO**, for the admin, GM and manager seats.

- **Four tabs at the front door:** Chapters, Master files, Organization, Dashboard.
- **Nine chapters:** Welcome, Setting the table, Operation type, Seats team associates, Staffing, Vendors, Service, Counts and waste, Payroll and hospitality services.
- **Every service type**, each with its steps, its pre-shift and its numbers. À la carte dining and executive dining come from the operator's own cards and run live on the floor. Meeting service, catered events, on-floor catering, café and counter, coffee bar, marketplace and bar are drafts in the library.
- **Seats.** Admin assigns seats. GM and admin change step windows and the kitchen pace, choose the service a room runs, add vendors and see payroll figures. Manager, GM and admin approve the room. Everyone on the team confirms pre-shift lines and marks steps.
- **Wired to the floor.** A window changed in PRO moves the clock on every table running that service. A room given a service runs that standard at once. Pre-shift is confirmed line by line and approved by a seat before opening (**Leaf → Pre-shift**). Payroll reads sign-ins, covers, closed checks and gratuity by person.
- **Not wired:** vendor ordering, a payroll provider, live clocks for services that are not table service, and file upload (Master files links to where a file is kept).

## The front door

TABLESIDE PRO opens on four tabs. Three of them are the permanent architecture the operator specified.

| Tab | What it is |
|---|---|
| Chapters | The setup, in order |
| Master files | The institutional memory. Thirteen folders. A file that lives in the app opens where it lives. An empty folder says so. A seat can link a file kept elsewhere (https only; the title and address stay on the device). Search, Needs attention, Recently updated and Pinned sit above the tree |
| Organization | Who and what owns and operates it: seats, team, outlets, the pool by role, vendors, and the seat that owns each folder |
| Dashboard | What is happening right now: tonight's floor, pre-shift, breakage, tomorrow's events and assignments, and for payroll seats labor per sales dollar and functions at goal |

The folder names are generic. The operator's own tree names a real building, its floors and outlets; none of that is carried into the sample.

**Breakage log.** Anyone on the team reports breakage from their own page: kind, pieces, cause, place. The ledger holds those four. What was typed about it stays on the device.

## Counts and waste

Chapter 8, from the operator's 2015 end-of-day workbooks. Eight counted items from the menu are tracked four ways a day.

| Tab | Holds |
|---|---|
| Tonight | Ordered and received (morning), sold (tonight's checks on this device), returned (the night count a seat enters). Counted sales, shrinkage, waste and labor waste per item |
| Waste | Twenty-eight sample days and the month to date, by day of the week, split into food and labor |
| Menu | Menu engineering: contribution per item against its category average, named Star, Plowhorse, Puzzle or Dog |
| Tomorrow | What to make, the prep labor it means, and a prep list to copy |

- Counted sales = received − returned. Waste = returned × food cost. Labor waste = returned × labor cost.
- Shrinkage or error = counted sales − point-of-sale sales. Real waste = ordered − point-of-sale sales.
- Tomorrow's make = the average sold over the last four same weekdays, plus the buffer, and the bump again on top of that if it sold out on two of the four. Another 10 means another 10: 10 sold becomes 11, then 12.1, so 13 are made.
- **The make rule is set universally and locally.** A GM or admin seat sets the buffer and the bump for every item (the F&BBA standard is 10 and 10). A manager, GM or admin seat may give one item its own. Each change is a `rule.changed` event.
- A night's counts belong to its service day, which closes at 5:00 AM. A count entered at 12:30 AM is still tonight's. The rest of the app turns over at midnight.
- Month to date reaches back to the 1st on any day of the month. The last four weeks are always 28 full days.
- Costs, the history and the hourly rate are made up. Nothing is read from or sent to another system.

## The School

For every team member, from the pearl key. Lessons and the quiz are generated from the standard in force, so a window a GM changes in PRO changes the lesson and the right answer.

- **Courses:** steps of service, pre-shift, the numbers, and a written reflection (watch three titles the operator named, then write why you do this work).
- **Quiz:** ten questions, eight to pass, retakes allowed.
- **Certificate:** Training, then Proficient (lessons read, quiz passed, reflection submitted), then Lead (an observed service signed off by a GM or admin seat). It is a private certificate of the house and never says accredited.
- The reflection is never written to the ledger. Once the certificate is issued, the reflection stands with it.
- A quiz keeps the questions it started with: a window changed mid-attempt applies to the next attempt.
- Someone who has met all three is made Proficient the next time the school opens, even if the standard moved in between.
- Progress survives Restart the night.

## Staffing

A chapter of TABLESIDE PRO, in five tabs. Every person in it is made up.

| Tab | Holds |
|---|---|
| Schedule | A sample day of seven events as closed sections with their totals on top: assignments planned, people, paid hours, and for payroll seats sales, floor labor and labor per sales dollar |
| Pool | Who can be scheduled: roles, proficiency, availability, preferred locations, experiences |
| Matrix | The house ratios with the industry range, the 2015 banquet model and the F&BBA numbers beside each, time on the floor by role, and how the schedule thinks |
| Network | People shared between houses, used only when the house cannot fill a role |
| Openings | What the schedule could not fill, who asked to pick it up, and standing openings |

The schedule follows a catering office's rules, not a solver's:

1. Roles fill in order: captains, catering attendants, servers, bartenders, bar backs, bussers. Runners and stewards last, on an AM or PM shift, not attached to an event.
2. Every event has a captain. One captain may hold a floor or stay with a group: same floor, then same group, then least movement.
3. Setup and breakdown lengthen a catering attendant's day (2 hours before, 1 after). They add no headcount for anyone else.
4. The same group in the same room keeps the same people.
5. Overlap is allowed in the same room, an adjacent room or the same client program.
6. A day is one 8.5 hour shift starting at 6:00, 7:00, 11:00 or 2:00. A day may run 30 minutes past, and says so.
7. Training is shown. It never blocks an assignment.

A manager, GM or admin seat can mark someone off; the schedule refills and any gap appears under Openings.

### Three ways a shift is filled

In this order. The first two are pins the engine works around.

1. **By hand.** A manager, GM or admin seat taps Place on an open slot. Only people whose placement closes the gap without opening another are offered, with any overtime it would mean. Time added by hand is the manager's call and does not cost the person the rest of their day.
2. **Picked up.** Every team member sees tomorrow's open shifts on their own page (the pearl key) and can ask for one. A manager approves or declines. An approved shift can be given back.
3. **From the ratios.** Everything left is filled by the engine. Return to the ratios clears hand placements and keeps picked-up shifts.

Each step is an event: `shift.requested`, `shift.assigned`, `shift.declined`, `shift.released`. A ledger entry carries ids, never a name.

### Event orders, the pool, and changing the crew

- **Add an event.** A seat adds an event for tomorrow: name, group, service, room, start, length, guests, a bar, action stations. The sheet shows the crew the ratios ask for before it is saved. Saved events can be removed. The ledger carries the service, room, times and guest count, never the name.
- **Events run from 8:00 AM to 9:30 PM, at most six hours,** so a catering attendant's setup and breakdown still fit a shift. The sheet says how much of the crew the pool can cover before it is saved.
- **Add a person.** First name, last initial, roles, proficiency, availability. Nothing else can be entered.
- **Change the crew.** Inside an event a seat can take someone off. The ratios look for someone else, or the slot opens.
- **Each event has a timed run line:** setup from, room set by, service, clear by.

### Function profit

For payroll seats, inside each event: sales, cost of sales, labor in three departments (floor and runners, kitchen, stewarding), profit, and the room rental needed to reach the goal. The goal (32.2 cents of each sales dollar) and the shape of the solver come from the 2015 banquet model. Every price, cost and rate is made up, and the service charge split is not modeled. Labor includes the open positions at their rate, so a function that is short of people is not shown as reaching its goal. A loss is written as a loss.

### Pins that hold

- A placement by hand, or an approved pick-up, is refused if it would push out a placement already made, including the same person's own.
- Marking someone off clears their placements. The ratios refill.
- Someone just taken off an event is not offered for it again.

### Folding and totals

Every section in Schedule, Pool and Matrix opens and closes, and its header carries the total, so a closed list still reads: `14 of 14 planned`, `3 of 4 · 1 open`, `24 people`. Open all and Close all sit above the list.

- **An event** carries the hours spent on it. **The day** pays whole shifts (8 paid hours each, plus any overrun).
- **Pay is transparent.** Labor dollars, function profit and pay by role are shown to every seat by default (admin, GM, manager). A GM or admin seat can show pay by role to the whole team, on each person's own page, where an open shift also says what it pays. What one person earned in gratuity stays with the GM and admin seats. Every rate is a sample.
- The kitchen, rentals and overhead are not in the labor numbers.

### The 2015 banquet model

The operator's catering profitability workbook staffs each function type from one table: guests per person on the floor, hours to set and clear, hours of function. Thirteen function types are carried into the Matrix as reference, with no wages. Coffee service, which the house ratios do not cover, runs on the model (1 per 50, adjustable 30 to 50). The model's profit solver (revenue, cost of sales, labor by department, service charge split, profitability goal and the room rental needed to reach it) is not built.

### The ratios

The house numbers are the operator's own. The range is the industry baseline. A manager, GM or admin seat moves a ratio inside its range, the schedule follows, and the change is a `ratio.changed` event.

| Ratio | House | Range a seat can move it in |
|---|---|---|
| Plated | 1 server per 12 guests | 8 to 12 (industry 10 to 12, fine dining 8 to 10) |
| Buffet | 1 catering attendant per 20 guests | 20 to 25 |
| Passed reception | 1 server per 15 guests | 12 to 20 (industry 15 to 20, heavy flow 12 to 15) |
| Bar | 1 bartender per 50 guests | 35 to 50 (cocktail program 35 to 40) |
| Bar back | 1 per 2 bartenders | 1 to 2 |
| Captain | 1 per 5 service staff | 3 to 5 (house 4 to 5) |
| Runner | 1 per 3 service staff | 2 to 3 |
| Steward | 1 per 100 guests | 75 to 100 |
| Action station | 1 per 50 guests, 1 chef per station | fixed |

- **Service staff** means the servers and catering attendants on an event. Every event has at least one captain; a crew past the ratio gets another. A captain holding several events at once is held to the same span.
- **Runners and stewards** are counted per shift from the busiest moment of that shift: service staff on the floor at once for runners, guests in the building at once for stewards.
- **The kitchen is not scheduled here.** Action stations and their chefs show on the event as an ask. Cooks appear in the matrix as the industry range only (plated 1 per 25 to 40, buffet 1 per 40 to 75).
- **Not in the house ratios:** one busser per 30 plated follows the F&BBA standard. One catering attendant per 100 and one busser per 50 at a reception are drafts, and are labeled as drafts in the matrix.

**A staff record holds** a first name, a last initial, roles, proficiency, availability, preferred locations, experiences and a non-sensitive note. Nothing else. No ids, dates of birth, payroll, discipline, client or access details. Keep it that way if real people are ever entered, and verify retention, encryption, authentication and role permissions for whatever holds them first.

## Styles

Ten, under **Pearl → Your settings → Style**. The five Lilli styles of the Lilli OS BEYOND Style Guide (section 04) are all here: Beyond, Black Pearl, Old Money, Ivory & Champagne and Mariana. A program such as Noshnom LATENIGHT can wear any style. No palette named for Noshnom was found in the sources read.

| Style | Source |
|---|---|
| Daylight | Lilli Lab Design System v0.1, light register |
| Black Pearl | `lilli-style.js`; Lilli OS BEYOND Style Guide |
| Beyond | The AETHER Beyond palette in the brand tokens; Lilli OS BEYOND Style Guide |
| Old Money | Lilli OS BEYOND Style Guide: deep teal-black, aged gold |
| Ivory & Champagne | Lilli OS BEYOND Style Guide: the one light Lilli style, ivory with champagne |
| Mariana | `lilli-style.js`; Lilli OS BEYOND Style Guide |
| Nacre | The nacre film and royal amethyst of the QUID Brand Kit |
| Papyrus | Built on the AETHER Paper tokens. The name is not in the sources read |
| Chromium | A first reading in cool metal. No source yet |
| Follow the device | Daylight, or Black Pearl in low light |

## Service times and menus

- **The service day runs from 5:00 AM to 5:00 AM** everywhere in the app. Late night belongs to the evening it follows: a check closed at 12:30 AM is tonight's.
- **Six meal periods cover the clock, universally:** breakfast from 5:00 AM, brunch from 10:00 AM, lunch from 11:00 AM, afternoon from 3:00 PM, dinner from 5:00 PM, late night from 11:00 PM to 5:00 AM. A GM or admin seat opens the ones the house serves and moves when each begins (Service chapter). The sample house opens brunch, dinner and late night.
- **Brunch: weekends heavy, midweek limited.** On Saturday and Sunday brunch is the full menu and runs until 3:00 PM, in place of lunch. Monday to Friday it is limited, 10:00 to 11:00 AM: three dishes (French toast, avocado toast, granola) on the Midweek brunch program at their own prices. The weekend dishes say when they are served.
- **Operation types open their usual periods.** A pub or late-night bar opens brunch to late night. Around the clock (gas stations, convenience) opens every period, as do hotels and healthcare. A private or members club opens brunch, lunch, dinner and late night, and sets the members door.
- **The menu runs by period.** Drinks, coffee, wine and the bar run all day. First courses and mains run at lunch and dinner. A late-night menu runs from 11:00 PM. An item not served now stays on the menu and says when it is served. The current period names every header.
- **Bookings cover every open period, first come, first served.** Every table can be booked, in every period the house opens, and the first to book a slot has it. Adjoining open periods are one stretch (dinner runs on into late night), and the last seating is 75 minutes before a stretch closes: 3:45 AM in the sample house. A 1:00 AM booking belongs to the evening before. New bookings list their times by period, and the pace chart shows one period at a time.
- **Programs.** Noshnom LATENIGHT runs in happy hour (4:00 to 6:00 PM) and late night, while the house is open. It brings its own specials, priced on the line as they are ordered, and its own look: a theme change, not only a menu change. The look applies on the guest's screens always, and for anyone whose style follows the device. A GM or admin seat chooses the look, turns the program on or off, and can preview it.

## The journey

Every guest journey has at least three points, and every service type in the library has all three.

1. **Door.** A checkpoint on arrival, with a human greeting: the QUID scanned, or the reservation or the party's host confirmed. It is not the welcome. Every walk-in is checked at the door before a table is offered, whichever way it is seated.
2. **Arrival and experience.** The host greets properly, then every touchpoint of the service.
3. **Exit.** The farewell, and the way out.

- A table's steps sheet shows the three phases, with the checkpoint as it happened: QUID scanned, reservation confirmed, or a walk-in greeted.
- **The door has two policies** (Operation chapter, GM or admin seat). *Open door:* the person hosting a walk-in party is named, first and last, or their QUID scanned. *Members club:* members enter by QUID, and their guests with them; nobody is admitted by name alone, and a booking is made with the member's QUID. Changing the door is an event (`rule.changed`).
- **Only the reservationist, or a guest with a QUID, takes part:** noted for next time, or paying. The pay screen asks who is paying. A walk-in table with nobody identified names the person hosting it, or scans their QUID, before the device goes to the guest. The payment is recorded with that person as the actor.

## Steps of service

One written standard runs on every table, with a clock on each step.

- **17 steps for à la carte.** The welcome at the door and 16 at the table, from seating to the reset. Each has a window, an owner and a completing event. Respond in 30 seconds, water in 1 minute, beverage in 3 come from the card. **Leaf → Steps of service** shows them all.
- **Evidence completes a step where evidence exists.** Sending drinks completes the drinks order. A payment completes payment. The rest take one tap.
- **A course nobody ordered is skipped, not missed.**
- **A course is timed from when it lands**, not from when the ticket was sent.
- **States are words:** on pace, due, behind 4m, quiet, at their pace. A step never marked reads *Not recorded*.
- **Promises.** "They asked for" water, bread, an answer, a manager or the check starts a clock with an owner. A promise outranks the next step.
- **Asked twice.** A second ask for the same thing makes no second promise. The open one is marked asked twice, what is left of its window is halved, and it goes first on that server's list. A slip can be undone for three minutes. Seats see the night's count on the house screen.
- **Two tables at once.** When two of a server's tables will each need them inside the same two minutes, the floor says so up to ten minutes ahead, names both tables, and offers one tap to ask the captain. A lead or a seat sees who asked and can take either table.
- **Sold out tonight.** A lead or a seat marks an item and brings it back. It stays on the menu in words, cannot be added or sent, and for an identified guest the server can note it for next time on the guest's own record.
- **Quiet.** "Give them space" for 10 or 15 minutes, or until they signal. The whole team sees the hold and the moment it ends. Returning as agreed is its own step.
- **Paid is not gone.** Paying closes the check. The table stays theirs until a teammate confirms they have left, and nobody is seated there until the reset is confirmed.

## Every view, kept

| Where | Views |
|---|---|
| Floor | **Plan** (a drawn room: walls, windows, the pass, the entry, a chair per seat), with states written on the tables or numbers only. **List**. **Pace**: every table's next step, soonest first, your section before the rest |
| Book | The night by what needs attention, with the waitlist inside it. **Timeline**. Pace in words or as a chart. Shift notes |
| Guests | Tonight, everyone, search by name, phone or QUID |
| Checks | Open and closed, everyone or yours |

Each person chooses what they see first under **Pearl → Your settings**: plan style, the view the floor opens on, the landing tab, pace as words or chart, comfortable or compact lists, and light. The house standard is not a personal setting.

## A two-minute tour

1. **Sign in as Sam.** The floor is a drawn room. Solid tables are yours. A dot means a table needs someone.
2. **Tap Pace.** Table 21 is owed an answer by 7:08. Table 12's mains are due. Tap **Kept**, then **Done**.
3. **Tap a row.** The sheet shows the whole standard for that table: what was done and when, what was late, what was never recorded.
4. **Book → check in Maya Okafor, seat her at 22.** The clock starts: a greeting is owed inside a minute. Her tree nut allergy stops the Cheese Plate before it is added.
5. **Send, pay.** The guest screens carry no keys. Table 22 reads *Paid*. Tap it, then **They have left**, then **Table is ready**.
6. **Sign in as Alex.** *Tonight* shows three figures, each tagged observed, committed or forecast. Seat the party at the door: tables are ranked with reasons.
7. **Open Camille Laurent.** No QUID, so an anon record. Allergies read *Not asked*, not *None*.
8. **Pearl → Your settings.** Switch the plan to numbers only, or the book's pace to a chart.
9. **Leaf → Ledger → Verify chain.**

## Look

Sources, newest ruling first. Nothing was invented where a source existed.

| Element | Source | Used as |
|---|---|---|
| Ground, ink, hairline, status and action colors; glass surface; radius 14, 18, 22, pill | Lilli Lab Design System v0.1, light register | Tokens on `:root` in `src/platform/styles.css` |
| Noto Serif Display, Source Sans 3, IBM Plex Mono, Nothing You Could Do | Same | Display and titles; body; ids, counts and fields; one aside per page, upper right |
| Black Pearl: `#0a0a0a`, sand `#c9b79a`, Cormorant Garamond 300 | LILLILAB-BUILD-PROMPT and `lilli-style.js` | The low-light register. Follows the device, or set it in the house |
| Old Money: `#06191b`, gold-sand `#e7d6b2`; Ivory & Champagne: `#f6f1e7`, ink `#1a1815`, champagne `#a08752` | Lilli OS BEYOND Style Guide, section 04 | Two of the five Lilli styles, chosen in the house or by a program |
| Corner keys, sizes, margins, lotus glyph | Corner Keys Fibonacci, composition E; the CornerKeys component | The frame of every signed-in screen |
| Sign-in door: ringed dot, name between hairlines, one solid pill, one outlined | Lilli Brand Guidelines, SignInDoor | The first screen |
| Powered by LiQUID capsule, light and Black Pearl | QUID Brand Kit Rev. 04 | Door, house, guest payment screens. Linked to gotquid.com |
| LILLI LAB wordmark, ink and nacre | QUID Brand Kit Rev. 04 | Once, in the house footer |
| Lilli leaf | LLAB ROLL UP assets | The top-left key |
| Violet mono, four groups, never truncated; dashed ANON tag | Design System, Identifiers | Every QUID and anon id |
| States written out; claim-status tags; blank versus missing; "As of" on live views | Design System, States and Data honesty | Pills, tags and fields throughout |

**Marks are never redrawn.** `build.mjs` embeds the approved files byte for byte from `src/platform/brand/`. The only filter applied is a soft shadow on the leaf so it holds on a light ground.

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
- **House, proposed by this app:** `standard.changed`, `service.assigned`, `seat.assigned`, `preshift.approved`, `ratio.changed`, `shift.requested`, `shift.assigned`, `shift.declined`, `shift.released`, `pool.joined`, `pool.left`, `breakage.reported`, `file.linked`, `file.unlinked`, `count.recorded`, `count.cleared`, `make.adjusted`, `rule.changed` (the make rule, who sees pay, service times, programs, the operation type), `course.completed`, `quiz.passed`, `reflection.submitted`, `certificate.issued`
- **Service, proposed by this app:** `step.completed`, `promise.made`, `promise.kept`, `promise.repeated`, `handoff.requested`, `quiet.requested`, `quiet.ended`
- **Hospitality, proposed by this app:** `reservation.booked`, `reservation.confirmed`, `reservation.cancelled`, `reservation.missed`, `waitlist.joined`, `waitlist.notified`, `waitlist.left`, `order.sent`, `check.closed`, `function.booked`, `function.cancelled`, `item.sold_out`, `item.restored`

## What is simulated

- **The venue.** Sample House, its two rooms, its menu, its staff and every guest are sample data. `NODE-HOS-000` and `tnt_sample` are placeholders, not registry entries.
- **The id layer.** QUIDs and anon ids come from a seeded generator. Three people who hold a QUID and have never visited live in `DIRECTORY` in `src/tableside/js/02-data.js`. In production these are calls to the id layer.
- **Passkeys, text messages, card payments, printing, scanning.** The controls work. Nothing leaves the device.
- **LILLI.** The five answers are computed from state on the device. No model is called.
- **Storage.** State lives in the browser. Two devices do not see each other.
- **The nightly reset.** The demo starts a fresh night after three and a half hours or when the service day turns at 5:00 AM. The house as it was set up (operation type, rooms' services, the standard, seats, vendors, payroll, ratios, the pool, linked files) is kept. Tomorrow's plan, tonight's counts and the night's activity start fresh. Restart the night clears everything except your settings and the school.

## Judgment calls worth a look

- **Invite as "bring a guest in."** The top-right key keeps its name and shape and opens booking, walk-in and waitlist. If that key should stay strictly about sharing, the three actions need another home.
- **Keys away on guest screens.** A guest holding the device should not be able to open the house.
- **Anon ids.** Shown as sixteen digits opening `0000`, as in the design system. Who issues them, and when they expire, is not specified in what I read.
- **The actor on a booking.** `actor_id` is the guest when the guest acts, and staff when staff act. A booking taken by phone uses the guest as actor.
- **Reading a list is not logged.** Only opening a record, or resolving a QUID, writes the access log.
- **Three windows come from the card; the rest are a first draft.** A GM or admin seat changes them in TABLESIDE PRO. Step names and wording are not editable in the app.
- **Seven service types are drafts.** They are in the library to be corrected by operators, and do not run live because the app has no meeting rooms, event orders or counters yet.
- **The staffing ratios are the operator's; four numbers and the sample program are drafts.** Buffets and meeting rooms are staffed by catering attendants, not servers, because the attendant is the role that holds a room. Where the operator gave a span (captain 4 to 5, steward 75 to 100) the house number is the leaner end. Bussers and the reception attendant have no house ratio yet. The pool and the sample program are not editable in the app.
- **System names on the cards were left generic** (point of sale, dietary notes), since the sample house is not a real one.
- **A promise outranks a quiet hold.** If a guest asked for something, it is still owed during the quiet.
- **"All five color schemes" read as the five Lilli styles** of the BEYOND style guide. If Noshnom has its own palette, it can be added as a style and given to the program.
- **Members club guests.** A member's guests come in with the member and are not checked one by one.
- **The pace chart uses one series color** with a labeled limit line. Bars over the limit change color and carry their count, so the state is never color alone.

## OUI CHEF

The back of house: production, ordering and the recipe graph, across several kitchens and the outlets they supply. It runs two sample sites, chosen in the house:

- **Sample hotel** (the default): three kitchens (main, pastry, a commissary) and six outlets (a restaurant on TABLESIDE, in-room dining for 400 rooms, a conference lunch, a lobby market and two cafés).
- **Sample tower**: a 30-floor office tower fed from the bottom up. Two production hubs (cold on the lower level, hot on floor 6) and a pastry kitchen on 12 supply six outlets by lift: a lobby café, a bistro, a market hall with a zero-proof bar, micro markets on eight floors, a conference center on 24, and executive dining on 28, cooked to order in a protected service kitchen. It keeps a sourcing standard, declares claims for its labels, recovers coffee grounds into a jar sold in the lobby, and runs its market hall as a food hall: five concepts, three ways to order, and a cookbook shelf in the seating. The pattern follows how vertical corporate campuses run; the tower, its floors, times, products, formula, drinks and people are made up.

It is one self-contained file, `ouichef.html`, built from the same platform as TABLESIDE: the same door, frame, ten styles, ledger and lotus. The thinking behind it is in the doc *OUI CHEF · F&BI and the Culinary Intelligence Agency*.

### Open it

Open `ouichef.html`, choose **Continue with QUID**, and pick a person.

| Person | Role | Seat | Lands on |
|---|---|---|---|
| Theo M. | Line cook, main kitchen | Cook | Make |
| June P. | Pastry cook | Cook | Make |
| Ana R. | Sous chef, main kitchen | Sous chef | Today |
| Marc D. | Executive chef | Executive chef | Today |
| Lena K. | Purchasing | Purchasing | Stock |
| Sofia B. | Culinary director | Director | Recipes |

People carry the safe fields only: first name and last initial, role, proficiency and availability. The demo opens at 9:10 AM on a busy morning and runs in real time. **Leaf → Restart the morning** resets it.

### What it does

- **Today** is the register: what needs a person now, in order of consequence (safety, the guest's promise, money, waste, the recipe record). Each item says what, by when, from what evidence, with its claim tag and one act. **For you** shows your seat's items; **Everyone** shows all. Setting one aside is written down as a decision and can be brought back. Below it, the day each outlet expects, with where its number comes from and how far along the work is, and tomorrow's forecast.
- **Make** has a Board and Capacity on both sites; the hotel adds Network and In-room, the tower adds Flow and Hall; both have Pars. **Board**: work orders by when they start (or by kitchen), each with its next batch and one button, Start or Finish. Finishing asks for the measured yield, and a cooled batch asks for its cooling temperature next. **Capacity**: every resource in five states (theoretical, validated, available, committed, reserve) against a reserve floor, by the hour, and **What if we add an event**, which plans it on the board as it stands and names the earliest time it fits. A sous chef or the executive chef can reserve it; the work orders join the board. **Network**: the kitchens that make and the outlets that serve, with transfers. **In-room**: the promise to a floor from six availabilities, and the tray cycle.
- **Flow** (the tower). Lift A carries clean, finished food up; lift B carries wares, waste and empties down; the two never share a car. The day has six phases, each with how many carts may ride a run up: four at dawn, two before lunch, one at a time in the peak, none at night. Every run is planned backward from when its food is needed on its floor, fitted on the one lift, and the kitchen's work is then due before its run leaves rather than before service. Lunch is built before demand: what is served between 11 AM and the end of the peak lands by 11, with a target of 80 of every 100 portions on their floor by then, shown as planned and as the board now runs. A run is sent from its sheet once what it carries is made; one that will land late, or a build that slips, goes on the register. Executive dining gets its mise en place by lift and cooks upstairs; the protected kitchen is never given bulk prep, and the plan refuses it at load.
- **Pars** (both sites). What each counter starts tomorrow with: the last eight same weekdays, the recent ones weighted more, moved by tomorrow's driver (rooms occupied, desks booked), then raised by the house buffer and by the outlet's own, compounded (ten and then five is 1.10 × 1.05). Each par shows its arithmetic step by step, its eight weeks charted, and a stockout risk when it sold out. The director sets the house buffer, an executive chef an outlet's, and a sous chef or the executive chef sends changed pars to tomorrow's plan: unstarted work is planned again and the orders follow.
- **Add-ons** (the tower). Chicken, shrimp or tofu on a bowl or a Caesar, at the rate guests choose them (of every 100 sold), are exploded into production with the dish. The recipe map lists each add-on with its rate, and the allergens it brings are shown apart from the dish's own.
- **Labels** (both sites), from a recipe, a made lot or a finished batch: the ingredients heaviest first with each component's own in brackets, the allergens carried up the graph, net weight, how to keep it, made, best by and use by, the kitchen and the lot. **Print** sends the label alone to the printer. Below it, what each line was read off.
- **Claims** (the tower). The house declares claims for some items: made in house (nothing in it bought ready-made), made with organic ingredients (at least 70 of every 100 parts by weight organic, salt and water aside), upcycled (something the building would have thrown away goes in). Each is checked against the graph, and for a batch, against the lots that went in: a made lot records the lots it was made from. A claim prints only when it holds. The recipe page shows each claim, why it holds or not, and what keeping to the standard costs against the cheapest products. The register tells the director when a declared claim does not hold (the wrap's flatbread is bought), and tells the kitchen when a lot on hand is not the standard and would break one (a conventional tub sent in place of the organic: the yogurt cups would fall to 33 of every 100).
- **The sourcing standard** (the tower). Where the house keeps one (organic oats, honey, yogurt and berries), that product is the one costed, planned and ordered, and no other is proposed for it.
- **Recovery** (the tower). Grounds from the espresso bar come down on lift B to a recovery room beside the dock, are weighed in (`lot.recovered`, signed) and dried into a 200 g body scrub, planned like any batch and sent up to the lobby café's shelf. The recovery room is not a food kitchen: at load, the book refuses any food made there, anything not food made in a food kitchen, and anything not food going into food. The waste view counts what was kept out of the bin.
- **The bar** (the tower). Two zero-proof drinks are built to order in the market hall. Their components (cold-brewed white tea, which steeps eight hours and so starts the day before, peach purée, blood orange cordial, tarragon syrup) are made in the hubs and ride up as one mise en place run. Each drink carries a five-step layered build, what it holds to, what breaks it, and what to say when it is set down.
- **The food hall** (the tower, Make › Hall). The market hall runs five concepts (greens and grains, rice bowls, a sandwich counter, juice and infusions, sweets) across three dayparts, breakfast, lunch and afternoon, each concept open in its own. Every line of the hall's day says how it was ordered: walk-in, order ahead with a pickup slot, or catering. **Order ahead** is read against its usual pace: a curve of how much of the day's orders are usually in by each minute, from the last eight weeks. Once 15 of every 100 are usually in, the orders so far point to where the day will land. A line running ahead (more than 15 of every 100 over plan, and by three or more) goes on the register while the hubs can still make it, by the time the first extra work must start: a sous chef or the executive chef raises it, and the extra is planned on the board as it stands, pegged to the line (`demand.revised`). Past that time, the register asks for a cap instead: the app takes no order past it, and every pickup already promised is kept. Pickups go into twelve cubbies a 15-minute slot, first come, first served: a full slot offers the next with a cubby free. **Kitchen time by concept** splits every equipment and cook minute of the day across the concepts by the work pegged to their orders (a component shared with other outlets is split by how much of it each order takes), with counter minutes for what is built to order, and adds back up to the day. Rice and fruit boats are made on the hall's own floor and never ride the lift; what a dish built to order takes from its own floor is due 15 minutes before service, not before a run.
- **Station setups** (the tower). Each concept, and the cookbook shelf, has a setup sheet: where everything goes, with the state of what it places (an item by its next order, a component by its work today), the checks before it opens, and what to keep in mind. It is signed once every check is ticked, by a cook or a chef (`station.opened`). From 45 minutes before a station opens, the register carries it until it is signed; once its time has passed, it says it is not set. **The cookbook shelf** turns its theme each month, through the year's six (fermentation, edible flowers, tea, winter citrus, breads of the world, the craft of hospitality). A new month with last month's theme on the shelf is on the register; a sous chef, the executive chef or the culinary director changes it (`theme.changed`).
- **The build rule** (the tower). The fruit boat names its build: two primary fruits, one accent, one herb, one floral garnish, and a citrus mist if wanted. The rule is checked from the recipe's own lines each time it changes: the two heaviest fruits are the primaries, and an accent weighs no more than half the lighter of them. The recipe page shows each part, what fills it, and whether it holds; a recipe that breaks its build goes on the register.
- **Infused water** (the tower). A cucumber and mint concentrate is steeped in the hot hub below 70 °C (mint steeped hotter turns bitter), strained through a cloth, blast chilled and frozen flat in labeled 1-liter blocks that keep a month; a batch starts the afternoon before it is needed, so it is frozen solid by morning. Dispensers of 7.6 liters are built at the bar the same day, two blocks to each, filtered water to the fill line, ice to the shoulder, cucumber ribbons pressed to the glass and mint on top. The dispenser carries its build and its standard, and its label leads with the water.
- **Recipes** is the graph from purchased material to what is served. **Map** follows every line down to what is bought, with each allergen's path ("Lemon-tahini dressing › Tahini"). A variant records only what it changes. **Scale** splits a job into validated batches and never multiplies a chef-set line (salt, yeast) past one batch, then explodes it to raw material and cost. **Where used** and **Versions**, where the director or the executive chef approves a draft.
- **Stock**. **Order**: proposals by supplier and cutoff, each line through the eight-step resolution sequence (demand, explode, net, safety stock, net requirement, usable yield, supplier, whole cases), with the case range across tomorrow's forecast. Purchasing approves up to $2,500 and sends; the executive chef approves above it. **On hand**: every lot with its two clocks, first expiring first. **Receive**: one line at a time; a cold line is probed, and over its limit accept is not offered. **Waste**: what was thrown away, why, and its value at cost.
- **Scan**, the corner key, reads a lot label or a delivery note. A camera stands in as a list.
- **The lotus**, Ask OUI CHEF, answers nine questions from this device, twelve in the tower: what limits us today, whether 30 more conference bowls fit at 12:30 (in the tower, with the lift run it would take), what we are short of, which dishes carry sesame and from where, why we are ordering chicken, this week's waste, what the counters should start with tomorrow, what a conference bowl costs, and in the hotel the in-room promise to floor 14, in the tower whether lunch will be on its floors by 11, what our labels may claim, whether order ahead is running to plan, and which concept takes the most kitchen time.
- **The house**: the places, the reserve floor (the director sets the house default, an executive chef a resource's own), the sample site, the ledger, and how the kitchen thinks. Each site keeps its own record on the device; switching asks you to sign in again there.

### How it decides

- **The planner.** Demand by origin and commitment (a banquet guarantee is committed; tomorrow's brunch is a forecast with a range) is exploded level by level. At each component the gross requirement is netted against stock still safe when it is needed, rounded to a batch the kitchen has validated, and scheduled backward from the moment it is needed on the one resource that limits it. A start before the kitchen opens moves to the evening before. Today and tomorrow are planned on one set of calendars, so tomorrow's work cannot take today's oven.
- **Two clocks.** Every lot carries best quality and safety apart. Past best quality is a decision (use it first); past safety is a discard.
- **The register's rules.** Safety: a lot near its safety window, a cooling log due or missing, a cold lot received with no reading. Promise: a batch due to start within 45 minutes (batches of one work order due together are one item), a shortage for today, a transfer unconfirmed for an hour, a resource asked for a fifth more than it holds in an hour of the next four, a delivery 30 minutes late. Money: orders within two hours of cutoff are their own items; the rest of the day's are one. Waste: lots past best quality, trays out more than 90 minutes, a batch that yielded short. Record: a recipe version waiting for approval, a declared claim the graph does not hold, a station setup not signed, last month's theme still on the shelf, a recipe that breaks its build. A lot that is not the standard and would break a claim is a promise, and so is an order-ahead line running ahead of its plan.
- **Claim tags.** Every figure says what it is: observed, calculated, forecast, validated, committed, experimental or not recorded. The weakest input decides.

### Events

Production writes to the same hash-chained ledger as TABLESIDE, in the six groups of the intelligence architecture plus the house's own: material (`lot.received`, `lot.rejected`, `lot.transformed`, `lot.recovered`, `waste.recorded`), production (`workorder.planned`, `workorder.released`, `batch.started`, `batch.completed`, `demand.revised`), capacity (`capacity.reserved`, `reserve.changed`), quality (`temp.logged`, `control.failed`, `hold.placed`, `hold.released`), procurement (`purchase.approved`, `purchase.placed`, `delivery.confirmed`), fulfillment (`transfer.dispatched` with its lift and carts, `transfer.received`, `fulfillment.promised`, `tray.collected`, `availability.changed` with an order-ahead cap, `station.opened`), planning (`par.set`, `buffer.changed`, `workorder.cancelled`) and the house (`recipe.versioned`, `recipe.approved`, `decision.recorded`, `theme.changed`). Payloads carry ids, quantities and readings, never a name.

### What is simulated

- The morning before 9:10 AM is played from the plan the app computes, so every batch, lot and event on screen comes from the same code that runs live. One tray of vegetables came out short and one cooling log was missed, on purpose.
- Passkeys, the camera, suppliers' systems and the outlets' counters. A transfer the counter never confirmed can be recorded by a sous chef, signed as themselves.
- No model is called. The lotus computes its answers from this device.

### Judgment calls worth a look

- **The planner schedules on one resource per recipe.** Overload on the others (the blast chiller at 10 AM, when four batches want two shelves) is raised in the register with a way out, not silently prevented.
- **What if plans without netting stock**, because what is on hand is already promised to the board.
- **Floors and yields are written as so many of every 100**, never as a percentage.
- **The lift is planned as one shared calendar, by phase.** A run that needs more carts than its phase allows moves to an earlier phase; inside the peak, a late run is shown landing one cart at a time. Ride times are a simple rule (two minutes plus a quarter minute a floor), standing in for a building's measured times.
- **Pars use the same weekday, weighted 1 to 8**, and a sold-out day is flagged rather than corrected: the count on those days is what there was, not what was wanted.
- **A claim is checked by weight of what goes in**, a litre counted as a kilo and a piece by its usual weight; a batch's own lots decide when it was traced, the house's products when not. Organic is floored, never rounded up to 70.
- **The scrub is sold where coffee is**, in the lobby café, and its jars ride lift A as finished goods, sealed. It is a made-up formula; a real one would follow cosmetic rules, not food rules.
- **The kale example from the brief is in the data**: the whole-bunch case is cheaper per kilo bought and dearer per kilo used ($12.31 against $10.59), and the ordering picks by usable cost.

## F&BI COMMAND

The layer above the dining room and the kitchen: one building read across every outlet. Sales against budget and last year, where the day will close and how sure that is, labor against demand, and what each menu item is doing, each by a stated rule. It reads the same sample tower as OUI CHEF: a lobby café, a market hall with five stations, a bistro, micro markets on eight floors, executive dining, and a conference center that runs from banquet event orders. The figures, schedule and people are made up.

It is one self-contained file, `command.html`, on the same platform: the same door, frame, ten styles, ledger and lotus.

### Open it

Open `command.html`, choose **Continue with QUID**, and pick a person.

| Person | Role | Seat | Outlets | Lands on |
|---|---|---|---|---|
| Priya S. | Director of food and beverage | Director | Every outlet | Today |
| Owen T. | Retail manager | Manager | Market hall, lobby café, micro markets | Today |
| Grace L. | Dining and catering manager | Manager | Bistro, executive dining, conference center | Labor |
| Sam W. | Finance analyst | Analyst | Reads every outlet | Menu |

The demo opens at 1:40 PM on a weekday (on a weekend, the Friday before) and runs in real time. **Leaf → Restart the afternoon** resets it. The 49 people on the schedule carry the safe fields only: first name and last initial, role, proficiency, where they are trained, availability, and the hours they work this week.

### What it does

- **Today.** The building in three figures (sales so far against budget to this hour, the forecast close with its confidence, labor of every 100 of sales against target), then what needs a person, in order of severity (high, medium, low, then opportunity). Each item says what, by when, from what evidence, and who owns it: the manager of its outlet, or the director. A manager or the director takes it (`alert.assigned`) and closes it (`alert.resolved`, reopened by a reversal). Below: each outlet's status (on track, watch, at risk) and the dayparts against last year.
- **Outlets.** Retail by the hour (in so far, the rest of the forecast outlined, last year as a tick), a table of every outlet against budget and last year to this hour, then one outlet at a time: its range, guests and average check against a usual day, the people on now, its dayparts, and the people each half hour needs. The market hall shows its stations; the conference center its banquet event orders.
- **Labor.** Who is on against who is needed, outlet by outlet. **Moves**: someone trained at both outlets, from one with a person to spare to one a person short, for an hour or more, never leaving either without a certified member on. Applying one is signed (`shift.reassigned`) and undone by a reversal; labor cost follows the person. Then staff to demand by the half hour, overtime ahead (over 40 hours this week, as scheduled, against last week), open shifts and who could take them without passing 40 (`shift.offered`), compliance (meal breaks, food handler cards due within 30 days, hours ahead with no certified member on), training coverage by role, and pay by role, open to every seat.
- **Menu.** Every item labeled by one rule: popular (four weeks of units at least 70 of every 100 of the outlet's average item) and profitable (a margin at or above the outlet's average, weighted by units) make a hero item; popular only, a traffic driver; profitable only, a hidden gem; neither, a cut candidate. Signs of change come first: menu fatigue (popular, three weeks running down, and down 15 of every 100 in all), then rising star (up 15 of every 100 on the four weeks before, not already a hero). Each item shows its eight weeks, why it carries its label, and what to do; a manager sends it to the culinary team with its label (`item.flagged`). **Grab and go today**: sold so far against the par, and when an item will run out.
- **Brief**, the corner key: the day as plain text, ready to copy into a message or a report.
- **The lotus**, Ask F&BI, answers eight questions: where today will close, which outlet needs help first, who could move to cover a gap, why the weakest outlet is under budget (fewer guests or a smaller check), what will sell out, who is heading into overtime, which items the culinary team should look at, and how today compares with last year.

### How it decides

- **Read up to the clock, never past it.** The point of sale sends each hour as it closes (`sales.closed`), the banquet system each event as it is served (`event.served`), the time clock each break as it is taken (`break.recorded`). The sample holds the whole day; the app reads only what has arrived.
- **The forecast close.** An outlet's pace is where it has got to against where a usual day (the last eight same weekdays) has got to by now. The rest of the usual day is run at half that gap: rest = (usual day − usual so far) × (1 + (pace − 1) / 2). The range is the rest of the day's own spread over the eight weeks, at 80 of every 100 (1.28 spreads), widened by half the pace's distance from usual. Confidence is high within 4 of every 100 of the close, medium within 9, low beyond. The building adds its outlets' closes, and their ranges as independent spreads. The conference center's close is its banquet orders, committed.
- **Status.** On track at 2 or fewer of every 100 under budget, watch to 6, at risk beyond. Labor 3 points or more over target makes an outlet at least watch.
- **The need.** A half hour needs its forecast transactions over what one labor hour serves at that outlet, never fewer than the outlet's floor; before and after opening the crew is preparing or closing and is not counted against a need. A banquet needs one attendant for every 25 guests from an hour before it starts to half an hour after.
- **Overtime and breaks.** The week is hours worked before today, today's paid hours (a shift of six hours or more has a half-hour unpaid meal) and what is scheduled after; over 40 is overtime, paid at one and a half. A meal break is due by the end of the fifth hour of a shift of six hours or more; one not on the time clock is overdue, and missed once the shift has ended, written down by the manager (`break.missed`).
- **Claim tags.** Observed, calculated, forecast, committed, inferred or not recorded. The weakest input decides.

### What is simulated

- The point of sale, the banquet system and the time clock. Their events are written to the ledger as the clock passes them, from a sample day made at the start.
- Three people missed or are late for their meal break on purpose, the bistro runs under budget with labor over target, the market hall is a person short late in the afternoon, and the micro markets' wrap sells out by mid-afternoon.
- No model is called. The lotus computes its answers from this device.
- **Not built yet:** catering room maps, building use, file upload, and signage.

## POCKET OPS

The physical execution layer of Pocket Rocket: how a change to a dish, a drink, a program, a campaign, an event or a price reaches every screen, card, pan, shelf strip, recipe, briefing and kit in the building, checked, approved, printed, installed, taught and verified before an outlet opens. It reads the same sample tower as OUI CHEF and F&BI COMMAND. The people, rooms and figures are made up.

It is one self-contained file, `pocketops.html`, on the same platform: the same door, frame, ten styles, ledger and lotus.

### Open it

Open `pocketops.html`, choose **Continue with QUID**, and pick a person.

| Person | Role | Approves | Lands on |
|---|---|---|---|
| Nadia R. | Front-of-house manager, publishing owner | Front of house, editorial, catering | Proof |
| Theo M. | Executive chef | Culinary | Kits |
| Hana P. | Food safety lead, allergen reviewer | Food safety | Proof |
| Ari D. | Creative lead, brand and programs | Brand, editorial | Kits |
| Priya S. | Director of food and beverage | Commercial, operations | Ready |
| Kai B. | Juice bar attendant, market hall | Nothing | Learn |

The demo opens at 4:00 PM on a Monday to Thursday, when tomorrow's proof is waiting, and runs in real time. **Leaf → Skip to tomorrow's opening** moves the clock to 6:15 AM, and **Skip an hour** moves it on from there, so the whole cycle runs on one device. **Leaf → Restart the afternoon** resets it.

### One parent record

Each of the eight changes tomorrow is an **Experience Master**: a grain bowl whose allergen information changes, a new pear ginger fizz, a reading table in the lobby café, a citrus campaign, a lunch buffet for 120 that moves rooms, three micro market prices, and the bistro and executive lunch menus. Each holds the approved version and the next one. Every output (22 kinds, from the menu board and the kiosk to the pan label, the allergen card, the recipe in OUI CHEF, the forecast in F&BI, the training card and the kit) is generated from it, across 39 screens and 21 print positions.

A revision is compared with the approved version field by field. Only the outputs that read a changed field are **remade**; the rest are **carried forward** as approved, and the impact assessment says which is which.

### What it does

- **Proof.** Tomorrow's changes, then the Daily Proof by outlet. A record is one line on a screen or one printed piece. Only a change asks for a person: each change class has its approvers (a spelling correction needs the front of house or editorial, a photograph brand, an allergen food safety, a price commercial, a room catering), and an approval is signed against the content it saw, so a change after approval asks again. What did not change is confirmed for a whole outlet in one act (`group.confirmed`). An allergen change is **held**, whole, until food safety verifies it: every surface, card, pan and the kitchen stay on the version in use. Publishing is blocked until every unchanged group is confirmed. **Screens** shows each display's state (unchanged, waiting, scheduled, delivered but not acknowledged, acknowledged, showing and verified); an offline screen is never shown as updated, and a printed room sign is queued to stand in for it. **Print** is the print center: pieces, sheets by stock, what comes down, and each job from queued to printed to installed.
- **Ready.** Opening readiness for each of six outlets, ten checks each: menu and pricing, food safety and allergen integrity are **gates** that must pass before an outlet is released; digital displays, physical signage, culinary readiness, physical assets, team readiness, visual merchandising and the guest walk are released as exceptions, each with an owner. Before opening it lists the checks still to do; after, the exceptions. The camera compares the reading table with its approved plan and proposes differences; a person puts each right or dismisses it. Below: the day's cycle (2:00 PM submit, 5:00 PM publish, the opening shift prints, installs and verifies), the Hospitality Dexterity Index and the twelve QA domains.
- **Kits.** Each master's kit, generated from it: an item's operating kit, the reading table's bill of materials across the eight asset families (physical, printed, digital, culinary, training, spatial, quality, cultural) with its approved top-down plan, the campaign's and the event's kits. A missing object is **reserved from what the building owns** before anything is bought (`asset.allocated`, undone by a reversal). The featured book is on order, so Ari can feature one on hand, which changes the master and asks the front of house to approve again. **Assets** is the universal register: 28 reusable objects, each with where it is kept, condition, care, replacement cost and its place in an eight-state lifecycle (specified, acquired, registered, allocated, deployed, inspected, recovered, redeployed).
- **Learn.** "What's new tomorrow": the delta cards T01 to T12 generate from approved changes, live only once a change is approved. A card is read at clock-in, or on Kai's own seat; a drink a guest is served is made only after a demonstration the chef signs. Nothing is taught from a held change. The manager's view shows the cards, who has read them and the demonstrations to sign.
- **The lotus**, Ask Pocket Rocket, answers eight questions: what needs me now, what is held and why, what the grain bowl change touches, what prints for the opening, which outlet is furthest from opening, which screens are not answering, what the reading table needs to buy, and whether guests enjoyed the new items.
- **Library**, the corner key: the master library: the Experience Masters, surface types, print stocks, kinds of change and the asset families.

### How it decides

- **A missed change is not an error.** A change not published by 5:00 PM can still go out at once until an outlet's opening shift starts. After that it does not launch there tomorrow: the shift opens on the version in use, whole, and no screen, card or check claims it.
- **Delivery and proof.** Published content goes to each screen and system at 5:00 PM, or at once when published later. A screen that answers acknowledges it (`publication.acknowledged`); at the outlet's opening it reports playback (`publication.verified`). Prints are made by the opening shift and installed by it at the served outlets, the lobby's tents and the micro markets; in the market hall and the lobby café a person installs and confirms each job (`print.installed`).
- **Release.** An outlet is released (`outlet.released`) once its opening shift has started and every gate passes, by its manager or, at the bistro, the conference center and executive dining, by the lead who opens it. A failing gate is never outweighed.
- **Dexterity.** Accuracy (published records verified against all records changed), safety (a gate: passing or not), visibility, enjoyment, agility and dexterity. Sales are never treated as enjoyment: until voluntary guest feedback exists, enjoyment is **not recorded**.
- **Claim tags.** Verified, calculated, committed, forecast, inferred or not recorded. The weakest input decides.
- **Time.** Steps run in time order and never before the act that made them due, so the ledger reads forward and its chain verifies.

### What is simulated

- The screens, print devices, the camera and the systems that receive content (OUI CHEF production, the F&BI forecast, training, the library, the captain's tablet). Their events are written to the ledger as the clock passes them. Integrations are shown as candidates only; none is connected.
- One conference room display stops answering at 3:45 PM on purpose. One camera proposal is a real difference and one is not.
- No model is called. The lotus computes its answers from this device.
- **Not built yet:** the campaign kit's twelve packages beyond what the citrus campaign needs, the Awareness pass's twenty screens beyond the six outlets here, imposition files, and a real building audit.

## Fingertip Home

A touch-first sample of the consolidated Home Screen and the corner keys. The four apps are reached by touch alone. You press, hold, slide, swipe, drag and lift; nothing needs a small target or a second hand. It runs on its own sample lunch hour. The people, tables and figures are made up, and it shares no record with the other apps.

It is one self-contained file, `fingertip.html`, built from `src/touch/` with the platform's tokens, the five Lilli looks (Black Pearl, Beyond, Mariana, Old Money, Ivory & Champagne), the approved marks and the typefaces.

### Open it

Open `fingertip.html` on a phone. Hold the orb until it fills, then lift. Sound and haptics start from that first touch.

### The corner keys

| Key | Tap | Hold (550 ms) or flick out of it |
|---|---|---|
| Leaf, bottom left | Home. Two taps go back | Every app: slide to one, lift to open |
| Invite, top left | Invite a teammate | Invite, hand to a guest, share this view |
| Pearl, top right | You: look, haptics, sound, motion, the feel test | The five looks, shown live as you slide over them |
| Lotus, bottom right | Ask | The four questions |

- A flick of more than 13 px out of a key opens it at once. A hold released on the key keeps it open for taps.
- The choices fan along the arc your thumb draws from that corner, 58 px apart.
- The scrim leaves a lit hole around the key you are holding.

### The gestures

- **Home.** The pulse: four rings, one for each app. Slide a finger around them to read each one. Below it, a deck of four cards, one for each app. Between the keys, the rail: slide along it, and a pause of 750 ms opens the app you are on.
- **Floor.** Swipe a table right when it is handled, or left to call a manager, with undo. A swipe arms at 89 px and stretches past 144.
- **Kitchen.** The dish that runs out first leads. Turn the wheel to how many to fire. It starts on the number that carries that dish through lunch. Then hold the long key.
- **Building.** Drag people onto an outlet. Each outlet shows its line in ten minutes. Then hold to send the moves.
- **Tomorrow.** Swipe each change right to approve it or left to hold it. Then hold to publish.
- **Hold to commit.** The key fills over one second (publishing takes 1.3), and the lift commits. Lift early and nothing happens.
- **Back.** Drag from the left edge. It follows your finger and goes back past 90 px or on a quick flick.
- **Reach.** Pull the top of any view down past 89 px. The frame lowers so the top keys come to your thumb. Tap above it to raise it.
- **Sheets.** Drag down 120 px, or flick, to let one go.

### Haptics and sound

- **iPhone.** Safari has no vibration call, so the tap comes from a real switch, as on the ONEARTH Welcome Studio. A hidden switch is clicked in the same instant as your own touch, never from a timer, so the tap you feel arrives when you lift.
- **Android.** `navigator.vibrate`.
- **The grammar.** A tap is 6 ms and a move between places 8 ms. A choice is a double tap. A commitment is a triple. A detent is 3 ms and marks each step of a slide.
- **Detents on iPhone.** They are silent while you slide, because no touch of yours is there to carry them.
- **Method.** **You → On iPhone, the tap comes from** offers the same instant (A, the default), or a real switch laid under each key, card and long key (B).
- **The feel test.** It has four pads, as in the Black Pearl haptics test, so the methods can be compared by hand.
- **Sound.** A short glassy ring on each touch and a soft harp on each commitment, made on the device. Sound is muted with the shared Lilli key, so every Lilli page on the device hears the same choice.
- **Motion.** It is still at rest. Light follows your finger, and the keys answer with a spring. **Still** in You, or the system's reduced-motion setting, takes the movement away.

### What is simulated

- **The lunch hour.** It is a fixed sample from 11:42 AM: five tables, six items in the kitchen, four outlets, three people who can move and three changes for tomorrow.
- **Integrations.** Nothing is sent. Invite, share and publish only say what they would do.
- **Haptics on a desktop.** They do nothing; a phone is needed to feel them.

## Asset Manager

The Asset Manager is its own app, beside Pocket Ops, LAD Studio and MA|KR. Pocket Ops keeps the day-to-day work of using and caring for assets. This is a touch-first sample of it, built on the same frame as Fingertip Home. It manages every asset end to end, from the need that starts it to its recovery, in one closed loop. The sample runs on its own morning. The objects, machines, probes, people and figures are made up, and it shares no record with the other apps.

It is one self-contained file, `assets.html`.

### Open it

Open `assets.html` on a phone. Hold the orb until it fills, then lift. Home has four places, a ring for each, and the asset types under the deck.

### The four places

| Place | What it keeps | Its ring |
|---|---|---|
| Supply | The closed loop: the whole life of every asset, its stock and where its materials come from | Material sources verified, of seven |
| Cold | Refrigeration: each unit's temperature, its history and its alarms | Units in range, of four |
| Probes | Thermometers: each probe's ice-water check and the probe log | Probes in date, of four |
| Equipment | Machines: each one's service, parts, warranty and expected life | Machines in date, of seven |

Each place leads with what it asks of you, and its long key does the next thing it needs.

### Supply

- **The closed loop.** Twelve stages in a ring, from Intelligence to Recovery, with the app that works at each. Slide a finger around it to read each stage and what stands there. Lift, and it settles. Recovery sits next to Intelligence: what comes back meets the next need before anything new is bought.
- **Stock.** Each item counted five ways: on hand, reserved, available to promise, inbound and unavailable. A piece made to order shows its lead time instead.
- **Where materials come from.** Each source passes four steps: not established, brand named, supplier known, verified. Swipe right to take it one step on, and left to leave it. Both can be undone.
- **The records.** The chair, the glass, the table and the cooler. Tap one to open it. Back returns to Supply.
- **The long key.** It sends the three chipped coupes to glass recycling, and they move to Recovery.

### Cold

- **Units.** The walk-in cooler, the reach-in freezer, the prep cooler and the beverage cooler. Each has a gauge: its safe band, today's range and now.
- **History.** Twenty-four hours, a reading every quarter hour, with its events: a delivery, the hour it went above 41°F, the alarm. Slide a finger along it to read any quarter hour. Below it, the last seven days.
- **An alarm.** The walk-in's door gasket is torn and it reads 43°F. The steps:
  1. Probe the food. P2 failed its check, so the reading is taken with P1.
  2. Close the door. Undo opens it again.
  3. Wait for 41°F. The walk-in comes down a degree at a time.
  4. Hold the long key to close the alarm. The excursion stays in its history.
- **The beverage cooler.** Its unit opens the cooler's full record.

### Probes

- **The check.** Each probe is checked in ice water at 32°F. Swipe right to adjust it and check it again, and left to take it out of service.
- **Readings taken again.** Readings a failed probe took are taken again with a good one. The first stays in the log, marked.
- **The long key.** It signs the probe log once every probe is checked or retired.

### Equipment

- **Machines.** Seven, the one past its service first: what it is, its age against the life its maker expects, its warranty, its service history and its technician.
- **Parts.** What is on hand and what is reserved for the next service. A part on order holds the machine until it arrives.
- **The long key.** It logs the next service, and the part it uses comes off the shelf. A machine's own sheet has one too.

### Asset types

Every asset is filed under a type, and Home lists them under the deck. Tap one to see what is filed under it, and tap an entry to open it.

- **Procurement & Product.** The cycle. Every asset starts here, bought or made. The steps:
  1. A need
  2. Check what is owned
  3. Buy or make
  4. Check it
  5. Register by type

  The sample files three things here: the chair (a design), the table pieces not yet checked or made, and Saturday's request for 24 coupes.
- **Furniture.** The table pieces checked as built.
- **Glassware.** The two lots of coupes.
- **Equipment.** The seven machines. Each opens its own sheet.

Work moves things between types. When Lot B fills Saturday's request, the request closes and nothing is bought. When piece 05 is verified, it leaves Procurement & Product and moves to Furniture.

### The four records

| Record | How it came to be | Where it is | What it asks of you |
|---|---|---|---|
| Oak reading chair. Procurement & Product | Designed first (pipeline B) | M3 Parametric. Stage 3, Prototyping | Rights for the cane texture, three checks, then a hold to make it Engineered |
| Ribbed coupe glass. Glassware | Digitized from the real one (pipeline A) | M2 Spatial. Stage 9, Utilization. Counted by lot | Use the 24 in storage for Saturday before anyone buys new |
| Lava side table, MA\|KR LUXE. Procurement & Product; checked pieces in Furniture | Designed first | M5 Production master. Stage 6, Manufacturing. An edition of 10 | Check piece 05 against the master |
| Beverage cooler. Equipment | Bought in | M2 Spatial. Stage 10, Maintenance. A live twin | Restock against the planogram, and log the coil cleaning |

### What every record shows

- **What it asks of you.** One line with its claim tag, taken from whatever blocks the record first.
- **Who it is.** Its code, revision, family and size, and where it is in its life: one of the twelve stages, with the app that works on it there.
- **The maturity ladder.** M0 Reference to M6 As built. Slide a finger along it to read each level and what that level allows. Lift, and it settles back on where the record is.
- **Representations.** Each file gives the revision it was made from and its state: available, under review, failed, rejected, out of date or waiting. Tap one to see why, what it may be used for, and the fix.
- **The thread.** Family, design, revision, variant, batch, physical pieces, placement, and the events in the record.
- **The material passport.** Each part, its material, and how it comes back.
- **Who reads this record.** The same record as LAD HOME, LAD Studio, MA|KR, PLYMR, Pocket Ops, Awareness, LiQUID OS and QUID each see it. Swipe across.
- **May be used for.** What the record's level allows, and the level each other use needs.
- **The Universal Object Protocol.** Eleven fields: identity, units, coordinates, geometry, materials, parts, provenance, rights, approval, versions and uses.

### The gestures

- **Swipe a row.** A check, a source, a probe, a shelf or a step. Right does it, and left leaves it or flags it. Both can be undone.
- **Hold the long key.** It opens only once the work is done. Lift early and nothing happens. Held before then, it says what is left.
- **Slide along.** The closed loop, a unit's history and the maturity ladder read under the finger and settle when you lift.
- **A revision.** Raise the chair's seat 2 cm and it becomes Rev 4:
  - files that read the shape go out of date
  - textures carry forward
  - the CAD (computer-aided design) drawing waits
  - the chair drops back to M3

  Undo puts Rev 3 back.
- **Drag a lot.** Drag it onto the reception. The lot in service is refused. The lot in storage lands, and the long key allocates it.
- **Tap a piece.** Each made piece of the table is its own record: where it is, its condition, and how it comes back.
- **Back.** Back, or a drag from the left edge, returns to the place a record was opened from, then Home.
- **The lotus.** Six questions:
  - What needs me next
  - What ran warm today
  - What do we own already
  - What can be bought today
  - How does each come apart
  - Where is each in its life

### One frame, two apps

- **The shared frame.**
  - `src/touch/frame.html` is the page and the shared styles.
  - `feel.js` holds the looks, haptics, sound and small helpers.
  - `frame.js` holds the corner keys, fans, rail, rings, deck, sheets, swipe rows, long key, drag, edge back and reach. A view beyond the rail, such as a record, opens from where you are, and back returns there.
- **Each app.** It adds a script and a style sheet: `fingertip.js` and `fingertip.css`, or `assets.js` and `assets.css`. Through these, it tells the frame:
  - its apps, rings and asks
  - its views and long keys
  - what a swipe means
  - its own gestures and its arrival
- **The build.** `build.mjs` joins `feel.js`, the app and `frame.js` into one script, and inlines the images in `src/touch/img/` that the app names.

### What is simulated

- **The morning.** A fixed sample from 10:48 AM: four places, four records, seven machines, four probes and one sample person.
- **Temperatures.** The history is made from a fixed curve and its events. Once the door is closed, the walk-in comes down a degree every second or so.
- **Files.** Nothing is made or converted. Remaking a file takes a moment and says so.
- **Images.** The three reference images are crops from the LAD Studio, Pocket Ops and MA|KR boards.
- **Integrations.** Nothing is sent. Invite and share only say what they would do.

## Tests

They need Playwright and the built files.

- `node tests/walkthrough.js` is a scripted click-through of both roles with 997 checks: key geometry, 44 px tap targets, the steps of service, TABLESIDE PRO and its seat rules, the staffing rules, all ten styles, every view and setting, identity rules, event fields, voice (no exclamation marks, no stray values, no truncated ids).
- `node tests/stress.js` is a random-tap run of 4,800 actions across four roles, auditing the chain, the ledger for personal data, the step and table states, and the frame for overflow.
- `node tests/ouichef.js` walks OUI CHEF (the hotel) through every seat with 370 checks: the frame, the register and its order, setting aside and bringing back, cooling and receiving temperatures, starting and finishing batches, a failed control and its hold, capacity and what if, the recipe graph and its allergen paths, scaling, ordering and its eight steps, approval limits, receiving and refusing, waste, version approval, the floor, every answer of the lotus, the ledger, voice and tap targets.
- `node tests/ouichef-sites.js` runs both sites with 361 checks: the hotel's pars, the switch and back (each site keeps its own record, and the hotel is untouched by the tower's standard and claims), the tower's sourcing standard, claims checked by weight and through a batch's own lots, labels and printing, the food guards, recovered grounds (and their sheet closing once recorded), a drink scaled on its own, the bar's builds and its mise en place run, and the tower's lift plan (every run lands in time, in a phase that allows its carts, never two at once, nothing up at night, lunch built by 11, work due before its run), sending and receiving a run, what if with the lift, add-ons and their allergens, the par arithmetic and compounding, who may move which buffer, sending pars to tomorrow's plan, the food hall (each line's channel, the pace worked from the curve, the register's raise in time, the pickup shelf never over its cubbies, kitchen time by concept adding back up to the day, a cook signing a setup only once it is checked and never raising a plan, the raise and its work orders, the shelf's theme, the build rule held and broken, the infused water's blocks and dispensers, and the hotel with no hall), every answer of the lotus, voice and tap targets.
- `node tests/command.js` walks F&BI COMMAND with 323 checks: no client name anywhere in the build, the frame and the four seats, the forecast close, its range and confidence worked again from the raw sample, status by budget and labor, the forecast never reading an hour that has not happened, the need by the half hour and for a banquet, who is on, the one move and its rule, labor cost following a move while the building's total holds, overtime, cards and breaks, who may act where, taking, closing and reopening, recording a late break and writing down a missed one, offering an open shift, every menu label against the stated rule, grab and go, the brief, every answer of the lotus, the clock running two hours on, the ledger, voice and tap targets.
- `node tests/command-stress.js` is a random-tap run of 4,000 actions across the four seats, with the clock jumping a quarter hour at a time, auditing the chain, signatures, names in the ledger, nothing read ahead of the clock, the moves, the headcount and labor cost across moves, stray values and the frame.
- `node tests/pocketops.js` walks POCKET OPS with 381 checks: no client, vendor or building name anywhere in the build, the six seats and their safe fields, the clock, the change engine worked again by hand (what each revision remakes and carries forward), records and their sums, the proof, screens and print, an approval bound to its content and undone, publishing blocked until every unchanged group is confirmed, the allergen hold lifted by food safety, reserving and swapping (and the approvals it makes stale), Kai's card and the signed demonstration, publication and its seventeen jobs, the clock to tomorrow's opening (a forward ledger, delivery at 5:00 PM, the offline screen never acknowledged), the gates and releasing with exceptions, the camera's proposals, the served outlets released by their leads, the lotus, the library, the ledger, voice and tap targets.
- `node tests/pocketops-stress.js` runs other afternoons with 2,561 checks: nothing approved (every outlet opens on today's versions and nothing claims a change), a late publication with the allergen change never verified, a change after publication published again, every sheet for every seat at 4:00 PM, at opening and at noon, all ten styles, and a reservation undone.
- `node tests/fingertip.js` walks Fingertip Home with 138 checks: arrival, each corner key held, flicked and tapped, the pearl's live preview, the rail and its pause, the rings read by touch, swipe rows and undo, the wheel and a batch fired, people dragged to outlets, hold to commit (lifting early does nothing), sheets let go by dragging, edge back, the leaf's double tap, reach, every setting kept, the feel test's switches, every look, three phone sizes, voice and tap targets.
- `node tests/assets.js` walks the Asset Manager with 359 checks: arrival, the four places and their rings, the asset types (the cycle's steps, what is filed under each type and how that moves, a machine's sheet), Supply (the closed loop read by sliding round it and back to the start, stock counted five ways, sources swiped one step on with undo, recovery), back to the place a record was opened from (by key and by the left edge), the chair's checks with undo, the long key held early and through, files remade and passed, a revision and its undo, the ladder read by sliding, the glass's lots (the one in service refused, the stored one allocated), Cold (the history read by sliding, the door closed and undone, the walk-in coming down, the alarm closed, the freezer's history, the cooler's record from its unit), Probes (retired, adjusted, readings taken again, the log signed), Equipment (machines in order, a sheet's own long key, parts used, a part not yet arrived), every lotus answer tagged, the invite, every look, three phone sizes (each place and each record, the long key's words, every fan inside the screen), voice and tap targets.
- `node tests/ouichef-stress.js hotel` and `node tests/ouichef-stress.js tower` are random-tap runs of 5,400 actions each across the six seats, auditing the chain, lots, batches, orders, signatures, names in the ledger, the lift plan, the pars, stray values and the frame.
- `node tests/wide.js` runs every app at a tablet and a desktop, in portrait and landscape, with 1,850 checks: the app fills the screen, the corner keys keep their corners, the middle row keeps to the middle, the door is one centered column, every tab of every seat (on the tablet in landscape) flows into columns with nothing wider than its column or the screen, 44 px targets, held sideways the rail of tab icons at the left edge, panes side by side and the sheet docked as an inspector, in portrait sheets from the bottom, the touch apps' Home (every card at once, the rail marking a card, the rings at the left in landscape), each place in columns, the fans inside the screen, the gestures in columns (sliding to read, a swipe, the long key, the left edge), and the screen turning and coming back to a phone.
- `VIEW=1180x820` before `node tests/stress.js`, `node tests/command-stress.js` or `node tests/ouichef-stress.js` runs that random-tap run at another size, such as a tablet or a desktop. A phone is the default.

## Working on it

```
src/
  platform/       the LiQUID front-end platform, shared by every app
    shell.html    page shell
    styles.css    the design system: tokens, the ten styles, components
    js/           utilities, the ledger and its core event types, icons, the UI kit, the door,
                  the house (ledger view, the lotus), and the runtime
    fonts/        the typefaces (OFL)
    brand/        approved mark files, untouched
  tableside/      the dining room
    js/           data, state, logic, screens, sheets, actions, and the shell hooks (40-shell.js)
    css/          the dining room's own styles, read after the platform's
  ouichef/        the back of house
    js/           shared data (02), each sample site (02a hotel, 02b tower, 02b2 the tower's standard,
                  claims, recovery and bar, 02b3 its food hall, 02c chooses one), state and each site's morning (03, 03b),
                  the production kernel (04-engine.js), operations, the lift flow (06), pars (06b),
                  labels and claims (07), the food hall (07b, its view 19), the tabs and their views, the house, actions, and the shell hooks
    css/          the kitchen's own styles
  command/        the building's command center
    js/           data (02), state and the sample day (03), the model: forecast, labor, menu and what needs a
                  person (04), the tabs (11 Today, 12 Outlets, 13 Labor, 14 Menu), the house, actions, and the shell hooks
    css/          the command center's own styles
  pocketops/      the operating environment
    js/           data (02: outlets, people, masters, outputs, change classes, surfaces, prints, assets, cards),
                  state and the sample afternoon (03), the model: the change engine, the proof, screens, print, kits,
                  training, readiness, dexterity and the clock (04), the tabs (11 Ready, 12 Proof, 13 Kits, 14 Learn),
                  the house, actions, and the shell hooks
    css/          its own styles
  touch/          the touch frame (frame.html, feel.js, frame.js) and its two apps: Fingertip Home (fingertip.js,
                  fingertip.css) and the Asset Manager (assets.js, assets.css, and its images in img/)
tests/            walkthrough and stress scripts for each app
  parts/          a module's own checks, run by the walkthrough from a fresh night
build.mjs         builds each app into one self-contained file: TABLESIDE into index.html, OUI CHEF into ouichef.html,
                  F&BI COMMAND into command.html, POCKET OPS into pocketops.html,
                  Fingertip Home into fingertip.html, the Asset Manager into assets.html
```

An app's scripts and the platform's are read in one file-name order: 00 to 09 are the platform's foundations, 10 to 89 the app, 99 the platform's runtime. An app tells the platform what differs through `SHELL` (the corner key, the lotus's name, the door line, the look, the boot) and adds its own event types to `EV`.

Edit files in `src/`, then run `node build.mjs`. There are no dependencies.
