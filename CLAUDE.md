# Infected!

An interactive infection simulation Bill Mead built over a couple of weeks in 2021,
during the COVID-19 pandemic, before travelling to the east coast. Each person is a
radio button in a grid: checked = infected, disabled = dead. Infected people try to
infect their neighbours above, below, left and right each time interval, then recover,
die or stay sick according to the settings.

- **Repo:** github.com/wmmead/infected (remote uses the SSH alias `github-wmmead`)
- **Local:** /Users/wmmead/Desktop/infected

## Ground rules

- **Plain vanilla HTML, CSS and JavaScript.** No frameworks, libraries, build step or
  package manager. The only external files are normalize.css and the IBM Plex Mono font.
- Files: `index.html`, `styles.css`, `script.js` (one IIFE, `"use strict"`), `images/`.
- To run it: open `index.html`, or serve the folder
  (`python3 -m http.server 8765`) and test in the browser pane. A small viewport
  (about 340×260) gives a population of about 75, so whole runs finish in a minute or two.
- Commit or push only when Bill asks. Commit messages: short summary line, bullet
  details, `Co-Authored-By` trailer.
- **After every change, add an entry to the change log below**, and add anything worth
  teaching to the learnings section.

## How the simulation works

- `createRadioBtnRow()` fills the stage row by row; IDs are `r<row>p<position>`.
- Settings panel (`#infopanel1`) → `initialInfection()` → `startInterval()` →
  `transmitInfection()` walks a copy of the infected list (`intInfected`), checking each
  person's four neighbours (`neighborOf()`, `surroundingItem()`), then
  `processThisItem()` rolls recover / die / stay sick once the person has been sick for
  `illnessDuration` intervals.
- State lives in arrays (`population`, `healthy`, `infected`, `died`), the `sick` map
  (intervals sick per ID) and the radio buttons themselves. Timing is chains of
  `setTimeout` scaled by `speed`.
- End screens: `#infopanel4` everyone died, `#infopanel3` eradicated, `#infopanel5`
  everyone still alive is sick (shown once).
- Panels are modal `<dialog>`s opened with `showPanel()` and closed with `hidePanels()`;
  `#overlay` still draws the frosted background. Esc closes only the info (6) and
  settings (7) panels; the others need a choice.
- Keyboard: the grid is one tab stop (roving `tabindex`), arrow keys move, Space
  infects or heals. Sliders get `aria-valuetext` from `describeSliderValue()`.
- The browser pane follows the app's dark theme and darkens this page; test with
  its color scheme set to light.
- The ⚙ settings panel (`#infopanel7`) changes settings mid-run; its sliders are rebuilt
  from template functions each time it opens.

## Ideas not done yet

From the December 2026 review, roughly in order:

1. Separate the model from the view: a grid of plain objects plus one `render()`;
   `async`/`await` with a `sleep()` helper instead of nested timeouts; a Pause/Step button.
2. Rebuild the sliders with one reusable function and CSS custom properties (they find
   their parts by `childNodes` index now).
3. Audio with the Web Audio API: one `AudioContext`, short synthesized tones with
   envelopes, one pentatonic scale, at most one sound per event type per step, optional
   drone tied to the infected share. The sound button is in the HTML with `hidden`:
   remove that and keep `aria-pressed` in step when it works.
4. Features: a canvas line chart of healthy / infected / recovered / dead per interval,
   an immunity setting, settings saved in `localStorage` and the URL, recompute the grid
   on resize, restart without reloading, cap the ticker's length.

## Change log

Newest first.

### 2026-12-04: Accessibility

- The settings, info and menu icons are `<button>`s with names (`aria-label`); the
  sound button is hidden until it does something. Decorative images have `alt=""`.
- Panels are modal `<dialog>`s, named by their headings: focus moves in and returns,
  the page behind can't be reached, Esc closes the info and settings panels. The main
  button (or, on the long About panel, the heading) gets focus first.
- The grid: one tab stop, arrow keys move, Space infects or heals, each person is named
  "Row 3, person 7". The ticker is hidden from screen readers; the message area is a
  `role="status"` live region (time interval, initial infection).
- Sliders: names, no positive `tabindex`, `aria-valuetext` where the raw number isn't the
  meaning (death 98 → "2%", duration → "2 intervals", speed → "4 of 5"), visible focus
  ring on the thumb and the value bubble on focus.
- Narrow screens: the closed side panel is `inert`; the menu button has `aria-expanded`.
- Visible focus on buttons, links and the grid. Contrast raised to AA for the blinking
  message, the ticker's died/survived colours and the slider bubbles (headings in red
  already pass as large text).
- `prefers-reduced-motion`: no blinking, fades and slide-ins become instant.

### 2026-12-04: Typos and duplicate IDs

- Typos: "Initially", "Simulation" (×3), "individual" (×2), "and a", "Hooray",
  "its neighbors", and "X% of the population" (was "X percentage of the population").
