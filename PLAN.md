# Bill Splitter — Plan

## Context
A bill splitter for your phone at a restaurant, built in plain HTML, CSS and JavaScript that runs locally (double-click `index.html`). We looked at Splitwise, Tricount, Settle Up and Tab, then settled these choices in the interview:

| Topic | Decision |
|---|---|
| Main use | Phone at the table, mobile-first |
| Tip | Percent field + preset buttons 15 / 18 / 20 / 25% |
| Tip base | Calculated on subtotal, **before tax** |
| Tax | Entered as a **dollar amount** from the receipt |
| Split modes | **Even** (number of people) and **Uneven** (each person enters the $ of their items) |
| Uneven math | Tax + tip shared in proportion to each person's items |
| Rounding | **Round each share up** to the next cent; any extra is shown as added to the tip |
| Memory | None, starts fresh every time |
| Style | Clean & minimal: white card, one accent color, big touch targets |
| Extras | No course requirements beyond HTML/CSS/JS |

## Files
- `bill-splitter/index.html`
- `bill-splitter/styles.css`
- `bill-splitter/script.js`
- `README.md`: add a short section on how to open the app

## Math
- `tip = subtotal × tip% / 100`, `grand = subtotal + tax + tip`
- Even: `each = ceilCents(grand / people)`
- Uneven: `owes = ceilCents(items + (items / subtotal) × (tax + tip))`
- `extra = sum of shares − grand`, shown as "+$0.01 added to tip" whenever it's more than 0
- `ceilCents(x) = Math.ceil(Math.round(x × 1000) / 10) / 100`. The inner round stops floating-point noise from bumping an exact amount up a cent.

## Tasks
Each task is small and can be checked in the browser before moving on.

1. **Scaffold files:** create the `bill-splitter/` folder with empty `index.html`, `styles.css` and `script.js`, linked together. Check: the page opens with no console errors.
2. **Basic form markup:** add inputs for Subtotal, Tax ($) and Tip (%), plus a results area with Tip, Grand total and Each person pays. Use `inputmode="decimal"` so phones show a number keypad.
3. **Mobile-first styling:** a centered white card, one accent color, inputs and buttons at least 44px tall, and a readable font size (16px or more, so iPhones don't zoom in on fields).
4. **Even split calculation:** add a Number of people field and live recalculation on `input`. Format money with `Intl.NumberFormat` in USD.
5. **Round-up logic:** add the `ceilCents` helper and the "extra added to tip" note. Check: $100 / 3 → $33.34 each, +$0.02 to tip.
6. **Tip preset buttons:** 15 / 18 / 20 / 25% buttons fill the tip field and highlight the active one. Typing a custom value clears the highlight.
7. **Validation:** show inline messages for a subtotal of 0 or less, a negative tax or tip, or people that isn't a whole number of 1 or more. Results show "—" instead of NaN.
8. **Split mode toggle:** an Even / Uneven segmented control that shows or hides the matching section.
9. **Uneven people list:** rows with a Name and an Items $ field, an "+ Add person" button and a ✕ to remove a row. Start with 2 rows and keep at least 1.
10. **Uneven calculation:** each person's total owed with tax and tip shared proportionally and rounded up, a results row per person, and an "Unassigned: $X" status line that turns green at $0.00 and warns otherwise.
11. **Reset button:** clears all fields, goes back to Even mode with 2 blank people rows, and clears the preset highlight.
12. **README + final test pass:** add a README section, then run through the checks below.

## Verification
Open `bill-splitter/index.html` in the in-app browser at phone width (375px) and check these cases:
- Even: $100 subtotal, $8 tax, 20% tip, 4 people gives tip $20.00, total $128.00, each $32.00
- Rounding: $100 subtotal, $0 tax, 0% tip, 3 people gives each $33.34 and "+$0.02 added to tip"
- Uneven: $100 subtotal, $10 tax, 20% tip, Ann $60 and Ben $40 gives Ann $78.00, Ben $52.00, unassigned $0.00 (green)
- Uneven where the items don't add up to the subtotal shows the unassigned warning
- Blank or invalid fields never show NaN
- The presets, the mode toggle, add/remove person and Reset all work
- The console shows no errors
