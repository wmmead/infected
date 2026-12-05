(function(){
    "use strict";

    /*
     * Infected! is organized in four parts:
     *
     *   1. Settings  - the numbers the simulation runs on
     *   2. Model     - the population as plain objects: no HTML in here
     *   3. View      - draws the model with radio buttons, updates the side panel
     *   4. Simulation - the async loop that moves time forward
     *
     * followed by the panels, controls and settings sliders.
     */

    /***------- 1. Settings ------***/

    // Speed slider positions 0-5 map to a delay in milliseconds per step
    const SPEEDS = [1000, 500, 300, 200, 100, 50];

    const settings = {
        lowStart: 1,          // % of the population infected at the start, at least...
        highStart: 10,        // ...and at most
        transmission: 10,     // % chance of infecting each healthy neighbour
        survival: 10,         // % chance each interval that a sick person recovers
        death: 98,            // a roll of this or more (0-99) dies, so 98 = 2%
        illnessDuration: 3,   // intervals sick (counting the first) before recovery or death can happen
        speed: 100            // milliseconds per step
    };

    /***------- 2. Model ------***/

    // Each person: { id: 'r3p7', row: 2, col: 6, state: 'healthy' | 'sick' | 'dead', intervalsSick: 0 }
    // row and col count from 0; the id counts from 1 (row 3, person 7), as the ticker shows it.
    const people = [];
    const grid = [];            // grid[row][col] -> person
    const byId = new Map();     // 'r3p7' -> person

    const DIRECTIONS = {
        above: [-1, 0],
        below: [1, 0],
        left: [0, -1],
        right: [0, 1]
    };

    function createPerson(row, col){
        const person = { id: `r${row + 1}p${col + 1}`, row: row, col: col, state: 'healthy', intervalsSick: 0 };
        people.push(person);
        byId.set(person.id, person);
        grid[row] = grid[row] || [];
        grid[row][col] = person;
        return person;
    }

    // The person next to someone in a direction ('above', 'below', 'left', 'right'), or null at the edge
    function neighborOf(person, direction){
        const [rowOffset, colOffset] = DIRECTIONS[direction];
        const row = grid[person.row + rowOffset];
        return (row && row[person.col + colOffset]) || null;
    }

    function hasHealthyNeighbor(person){
        return Object.keys(DIRECTIONS).some(function(direction){
            const neighbor = neighborOf(person, direction);
            return neighbor !== null && neighbor.state === 'healthy';
        });
    }

    function count(state){
        return people.filter(function(person){ return person.state === state; }).length;
    }

    // Random whole number from min to max, both included
    function getRandomInt(min, max){
        return Math.floor(Math.random() * (max - min + 1)) + min;
    }

    // A roll from 0 to 99: "roll() < n" happens n% of the time
    function roll(){
        return Math.floor(Math.random() * 100);
    }

    // State changes: each one updates the model, then asks the view to show it
    // (and Sound to play it: where the person is sets the note and the stereo position)

    function placeOf(person){
        return { row: person.row, col: person.col, rows: grid.length, cols: grid[0].length };
    }

    function infect(person){
        if(person.state !== 'healthy'){ return; }
        person.state = 'sick';
        person.intervalsSick = 1;
        log(`${person.id} became infected!`);
        flash(person, 'infected', settings.speed * 10);
        Sound.play('infect', placeOf(person));
        renderStats();
    }

    function heal(person){
        if(person.state !== 'sick'){ return; }
        person.state = 'healthy';
        person.intervalsSick = 0;
        log(`${person.id} survived!`, 'survived');
        flash(person, 'healed', settings.speed * 5);
        Sound.play('heal', placeOf(person));
        renderStats();
    }

    function kill(person){
        if(person.state !== 'sick'){ return; }
        person.state = 'dead';
        person.intervalsSick = 0;
        log(`${person.id} died!`, 'died');
        flash(person, 'death', settings.speed * 5);
        Sound.play('die', placeOf(person));
        renderStats();
    }

    /***------- 3. View ------***/

    const overlay = document.querySelector('#overlay');
    const formEl = document.querySelector('#theform');
    const messageContainer = document.querySelector('#messages');
    const tickerDiv = document.querySelector('#ticker div');
    const TICKER_LENGTH = 50;

    // The grid is as big as the screen allows: measure the sample radio button in the HTML
    const sampleCell = formEl.querySelector('.rb');
    const columns = Math.floor(formEl.offsetWidth / sampleCell.offsetWidth);
    const rows = Math.floor((document.querySelector('#world').offsetHeight - 20) / sampleCell.offsetHeight);

    // What the view keeps for each person: their radio button, its <span>, and the current highlight
    const cells = new Map();    // person.id -> { input, span, highlight, flashId }

    function createCell(person){
        const span = document.createElement('span');
        span.className = 'rb';
        const input = document.createElement('input');
        input.type = 'radio';
        input.id = person.id;
        // only the first person is in the tab order; arrow keys move around the grid
        input.tabIndex = (person.row === 0 && person.col === 0) ? 0 : -1;
        input.setAttribute('aria-label', `Row ${person.row + 1}, person ${person.col + 1}`);
        span.appendChild(input);
        cells.set(person.id, { input: input, span: span, highlight: '', flashId: 0 });
        return span;
    }

    // Draw one person: checked = sick (or dead), disabled = dead, the highlight colours the square
    function render(person){
        const cell = cells.get(person.id);
        cell.input.checked = person.state !== 'healthy';
        cell.input.disabled = person.state === 'dead';
        const highlight = cell.highlight || (person.state === 'dead' ? 'dead' : '');
        cell.span.className = highlight ? `rb ${highlight}` : 'rb';
    }

    function setHighlight(person, highlight){
        cells.get(person.id).highlight = highlight;
        render(person);
    }

    // Show a highlight for a while. A newer flash on the same person replaces it.
    function flash(person, highlight, ms){
        const cell = cells.get(person.id);
        const flashId = ++cell.flashId;
        setHighlight(person, highlight);
        setTimeout(function(){
            if(cell.flashId === flashId){
                setHighlight(person, '');
            }
        }, ms);
    }

    // Every change in the numbers passes through here, so the drone follows from here too:
    // the share of the population that is sick (0 when no one is, which silences it)
    function renderStats(){
        const sick = count('sick');
        document.querySelector('#population').textContent = people.length - count('dead');
        document.querySelector('#infected').textContent = sick;
        document.querySelector('#dead').textContent = count('dead');
        Sound.drone(people.length ? sick / people.length : 0);
    }

    // The ticker along the bottom keeps the latest messages only
    function log(text, kind){
        const span = document.createElement('span');
        span.textContent = text;
        if(kind){ span.className = kind; }
        tickerDiv.appendChild(span);
        while(tickerDiv.children.length > TICKER_LENGTH){
            tickerDiv.firstElementChild.remove();
        }
    }

    function showMessage(html){
        messageContainer.innerHTML = html;
    }

    function showIntervalMessage(intervalNumber){
        showMessage(`<p class="blink">Time Interval #${intervalNumber}</p>
            <div id="percentage-container"><div id="percentage-bar"></div></div>`);
    }

    function showProgress(fraction){
        const bar = document.querySelector('#percentage-bar');
        if(bar){ bar.style.width = (fraction * 100) + '%'; }
    }

    /***------- 4. Simulation ------***/

    let intervalNumber = 0;
    let loopRunning = false;
    let shownAllSick = false;

    function sleep(ms){
        return new Promise(function(resolve){ setTimeout(resolve, ms); });
    }

    // Pause and Step. The loop waits at checkpoint() before each person while paused;
    // Step lets one person through, Play lets everyone through.
    let paused = false;
    let releaseCheckpoint = null;

    function checkpoint(){
        if(!paused){ return Promise.resolve(); }
        return new Promise(function(resolve){ releaseCheckpoint = resolve; });
    }

    function letOneThrough(){
        if(releaseCheckpoint){
            const release = releaseCheckpoint;
            releaseCheckpoint = null;
            release();
        }
    }

    // Build the grid a row at a time (the "Creating Population..." animation)
    async function createPopulation(){
        formEl.innerHTML = '';
        showMessage('<span class="blink">Creating Population...</span>');
        // keep the grid from being clicked until it's ready
        overlay.className = "showing transparent";
        for(let row = 0; row < rows; row++){
            await sleep(100);
            const fragment = document.createDocumentFragment();
            for(let col = 0; col < columns; col++){
                fragment.appendChild(createCell(createPerson(row, col)));
            }
            formEl.appendChild(fragment);
            renderStats();
        }
        overlay.className = "hidden opaque";
        await sleep(settings.speed);
        showPanel('#infopanel1');
    }

    // Infect a random share of the population, between the low and high settings
    async function initialInfection(){
        const lowEnd = Math.round(people.length * settings.lowStart / 100);
        const highEnd = Math.round(people.length * settings.highStart / 100);
        const howMany = Math.max(1, getRandomInt(lowEnd, highEnd));
        const percentage = (howMany / people.length * 100).toFixed(2);
        showMessage(`<p class="blink">Oh Noos!</p><p>${percentage}% of the population became infected!</p>`);
        await sleep(2000);
        const healthy = people.slice();
        for(let i = 0; i < howMany; i++){
            const person = healthy.splice(Math.floor(Math.random() * healthy.length), 1)[0];
            person.state = 'sick';
            person.intervalsSick = 1;
            render(person);
        }
        renderStats();
        document.querySelector('#percentage').textContent = percentage;
        showPanel('#infopanel2');
    }

    // Runs intervals until something ends the simulation (or asks the user what to do)
    async function runSimulation(){
        if(loopRunning){ return; }
        loopRunning = true;
        setRunControls(true);
        while(true){
            await runInterval();
            const ending = checkForEnding();
            if(ending){
                loopRunning = false;
                setRunControls(false);
                if(ending === '#infopanel3'){
                    const deaths = count('dead');
                    document.querySelector('#data').textContent =
                        `${deaths} or ${(deaths / people.length * 100).toFixed(3)}% of the population died`;
                    Sound.play('eradicated');
                }
                if(ending === '#infopanel4'){ Sound.play('allDead'); }
                showPanel(ending);
                return;
            }
            await sleep(1000);
        }
    }

    // One interval: everyone sick at the start may infect their neighbours, then recovers,
    // dies or stays sick. People infected during the interval start next time.
    async function runInterval(){
        intervalNumber++;
        showIntervalMessage(intervalNumber);
        await sleep(3000);
        const sickAtStart = people.filter(function(person){ return person.state === 'sick'; });
        for(let i = 0; i < sickAtStart.length; i++){
            await checkpoint();
            const person = sickAtStart[i];
            // skip anyone who recovered (by a click) or died since the interval started
            if(person.state === 'sick'){
                await takeTurn(person);
            }
            showProgress((i + 1) / sickAtStart.length);
        }
        showProgress(1);
    }

    async function takeTurn(person){
        setHighlight(person, 'current');
        // Each step ticks (Sound keeps the beat): one per neighbour checked, one for the outcome
        if(hasHealthyNeighbor(person)){
            for(const direction of Object.keys(DIRECTIONS)){
                Sound.play('tick');
                await sleep(settings.speed);
                maybeInfect(neighborOf(person, direction));
            }
        }
        Sound.play('tick');
        await sleep(settings.speed);
        setHighlight(person, '');
        decideOutcome(person);
    }

    function maybeInfect(neighbor){
        if(neighbor === null || neighbor.state !== 'healthy'){ return; }
        if(roll() < settings.transmission){
            infect(neighbor);
        } else {
            flash(neighbor, 'checking', settings.speed * 5);
        }
    }

    // After the minimum illness duration: a fresh roll to die, recover or stay sick
    function decideOutcome(person){
        if(person.intervalsSick >= settings.illnessDuration){
            const chance = roll();
            if(chance >= settings.death){
                kill(person);
                return;
            }
            if(chance < settings.survival){
                heal(person);
                return;
            }
        }
        person.intervalsSick++;
    }

    function checkForEnding(){
        const dead = count('dead');
        const sick = count('sick');
        // everyone dead is checked first: then no one is sick either
        if(dead === people.length){ return '#infopanel4'; }
        if(sick === 0){ return '#infopanel3'; }
        // everyone still alive is sick (shown once; "Continue Simulation" carries on)
        if(!shownAllSick && sick === people.length - dead){
            shownAllSick = true;
            return '#infopanel5';
        }
        return null;
    }

    /***------- Clicking and keyboard on the grid ------***/

    // Click (or Space) a healthy person to infect them, a sick one to heal them
    formEl.addEventListener('click', function(e){
        const person = byId.get(e.target.id);
        if(!person){ return; }
        // the click itself (only clicks: the simulation's own infections don't play it)
        if(person.state !== 'dead'){ Sound.play('hat', placeOf(person)); }
        if(person.state === 'sick'){
            heal(person);
        } else if(person.state === 'healthy'){
            infect(person);
        }
        // the browser checks a clicked radio button itself: draw what the model says
        render(person);
    });

    // Arrow keys move around the grid
    formEl.addEventListener('keydown', function(e){
        const directions = { ArrowUp: 'above', ArrowDown: 'below', ArrowLeft: 'left', ArrowRight: 'right' };
        const person = byId.get(e.target.id);
        if(!directions[e.key] || !person){ return; }
        e.preventDefault();
        const next = neighborOf(person, directions[e.key]);
        if(next){
            e.target.tabIndex = -1;
            const nextInput = cells.get(next.id).input;
            nextInput.tabIndex = 0;
            nextInput.focus();
        }
    });

    /***------- Pause and Step ------***/

    const pauseBtn = document.querySelector('#pause-btn');
    const stepBtn = document.querySelector('#step-btn');

    function setRunControls(running){
        pauseBtn.disabled = !running;
        stepBtn.disabled = !running || !paused;
    }

    pauseBtn.addEventListener('click', function(){
        paused = !paused;
        pauseBtn.textContent = paused ? 'Play' : 'Pause';
        pauseBtn.setAttribute('aria-pressed', paused ? 'true' : 'false');
        stepBtn.disabled = !paused;
        // the drone fades out while paused; the sound button stays as it is
        Sound.setPaused(paused);
        if(!paused){ letOneThrough(); }
    });

    stepBtn.addEventListener('click', letOneThrough);

    /***------- Panels ------***/

    const infoPanels = document.querySelectorAll('.infopanel');

    // Panels are modal <dialog>s: focus moves into them, the page behind can't be reached,
    // and focus returns to where it was when they close.
    function showPanel(selector){
        overlay.className = "fade-in frosted";
        const dialog = document.querySelector(selector);
        if(!dialog.open){
            dialog.showModal();
        }
    }

    function hidePanels(){
        infoPanels.forEach(function(eachPanel){
            if(eachPanel.open){
                eachPanel.close();
            }
        });
        overlay.className = "fade-out frosted";
        setTimeout(function(){
            overlay.className = "opaque hidden";
        }, 1200);
    }

    // Esc closes the info and settings panels (without changing settings). The others need
    // a choice (start, continue or restart), so Esc does nothing there.
    infoPanels.forEach(function(eachPanel){
        eachPanel.addEventListener('cancel', function(e){
            e.preventDefault();
            if(eachPanel.id === 'infopanel6' || eachPanel.id === 'infopanel7'){
                hidePanels();
            }
        });
    });

    // "Continue" after the initial infection, and after "everyone is sick"
    document.querySelectorAll('.panelbtn').forEach(function(eachBtn){
        eachBtn.addEventListener('click', async function(){
            hidePanels();
            await sleep(500);
            runSimulation();
        });
    });

    // "Start Over" reloads the page
    document.querySelectorAll('.restart').forEach(function(eachBtn){
        eachBtn.addEventListener('click', function(){
            location.reload();
        });
    });

    document.querySelectorAll('.continue').forEach(function(eachBtn){
        eachBtn.addEventListener('click', hidePanels);
    });

    document.querySelector('#info-btn').addEventListener('click', function(){
        showPanel('#infopanel6');
    });

    /***------- Side panel ------***/

    const panel = document.querySelector('#sidepanel');
    const heading = document.querySelector('#sidepanel h1');
    const navBtn = document.querySelector('#nav-toggle');
    const navArrow = document.querySelector('#nav-toggle img');
    const panelInfo = document.querySelector('#sidepanel .info');
    const narrowScreen = window.matchMedia('(max-width: 767px)');

    navBtn.addEventListener('click', function(){
        if(panel.classList.contains('closed-panel')){
            panel.className = 'open-panel';
            navArrow.className = 'point-left';
            heading.className = 'open-heading';
        } else {
            panel.className = 'closed-panel';
            navArrow.className = 'point-right';
            heading.className = 'closed-heading';
        }
        updateSidePanelAccess();
    });

    // On narrow screens the closed side panel is off screen: keep keyboard focus out of it
    function updateSidePanelAccess(){
        const closed = panel.classList.contains('closed-panel');
        navBtn.setAttribute('aria-expanded', closed ? 'false' : 'true');
        panelInfo.inert = narrowScreen.matches && closed;
    }
    narrowScreen.addEventListener('change', updateSidePanelAccess);
    updateSidePanelAccess();

    /***------- Settings forms ------***/

    const value = function(id){ return parseInt(document.getElementById(id).value); };

    // "Use Defaults" puts every slider back to its default first (the value in the HTML)
    document.querySelector('#use-defaults').addEventListener('click', function(){
        document.querySelector('#settings').reset();
        document.querySelectorAll('#settings .slider').forEach(function(slider){ updateSlider(slider); });
    });

    // First panel: settings for a new run, then the initial infection
    document.querySelector('#settings').addEventListener('submit', function(e){
        e.preventDefault();
        settings.lowStart = value('infection-low-end');
        settings.highStart = value('infection-high-end');
        settings.transmission = value('transmission');
        settings.survival = value('survive');
        settings.death = value('die');
        settings.illnessDuration = value('duration') + 1;
        settings.speed = SPEEDS[value('speed')];
        Sound.setPace(settings.speed);
        showTransmissionRate();
        setTimeout(initialInfection, 500);
    });

    // The ⚙ panel: change settings during a run. Its sliders start at the current settings.
    document.querySelector('#cog').addEventListener('click', function(){
        document.getElementById('new-transmission').value = settings.transmission;
        document.getElementById('new-survive').value = settings.survival;
        document.getElementById('new-die').value = settings.death;
        document.getElementById('new-duration').value = settings.illnessDuration - 1;
        document.getElementById('new-speed').value = Math.max(0, SPEEDS.indexOf(settings.speed));
        document.querySelectorAll('#update-settings .slider').forEach(function(slider){ updateSlider(slider); });
        showPanel('#infopanel7');
    });

    document.querySelector('#update-settings').addEventListener('submit', function(e){
        e.preventDefault();
        settings.transmission = value('new-transmission');
        settings.survival = value('new-survive');
        settings.death = value('new-die');
        settings.illnessDuration = value('new-duration') + 1;
        settings.speed = SPEEDS[value('new-speed')];
        Sound.setPace(settings.speed);
        showTransmissionRate();
    });

    // keeps the info panel's transmission percentage in step with the settings
    function showTransmissionRate(){
        document.querySelectorAll('.transmission-value').forEach(function(span){
            span.textContent = settings.transmission;
        });
    }

    /***------- Settings sliders ------***/
    // Each .slider has one or two <input type="range"> over a drawn track (see styles.css).
    // updateSlider() keeps two thumbs in order, then sets --pos-1 / --pos-2 for the CSS,
    // the bubble numbers and what screen readers say. One function for every slider.

    // The number a slider stands for: the death slider counts from the right (98 = 2%)
    function sliderNumber(input){
        const number = parseInt(input.value);
        return input.dataset.show === 'inverse' ? 100 - number : number;
    }

    // The same number in words, for screen readers
    function sliderText(input){
        const number = sliderNumber(input);
        if(input.dataset.unit === 'intervals'){
            return number + (number === 1 ? ' interval' : ' intervals');
        }
        if(input.dataset.unit === 'speed'){
            return number + ' of 5';
        }
        return number + '%';
    }

    function updateSlider(slider, movedInput){
        const inputs = slider.querySelectorAll('input[type="range"]');
        // two thumbs can't meet or cross: push back the one being moved
        if(inputs.length === 2 && parseInt(inputs[0].value) >= parseInt(inputs[1].value)){
            if(movedInput === inputs[0]){
                inputs[0].value = parseInt(inputs[1].value) - 1;
            } else {
                inputs[1].value = parseInt(inputs[0].value) + 1;
            }
        }
        inputs.forEach(function(input, i){
            const min = parseInt(input.min);
            const max = parseInt(input.max);
            const position = (parseInt(input.value) - min) / (max - min) * 100;
            slider.style.setProperty(`--pos-${i + 1}`, position + '%');
            slider.querySelector(`.bubble-${i + 1}`).textContent = sliderNumber(input);
            input.setAttribute('aria-valuetext', sliderText(input));
        });
        // Where two thumbs touch, the second sits on top. Past halfway, put the first on top
        // instead, so thumbs pushed together at the right end can still be pulled apart.
        if(inputs.length === 2){
            const min = parseInt(inputs[0].min);
            const max = parseInt(inputs[0].max);
            slider.classList.toggle('first-on-top', (parseInt(inputs[0].value) - min) / (max - min) > 0.5);
        }
    }

    document.addEventListener('input', function(e){
        const slider = e.target.closest('.slider');
        if(slider){
            updateSlider(slider, e.target);
        }
    });

    document.querySelectorAll('.slider').forEach(function(slider){ updateSlider(slider); });

    /***------- Sound ------***/

    // The sound button. Sound starts off: browsers only allow audio after a click anyway.
    // sound.js does the rest (see sound-lab.html to try the voices).
    const soundBtn = document.querySelector('#audio-setting');
    soundBtn.addEventListener('click', function(){
        const on = Sound.toggle();
        soundBtn.setAttribute('aria-pressed', on ? 'true' : 'false');
        soundBtn.querySelector('img').src = on ? 'images/volume-up-solid.svg' : 'images/volume-mute-solid.svg';
        // turned on mid-run: the drone starts at the current share
        renderStats();
    });

    /***------- Start ------***/

    setRunControls(false);
    Sound.setPace(settings.speed);
    createPopulation();

})();
