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

`script.js` is in four parts, in this order; keep new code in the right one.

1. **Settings:** the `settings` object (`lowStart`, `highStart`, `transmission`,
   `survival`, `death`, `illnessDuration`, `speed` in ms) and `SPEEDS`.
2. **Model:** `people` (plain objects `{ id, row, col, state, intervalsSick }`, state
   `healthy` / `sick` / `dead`), `grid[row][col]`, `byId`. `neighborOf()`, `count()`,
   `roll()`, and the state changes `infect()`, `heal()`, `kill()`. **No HTML here.**
   IDs are `r<row>p<position>` counting from 1; `row` / `col` count from 0.
3. **View:** `cells` (each person's radio button, `<span>` and highlight), `render(person)`
   draws checked = sick or dead, disabled = dead, plus the highlight class;
   `flash()` shows a highlight for a while (a newer flash wins); `renderStats()`,
   `log()` (ticker, last 50), `showMessage()`, `showProgress()`.
4. **Simulation:** `async` functions with `sleep()`: `createPopulation()` →
   settings panel → `initialInfection()` → `runSimulation()` loops `runInterval()`, which
   gives each person sick at the start a `takeTurn()` (check the four neighbours,
   `maybeInfect()`, then `decideOutcome()`), until `checkForEnding()` returns a panel.
   **Pause/Step:** `runInterval()` awaits `checkpoint()` before each person; while paused
   it waits there, Step releases one person, Play releases and stops waiting.

After that: grid click and keyboard handlers, Pause/Step buttons, panels, side panel,
settings forms and sliders.

**Sliders:** every slider is the same markup: `<div class="slider">` holding a
`.track` (with `.fill.to-1`, `.fill.between` or `.fill.from-2`, and a `.bubble-N` per
thumb) and one or two `<input type="range">`. `updateSlider()` is the only slider code:
it keeps two thumbs apart, sets `--pos-1` / `--pos-2` for the CSS, the bubble numbers
and `aria-valuetext`. `data-show="inverse"` (death: 98 means 2%) and
`data-unit="intervals" | "speed"` change what is shown. Duration and speed sliders run
0–5 (`illnessDuration = value + 1`, `speed = SPEEDS[value]`). The ⚙ panel's sliders are
static HTML; opening it copies `settings` into them.
- End screens: `#infopanel4` everyone died, `#infopanel3` eradicated, `#infopanel5`
  everyone still alive is sick (shown once).
- Panels are modal `<dialog>`s opened with `showPanel()` and closed with `hidePanels()`;
  `#overlay` still draws the frosted background. Esc closes only the info (6) and
  settings (7) panels; the others need a choice.
- Keyboard: the grid is one tab stop (roving `tabindex`), arrow keys move, Space
  infects or heals. Sliders get `aria-valuetext` from `describeSliderValue()`.
- The browser pane follows the app's dark theme and darkens this page; test with
  its color scheme set to light.
- The ⚙ settings panel (`#infopanel7`) changes settings mid-run.

## Ideas not done yet

From the December 2026 review, roughly in order:

1. Audio with the Web Audio API: one `AudioContext`, short synthesized tones with
   envelopes, one pentatonic scale, at most one sound per event type per step, optional
   drone tied to the infected share. The sound button is in the HTML with `hidden`:
   remove that and keep `aria-pressed` in step when it works.
2. Features: a canvas line chart of healthy / infected / recovered / dead per interval
   (count in `runSimulation()` after each interval), an immunity setting (a
   `recovered` state in the model), settings saved in `localStorage` and the URL,
   recompute the grid on resize, restart without reloading.

## Change log

Newest first.

### 2026-12-04: Sliders rebuilt

- One markup pattern for all nine sliders, one `updateSlider()` (replacing `leftHandle`,
  `rightHandle`, `rightHandle2`, `oneHandle`, five template functions and the per-slider
  handlers) and about half the CSS, positioned with `--pos-1` / `--pos-2`.
- The range inputs draw their own (styled) thumbs; the drawn thumb `<span>`s are gone,
  so thumbs and bubbles can't drift out of line. Old `-ms-` rules removed.
- Two thumbs pushed together at the right end could not be pulled apart (the top one
  couldn't move further); past halfway the first thumb now sits on top.
- "Use Defaults" resets the sliders first (it used to start with whatever was moved).
- Duration and speed sliders run 0–5 instead of 0–100 in steps of 20.
- The ⚙ panel's sliders are plain HTML, filled from `settings` when it opens.

### 2026-12-04: Restructured: model, view and an async loop

- `script.js` rewritten in four parts (settings, model, view, simulation). The
  population is plain objects in a grid; the radio buttons only show it. The `healthy`,
  `infected`, `died` arrays, the `sick` map and the DOM-as-state checks are gone.
- The five levels of nested `setTimeout` became `async` / `await` with `sleep()`.
- New **Pause / Step** buttons under the message area (`#run-controls`): Pause stops
  before the next sick person's turn, Step lets one through, Play carries on.
- The grid is built with `createElement` and a `DocumentFragment` per row (it used
  `innerHTML +=`, re-reading the whole grid each row). One click handler on the grid
  instead of one per radio button.
- The ticker keeps the last 50 messages (it grew without limit).
- Small visible change: a newly infected person's dot appears at once, under the
  orange highlight (it used to appear after a delay).
- Settings and slider code unchanged except for names (`settings.transmission` etc.).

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
  clear way to show why apps separate model from view. Compare the commits before and
  after the restructure: the same features, and several bugs from the first fix commit
  (the mixed-up lists, delayed updates undoing newer ones, counting attributes) came
  from keeping state in two places, arrays and radio buttons, that drifted apart.
- **Model, view, render.** `infect()` changes one object, then `render(person)` draws it.
  Drawing from state means the screen can't disagree with the data. It's the idea
  behind React and friends, in 20 lines of plain JavaScript.
- **From callback pyramids to `async` / `await`.** Five nested `setTimeout`s became a
  `for` loop with `await sleep(speed)`. A good first use of promises: wrap `setTimeout`
  in a `Promise`, then write timed sequences top to bottom.
- **Pausing with a promise.** `checkpoint()` returns a promise that only resolves when
  Play or Step calls its `resolve`. Shows that a promise is just "something to wait for",
  not only network requests.
- **Event delegation.** One click listener on the grid's form instead of 1,000 on the
  radio buttons; `e.target` says which was clicked.
- **Building many elements.** `innerHTML +=` in a loop re-parses everything each time;
  `createElement` into a `DocumentFragment` builds offscreen and adds once.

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
- **`childNodes` counts whitespace.** The 2021 sliders found their parts by
  `childNodes[11]`; reformatting the HTML broke them. The rebuild uses classes and
  `closest()`, so markup can be reformatted freely.
- **CSS custom properties as the bridge between JS and CSS.** JavaScript sets one number
  per thumb (`--pos-1`), and the CSS places the fill, bubble and highlight from it with
  `calc()`. Compare the 2021 code that set `width`, `left` and `right` on five elements by
  hand for every move.
- **Let native controls do the work.** The inputs draw their own thumbs, so the drawn
  ones can't be misaligned; `pointer-events: none` on the input and `auto` on its thumb
  lets two range inputs share one track.
- **Make values mean something.** A 0–100 slider in steps of 20 that means 0–5 needs
  conversions everywhere; a 0–5 slider doesn't. `data-` attributes say how to show the
  rest (the inverted death rate).
- **Test the edges.** Dragging both thumbs to the far end found a trap that had been there
  since 2021: the thumbs couldn't be pulled apart again.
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
