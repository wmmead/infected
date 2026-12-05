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
- Files: `index.html`, `styles.css`, `script.js` (one IIFE, `"use strict"`), `images/`,
  `sound.js` (the `Sound` module) and `sound-lab.html` (a page for trying the sounds).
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
- Sound: `sound.js` is a separate module (`Sound`), loaded first. The state changes and
  the end panels call `Sound.play()`; the sound button calls `Sound.toggle()`, Pause calls `Sound.setPaused()`. Voices
  and limits are the `voices` and `mix` objects at its top; `sound-lab.html` builds a
  slider for each, so tune there and paste the result back.

## Ideas not done yet

From the December 2026 review, roughly in order:

1. Sound, possible later: remember the sound setting in `localStorage`
   (it would still need a click to start: browsers keep audio silent until then).
2. Features: a canvas line chart of healthy / infected / recovered / dead per interval
   (count in `runSimulation()` after each interval), an immunity setting (a
   `recovered` state in the model), settings saved in `localStorage` and the URL,
   recompute the grid on resize, restart without reloading.

## Change log

Newest first.

### 2026-12-04: Sound: the hi-hat on clicks

- Bill's hi-hat settings: metal, `tone` 81, `band` 3500, `cutoff` 7000, `decay` 0.265
  (between closed and open), `reverb` 0.47. Peaks about −17 dB; a click (hat plus
  infection) about −8 dB; ten clicks a second over the drone about −6 dB.
- The grid's click handler plays `Sound.play('hat', placeOf(person))` before infecting
  or healing, so it sounds on mouse clicks and Space, never on the simulation's own
  infections.
- Tested: a click on a healthy person plays hat then infect, on a sick one hat then
  heal; no console errors.

### 2026-12-04: Sound: a hi-hat in the lab

- `sound.js`: `Sound.play('hat', {col, cols})` and its settings `Sound.hat`, for when
  a person is clicked. `metal` is the classic drum-machine hi-hat: six square waves at
  clashing ratios (2, 3, 4.16, 5.43, 6.79, 8.21 × `tone`) through a bandpass (`band`)
  and a highpass (`cutoff`) with a 1 ms attack and a short fade (`decay` 0.06 s =
  closed hat; 0.3+ = open). `noise` is white noise through the same filters. Not
  pitched, so the key doesn't apply. Pans with the clicked column.
- The two first measured −27 dB (metal: the filters remove most of the squares'
  energy) and −10 dB (noise: all highs); their mixer levels (0.6 / 0.5) now put both
  at about −15 dB, a little under an infection. A click (hat + infection) peaks about
  −7 dB; busiest case with a hat on every step about −6 dB.
- `sound-lab.html`: a Hi-hat card, a Hi-hat button and "Click a person" (hat plus
  infection from the same spot). Copy settings includes `hat`.

### 2026-12-04: Sound: Pause quiets the drone