- Two stray `</p>` tags removed; the progress bar's `<div>`s are now closed.
- Duplicate IDs: slider labels use `class="value"` (was `id="value"` ×17), and the
  submit buttons lost `id="send"` (×2) and `id="update-settings"` (also the form's ID).
- The info panels' "has a 10% chance" now follows the transmission setting
  (`.transmission-value`, `showTransmissionRate()`).
- Slider bubbles show the setting itself: the transmission bubble showed the thumb's
  position (25 read as 26), and the death-rate bubble is now exactly 100 − value.

### 2026-12-04: Bug fixes (commit 2a3bfb2)

- Recover / die / stay sick is now rolled for each sick person. `healOrDie` was only set
  when the roll hit either end, so the last result carried over and nobody stayed sick.
- The neighbour check now looks below and right (it rebuilt `targetId` only for above
  and left, so it checked those twice).
- End screens: "everyone died" is checked before "no one infected"; "everyone sick"
  compares with the living population, not the original one.
- `splice()` results (one-item arrays) are no longer pushed into `healthy` / `died`;
  reinfecting someone who recovered no longer removes the last person from `healthy`.
- Transmission and survival chances were 1% high (`<=` against a 0–99 roll).
- Healthy is decided by state (`isHealthy()`), not by counting HTML attributes.
- People healed by a click mid-interval are skipped; delayed colour changes check the
  state first.
- Settings panel survival / death labels update on the first input.
- At least one person is infected at the start.

### 2026-12-04: Into git (commit efd2139)

- The 2021 code as it was, plus `.gitignore`.

### 2021: Original version

- Built in about two weeks. An audio feature was tried and taken out because it
  sounded bad (likely one sound per event, overlapping, with no envelopes).

## Learnings for teaching

Bugs and patterns from this project that make good examples for Bill's interactive
design courses. Each is real, small and easy to show in the before/after diffs.

### JavaScript

- **Stale variables from copy and paste.** `checkForHealthyNeighbors()` changed `offset`
  but reused `targetId`, so "below" checked above again. The code looked right and
  mostly worked. Lesson: when four blocks differ by one value, use a lookup table
  (`neighborOf()`) instead of copies.
- **State that leaks between loop passes.** `healOrDie` lived outside the loop and was
  only set in two of three cases. Lesson: give every case a value (`else`), and declare
  variables in the narrowest place.
- **Know what a method returns.** `array.splice(i, 1)` returns an *array*, so
  `healthy.push(removed)` pushed `['r3p7']`. It still "worked" as an object key (arrays
  turn into strings), which hid the bug. And `splice(-1, 1)` after a failed `indexOf`
  silently removes the last item.
- **Off-by-one with random numbers.** `Math.floor(Math.random()*100)` is 0–99, so
  `chance <= 10` is 11 values, 11%. Use `<` to get exactly n%.
- **Order of conditions.** When everyone dies, no one is infected either, so the
  "eradicated" check won before "everyone died". Check the most specific case first.
- **Fragile checks.** Counting `attributes.length < 3` to mean "healthy" breaks as soon
  as any attribute is added. Ask the data, not the markup.
- **Timers and race conditions.** A delayed `setTimeout` can undo a newer change (someone
  reinfected before their "recovered" colour clears). Check state when the timer fires.
  Nested timeouts are a good lead-in to promises and `async`/`await`.
- **The DOM as the database.** Keeping state in radio buttons is a delightful hack and a
  clear way to show why apps separate model from view.

### HTML and CSS

- **Using form controls as art.** Radio buttons as a population is a memorable example of
  turning everyday UI elements into a visualization.
- **Duplicate IDs** (`id="value"` 17 times) are invalid and make `querySelector` return the
  first match only. The browser doesn't complain, so a quick check helps:
  `[...document.querySelectorAll('[id]')].map(e => e.id)` and look for repeats. Use a
  class for anything that appears more than once.
- **Position is not value.** A range from 1 to 95 at value 25 sits at 25.5% of the
  track; the slider bubble showed the position, so it read 26. Display the value, use the
  position only for placement.
- **Hard-coded text goes stale.** The info panel said "10% chance" whatever the setting.
  Text that describes a setting should be filled in from it.
- **`childNodes` counts whitespace.** The sliders find their parts by `childNodes[11]`;
  reformatting the HTML breaks them. Compare `children`, classes, or custom properties.
- **Custom sliders** layered over transparent `<input type="range">` elements: a good
  study of how far you can restyle native controls, and what accessibility you lose.
- **Accessibility audit material:** clickable `<img>` icons, about 1,000 radio buttons read
  aloud as "radio, on", blinking text, panels that aren't dialogs. Compare the commits
  before and after the accessibility change for a worked example of each fix.
- **`<dialog>` does the hard parts.** `showModal()` gives focus management, an inert page
  behind, Esc and return of focus for free; the work left is deciding where focus starts
  (on a long panel, the heading, or the browser scrolls to the first button) and what
  Esc should mean (here, nothing on panels that need a choice).
- **Roving tabindex.** A grid of 1,000 controls should be one tab stop: `tabindex="0"` on
  the current one, `-1` on the rest, arrow keys move it. A pattern students will meet in
  toolbars, tabs and menus.
- **Say what a number means.** `aria-valuetext` turns a slider's raw 98 into "2%". The same
  problem as the slider bubble showing the wrong number, for screen reader users.
- **Hiding off-screen content.** A panel slid off screen with `left: -270px` can still be
  tabbed into; `inert` takes it out of reach.
- **Positive `tabindex` values** (the sliders had 0–6) override the page order and are
  almost always a mistake.
- **Contrast with colour gradients.** Check text against the lightest and darkest part of a
  gradient; plain `red` fails on the light cyan side panel but passes as a large heading.

### Process and design

- **Small projects for big feelings.** Built to cope with anxiety about the pandemic and
  travel: a good story for students about making things to understand the world.
- **Simulations make assumptions visible.** Every slider is an assumption (transmission,
  recovery, duration); changing them and watching the outcome is the lesson.
- **Testing randomness.** Use extreme settings (95% transmission, 50% death, tiny grid) to
  reach rare outcomes quickly, as was done to test the end screens.
- **Revisiting old code.** Five years later the bugs are easy to see: a case for code
  review, version control from the start and small commits.
- **Sound design** (once built): why naive audio sounds bad (overlap, clicks, clashing
  pitches) and how envelopes, a shared scale and limiting how many sounds play fix it.
