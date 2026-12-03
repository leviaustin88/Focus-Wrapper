# Tableside: server handheld redesign (mobile-first)

A working, click-through prototype of a server handheld for table and order management.
It is one file (`index.html`) with no dependencies, so you can open it on any phone or browser.
Add it to your home screen and it runs full-screen.

**Demo server codes:** `1234` (Alex), `5678` (Sam), `2468` (Jordan). Use **Reset demo data** in the ☰ menu to start over.

## The flow

`Sign in → Floor → Table → Guests → Order (seat by seat) → Review → Send → Check → Pay (guest-facing) → Receipt → Closed`

## What changed from the vendor's handheld proposal, and why

| Problem in the proposed flow | What this design does |
|---|---|
| Separate "Enter table number" screen with a long grid of numbers | **Floor map is home.** Tables are grouped by section and show status (mine, another server's, open, not sent), guest count, minutes seated and total. A **Table #** keypad is still in the thumb zone for speed, and it checks the number as you type. |
| Guest count "max at cap" | Shows the table's capacity. Numbers over capacity are amber: allowed but flagged, so a 5-top at a 4-top isn't blocked. |
| Category → sub-category → item drill-down (3+ taps per item) | **One screen to order.** A sticky seat bar, course chips, a horizontal category strip and section headers in one scrolling list. A search button finds any item in 2–3 letters. |
| "Advance Seat" buried in a quick-access menu; seat prompt *after* each item | **The seat is chosen before the item**, always visible, with a large **Next ›** button. Seat **T** (table/shared) covers apps and waters. Seats with items get a dot. |
| Modifiers need a double-click (reported bug) | **One tap adds the item.** Items that need a choice (temperature, milk, side) open the options sheet automatically, and the Add button stays locked until every required choice is made. The ⚙ button on each row opens options for any item. |
| Allergens on a separate page at the end of custom requests | **Allergies sit inside every item's options sheet.** The beverage list is separate (Tree Nuts, Coconut, Soy, Milk). They show in red on the check and print **inverted** on the kitchen ticket. |
| "Save Total" vs. "Send" confusion; small send button | Unsent items collect in a **Review** bar ("3 new items · $40.85"). **Send** is the biggest green button on the screen. Undo is available after every add. |
| Kitchen ticket should print by course, then seat ascending | Done. A ticket preview appears right after sending and can be reprinted from the check. |
| "View-Only Check… press Cancel Check to proceed" dead end | **There are no dead ends.** Another server's check opens read-only with a clear **Pick up** button and a working Back button. |
| Servers can't pick up other servers' tables; checks locked to their owner | **Pick up table** from the floor, the check or All checks. The check moves to you. |
| "View All Checks" hidden in the hamburger menu | **All checks** is on the floor dock, with Open/Closed tabs, a Mine filter and search by table, check # or server. |
| Can't print from the handheld; SOP is to walk to a terminal | **Print** to any named terminal (Host stand, Bar, Terrace, Expo) from the check. |
| Pay → Receipt → "return device" screens are disconnected | **Guest-facing pay mode** switches to a light theme so the guest knows it's their turn: tip (18/20/22% or none) → tap/insert → receipt (email, text, print, none) → "Please return this device". Split evenly works for multiple payments. |
| Modifier pricing rules (e.g. salad vs. frites, +$6) | Side choices carry their own price differences (e.g. "Frites + salad +$6", "Sub salad" at no charge). |

## Mobile ergonomics

- **Thumb zone:** every primary action (Send, Pay, Table #, Add) is in the bottom dock. Headers only hold navigation and status.
- **Tap targets:** 46–68 px throughout, with no hover-only or double-tap actions.
- **One-handed sheets:** options, guest count, table keypad and review all slide up from the bottom.
- **Safe areas:** works with notches and home indicators (`viewport-fit=cover`, `env(safe-area-inset-*)`).
- **Feedback:** haptic ticks on supported devices, toasts with Undo, live dollar totals on every button.
- **Dark theme** for the floor (matches the current terminal settings and is easy in dim rooms). Light theme for the guest-facing steps.
- **Persistent:** all state is saved in the browser (localStorage), so a refresh doesn't lose an order.

## Menu used in the demo

Built from the audit: Beverages (coffee, tea, waters/sodas/lemonade, milk by the glass with whole/oat/coconut), Breakfast, Lunch (plat du jour items folded in), All Day, Bakery, Sides (Frites $6), and Social Hour (weekly specials). Forced modifiers are included where the audit asked for them: Avocado Tartine (+egg $3), Bibb Salad (chicken/steak/lobster), Le Cobb (+steak), and ice/no ice on cold drinks.