- `Sound.setPaused()`: the Pause button calls it; while paused the drone fades out
  (and can't wander), and Play brings it back at the current share. The sound button
  is not changed: pausing is about time, muting is a preference, so Play never comes
  back silent and the button always shows what the user chose. Ticks already stopped
  while paused; sounds already playing finish, and Step still plays its sounds.
- Tested: drone level 0.025 → 0 on Pause, stays 0 after Step, back to 0.025 on Play;
  the sound button stays on; no console errors.

### 2026-12-04: Sound: a new death voice

- Bill's death settings: a sine pair (second at ×1.26, a major third up), two notes
  (G2, A♭2), slow attack (0.32 s), long decay (2.5 s), a very resonant filter (q 13.2)
  closing from 9340 to 3030 Hz, a slide down 7.5 semitones, level 0.65. Now the loudest
  single sound (peak about −6 dB); busiest case still about −4 dB, no clipping.
- `ratio` and `glide` are not snapped to the key: ×1.26 over G is B natural (in harmonic
  minor, not natural minor; ×1.19 would be B♭), and the slide ends between notes.

### 2026-12-04: Sound: one key (C minor) and a wandering drone

- Bill's voice settings: infection root C3 (48), recovery E♭3 (51), softer (0.1),
  wider detune (23) and longer (1.75 s), death G2 (43), quieter (0.22).
- `sound.js` now has one key, `Sound.key` (`tonic` 0 = C, `scale` minor, harmonic minor
  or minor pentatonic), instead of each voice building a scale on its own root. Roots
  are moved to the nearest note in the key (`snap()`), and `scaleNote()` counts up
  through the key. The notes: infection C3 D3 E♭3, recovery E♭3 F3 G3, death G2 A♭2
  B♭2; the eradicated phrase E♭3 G3 B♭3 C4 E♭4, everyone died E♭3 D3 B♭2 A♭2 G2.
- The wood tick snaps to the key too (its default is now 523 Hz, C5; Bill's 550 Hz
  was between C♯ and D), and its accent is four scale notes up (G5).
- The drone wanders: every `wander` seconds on average (12, now 20, varied ±50%) it glides over
  `slide` seconds (3) to another note in the key, within a fourth below and a fifth
  above home, and only to notes whose fifth is also in the key (so not D in C minor);
  `home` (0.5, now 0.2) is the chance it returns home. A 250 ms timer checks, only while the
  audio is running and the drone can be heard.
- `sound-lab.html`: Key and scale menus, wander / slide / home sliders, note names with
  flats; Copy settings includes `key`.
- Tested: every voice, phrase, tick and drone note checked as in C minor; the drone
  moved between C2, E♭2, F2 and G1 with their fifths; no console errors.

### 2026-12-04: Sound, step 6: the drone in the simulation

- Bill's drone settings are the default: root C2 (36), `q` 1.6, `wobble` 0.24 Hz,
  `depth` 0.2, `glide` 1.7 s, `reverb` 0.14 (C is in the A minor pentatonic scale).
- `renderStats()` sets `Sound.drone(sick / population)`: every state change passes
  through it, so the drone follows the outbreak and falls silent when no one is sick
  (eradicated or everyone dead). Turning sound on mid-run calls `renderStats()` so the
  drone starts at the current share. It keeps sounding while paused or while a panel
  waits for a choice.
- Tested: the drone follows the share during a run and reaches 0 at eradication; no
  console errors.

### 2026-12-04: Sound, step 5: a drone in the lab

- `sound.js`: `Sound.drone(amount)` (0 to 1, the share of the population that is sick)
  and its settings `Sound.droneSettings`. Two detuned oscillators an octave below the
  voices, plus a fifth that fades in as the amount grows, through a lowpass filter that
  opens with the amount and slowly breathes (an LFO on its cutoff). The nodes are made
  once and keep running; changes glide with `setTargetAtTime` (`glide` seconds).
- `sound-lab.html`: a Drone card, a Drone button that holds it at a "share sick"
  slider, and "Drone during the outbreak" (it rises and falls over the 6 seconds).
  Check levels runs the drone at full; Copy settings includes `drone`.
- The first default level was as loud as the events; a continuous sound seems louder
  than a short one at the same peak, so it is 0.08 now (about −11 dB at full, −22 dB
  at 10% sick). Busiest case with everything: about −5 dB.
- Not yet connected to the simulation.

### 2026-12-04: Sound, step 4: the tick in the simulation

- Bill's tick settings are the default: `wood` at 550 Hz, level 0.16, a light accent
  (1.2) every 4, `minGap` 0.15 s.
- `takeTurn()` plays `Sound.play('tick')` at the start of each step (one per neighbour
  checked, one for the outcome), so the beat follows the speed setting, stops while
  paused, and Step plays one person's ticks.
- Tested: ticks during a run, none while paused, Step and Play resume them; no errors.

### 2026-12-04: Sound, step 3: a tick in the lab

- `sound.js`: a `tick` (its own settings object, not a voice): a quiet pulse for every
  simulation step. `click` is noise through a narrow bandpass filter (a clock tick);
  `wood` is a sine whose pitch drops fast (a knock). The first of every `accentEvery`
  ticks is louder (and lower for click, a fifth higher for wood). `minGap` skips ticks
  at the fastest speeds so they pulse instead of buzzing. Ticks don't count against
  `maxVoices`. `Sound.play('tick')`.
- `sound-lab.html`: a Tick card with sliders, "Tick only" (ticks at the chosen speed
  until pressed again) and "Tick during the outbreak". The outbreak is now closer to
  the real thing: a step every tick, an event on about a third of them. The loops read
  the speed every step, so changing it takes effect at once. Check levels includes
  ticks; Copy settings includes `tick`.
- Not yet connected to the simulation.

### 2026-12-04: Sound, step 2: connected to the simulation

- Bill's tuned voices from the lab are now the defaults in `sound.js`: all three use a
  narrower range (3 notes), infection glides down 8 semitones, and the infection and
  death filters open as the note plays (`dark` above `bright`), with much more reverb on
  recovery and death.
- `index.html` loads `sound.js` before `script.js`. `infect()`, `heal()` and `kill()`
  call `Sound.play()` with the person's row and column (`placeOf()`), so clicking the
  grid sounds too; the eradicated and everyone-died panels play their phrases; both
  settings forms and the start call `Sound.setPace()`.
- The sound button is visible: it toggles `Sound`, keeps `aria-pressed` in step and
  swaps the mute / volume icon. Off by default. Pause doesn't suspend the audio, so
  Step still sounds and notes finish naturally.
- Tested: a full run to everyone dying and one to eradication, both phrases fire, no
  console errors; peaks about −5 dB at every speed.

### 2026-12-04: Sound, step 1: the sound module and the lab

- `sound.js`: a `Sound` module (separate file, not yet loaded by `index.html`). One
  chain: voices → bus → compressor → master volume, with a reverb send built from
  decaying noise (no audio files). Three voices (infect, heal, die), each two
  oscillators → lowpass filter with its own envelope → exponential volume envelope →
  stereo panner. Minor pentatonic; the column pans, the row picks the note. Two end
  phrases (`eradicated` rising, `allDead` falling). Limits: 6 voices at once, 60 ms
  between two sounds of a kind, shorter and quieter notes at fast speeds.
- `sound-lab.html`: buttons for every sound, a 6-second pretend outbreak at any speed,
  sliders for every voice setting (built from `Sound.voices`, so they always match),
  Check levels (renders the busiest case with an `OfflineAudioContext` and reports the
  peak) and Copy settings.
- Measured peaks: about −5 dB with an event every step at any speed, so no clipping.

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

- **Sound design with the Web Audio API.** Why a bare oscillator sounds cheap and what
  fixes it, each one a slider in `sound-lab.html`: two detuned oscillators (warmth), a
  lowpass filter that closes as the note fades (real plucked and struck things lose
  their highs first), and an envelope with a few-millisecond attack (an instant start
  clicks). Exponential fades sound smooth because hearing is logarithmic; they can't
  reach 0, so ramp to 0.0001.
- **Many sounds at once.** Overlapping sounds add up and clip. A compressor on the
  master, a cap on voices and a minimum gap per kind keep a busy outbreak full instead
  of harsh. Measure it: an `OfflineAudioContext` renders a minute of audio in a moment
  and you can read the peak, so "it's too loud" becomes a number.
- **Keys in code.** A key is a tonic plus a list of semitone steps; "is this note in
  the key?" is a remainder (`% 12`). Snapping every pitch to one key is what lets
  unrelated events overlap without clashing, the same trick as a pentatonic-only
  xylophone in a classroom. Letting each voice build a scale on its own root quietly
  put them in three keys at once: hard to see in the numbers, easy to hear.
- **Sonification.** Mapping data to sound the way a chart maps it to position: the
  column pans left to right, the row picks a note of the scale, so you can hear where
  an outbreak is. A pentatonic scale makes any combination of notes sound fine.
- **Autoplay rules.** Browsers keep an `AudioContext` silent until a click or key press,
  so sound must be switched on by the user: one reason it is off by default.
- **Noise is an instrument too.** A tick is white noise through a narrow bandpass filter,
  a few hundredths of a second long; the same idea makes hi-hats, wind and rain. And
  a pitched sine is far louder than the same level of noise, because all its energy
  is at one frequency: matching loudness means scaling by ear (or by measurement).
- **Continuous sound: set targets, don't rebuild.** The drone's oscillators run all the
  time; changes only move their parameters with `setTargetAtTime`, so it never clicks
  or jumps. An LFO (an oscillator too slow to hear, wired into the filter's frequency)
  is a good first example of one audio node controlling another.
- **Loudness isn't peak level.** A drone with the same peak as a pluck sounds much
  louder, because it never stops. Measure peaks for clipping, then trust your ears for
  balance.
- **Synthesizing a cymbal.** A hi-hat is six square waves at pitches with no simple
  ratio between them, filtered so only the sizzle on top is left: the recipe drum
  machines have used since the 1980s. A nice example of building a familiar sound from
  a description of what makes it sound that way (inharmonic, bright, short).
- **Pause is not mute.** Two controls that seem related can mean different things: the
  speaker button is a preference ("I want sound"), Pause is about time. Linking them
  (Pause also flips the speaker) makes the button lie or makes Play come back silent.
  Instead, pausing quiets what belongs to the passing of time (the tick, the drone)
  and leaves the preference alone. A good design-discussion question for students.
- **Rhythm as feedback.** A steady pulse makes speed audible and makes silence mean
  something: when the ticking stops, the simulation is paused or waiting.
- **A lab page for tuning.** Building controls from the module's own settings object
  makes a tool for trying values by ear, separate from the app, and a way to hand
  decisions to the person with the ears.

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
