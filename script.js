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

    function infect(person){
        if(person.state !== 'healthy'){ return; }
        person.state = 'sick';
        person.intervalsSick = 1;
        log(`${person.id} became infected!`);
        flash(person, 'infected', settings.speed * 10);
        renderStats();
    }

    function heal(person){
        if(person.state !== 'sick'){ return; }
        person.state = 'healthy';
        person.intervalsSick = 0;
        log(`${person.id} survived!`, 'survived');
        flash(person, 'healed', settings.speed * 5);
        renderStats();
    }

    function kill(person){
        if(person.state !== 'sick'){ return; }
        person.state = 'dead';
        person.intervalsSick = 0;
        log(`${person.id} died!`, 'died');
        flash(person, 'death', settings.speed * 5);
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

    function renderStats(){
        document.querySelector('#population').textContent = people.length - count('dead');
        document.querySelector('#infected').textContent = count('sick');
        document.querySelector('#dead').textContent = count('dead');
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
                }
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
        if(hasHealthyNeighbor(person)){
            for(const direction of Object.keys(DIRECTIONS)){
                await sleep(settings.speed);
                maybeInfect(neighborOf(person, direction));
            }
        }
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

    const infectionLowEnd = document.querySelector('#infection-low-end');
    const infectionHighEnd = document.querySelector('#infection-high-end');
    const transmission = document.querySelector('#transmission');
    const survive = document.querySelector('#survive');
    const die = document.querySelector('#die');
    const duration = document.querySelector('#duration');
    const simSpeed = document.querySelector('#speed');
    // the settings panel rebuilds its sliders each time it opens, so these are looked up again then
    let newTransmission, newSurvive, newDie, newDuration, newSimSpeed;

    // First panel: settings for a new run, then the initial infection
    document.querySelector('#settings').addEventListener('submit', function(e){
        e.preventDefault();
        settings.lowStart = parseInt(infectionLowEnd.value);
        settings.highStart = parseInt(infectionHighEnd.value);
        settings.transmission = parseInt(transmission.value);
        settings.survival = parseInt(survive.value);
        settings.death = parseInt(die.value);
        settings.illnessDuration = parseInt(duration.value) / 20 + 1;
        settings.speed = SPEEDS[parseInt(simSpeed.value) / 20];
        showTransmissionRate();
        setTimeout(initialInfection, 500);
    });

    // The ⚙ panel: change settings during a run
    document.querySelector('#cog').addEventListener('click', function(){
        document.querySelector('#new-transmission-rate').innerHTML = newTransmissionRateGuts();
        document.querySelector('#new-healthy-death').innerHTML = newHealthDeathRatesGuts();
        document.querySelector('#new-illness-duration').innerHTML = newIllnessDurationGuts();
        document.querySelector('#new-simulation-speed').innerHTML = newSpeedGuts();

        newTransmission = document.querySelector('#new-transmission');
        newSurvive = document.querySelector('#new-survive');
        newDie = document.querySelector('#new-die');
        newDuration = document.querySelector('#new-duration');
        newSimSpeed = document.querySelector('#new-speed');

        showPanel('#infopanel7');
        document.querySelectorAll('#infopanel7 input[type="range"]').forEach(describeSliderValue);
        newTransmission.addEventListener('input', handleNewTransmissionForm, true );
        newSurvive.addEventListener('input', handleNewSurviveForm, true );
        newDie.addEventListener('input', handleNewDieForm, true );
        newDuration.addEventListener('input', handleNewDurationForm, true );
        newSimSpeed.addEventListener('input', handleNewSimSpeedForm, true );
    });

    document.querySelector('#update-settings').addEventListener('submit', function(e){
        e.preventDefault();
        settings.transmission = parseInt(newTransmission.value);
        settings.survival = parseInt(newSurvive.value);
        settings.death = parseInt(newDie.value);
        settings.illnessDuration = parseInt(newDuration.value) / 20 + 1;
        settings.speed = SPEEDS[parseInt(newSimSpeed.value) / 20];
        showTransmissionRate();
        newTransmission.removeEventListener('input', handleNewTransmissionForm, true );
        newSurvive.removeEventListener('input', handleNewSurviveForm, true );
        newDie.removeEventListener('input', handleNewDieForm, true );
        newDuration.removeEventListener('input', handleNewDurationForm, true );
        newSimSpeed.removeEventListener('input', handleNewSimSpeedForm, true );
    });

    // keeps the info panel's transmission percentage in step with the settings
    function showTransmissionRate(){
        document.querySelectorAll('.transmission-value').forEach(function(span){
            span.textContent = settings.transmission;
        });
    }

    /***------- Settings sliders ------***/
    // Each slider is a styled track drawn over invisible <input type="range"> elements.
    // These functions move the drawn parts to match the inputs.

    function handleNewTransmissionForm(e){
        oneHandle(e.target, 1);
    }

    function handleNewSurviveForm(){
        leftHandle.call(this);
    }

    function handleNewDieForm(){
        rightHandle2.call(this);
    }

    function handleNewDurationForm(e){
        oneHandle(e.target, 20);
    }

    function handleNewSimSpeedForm(e){
        oneHandle(e.target, 20);
    }

    infectionLowEnd.oninput = leftHandle;
    infectionHighEnd.addEventListener('input', function(e){
        rightHandle(e.target, 'addative');
    });
    transmission.addEventListener('input', function(e){
        oneHandle(e.target, 1);
    });
    survive.oninput = leftHandle;
    die.addEventListener('input', function(e){
        rightHandle(e.target, 'subtractive');
    });
    duration.addEventListener('input', function(e){
        oneHandle(e.target, 20);
    });
    simSpeed.addEventListener('input', function(e){
        oneHandle(e.target, 20);
    });

    function leftHandle(){
        this.value=Math.min(this.value,this.parentNode.childNodes[5].value-1);
        var value=(100/(parseInt(this.max)-parseInt(this.min)))*parseInt(this.value)-(100/(parseInt(this.max)-parseInt(this.min)))*parseInt(this.min);
        var children = this.parentNode.childNodes[1].childNodes;
        children[1].style.width=value+'%';
        children[5].style.left=value+'%';
        children[7].style.left=value+'%';
        children[11].style.left=value+'%';
        children[11].childNodes[1].innerHTML=this.value;
    }

    function rightHandle(input, mode){
        input.value=Math.max(input.value,input.parentNode.childNodes[3].value-(-1));
        var value=(100/(parseInt(input.max)-parseInt(input.min)))*parseInt(input.value)-(100/(parseInt(input.max)-parseInt(input.min)))*parseInt(input.min);
        var inverse = 100 - parseInt(input.value);
        var children = input.parentNode.childNodes[1].childNodes;
        children[3].style.width=(100-value)+'%';
        children[5].style.right=(100-value)+'%';
        children[9].style.left=value+'%';
        children[13].style.left=value+'%';
        if( mode == 'subtractive'){
            children[13].childNodes[1].innerHTML=inverse;
        }
        else {
            children[13].childNodes[1].innerHTML=input.value;
        }
    }

    function rightHandle2(){
        this.value=Math.max(this.value,this.parentNode.childNodes[3].value-(-1));
        var value=(100/(parseInt(this.max)-parseInt(this.min)))*parseInt(this.value)-(100/(parseInt(this.max)-parseInt(this.min)))*parseInt(this.min);
        var inverse = 100 - parseInt(this.value);
        var children = this.parentNode.childNodes[1].childNodes;
        children[3].style.width=(100-value)+'%';
        children[5].style.right=(100-value)+'%';
        children[9].style.left=value+'%';
        children[13].style.left=value+'%';
        children[13].childNodes[1].innerHTML=inverse;
    }

    function oneHandle(input, scale){
        input.value = Math.min(input.value,input.parentNode.childNodes[3].value);
        var value = (100/(parseInt(input.max)-parseInt(input.min)))*parseInt(input.value)-(100/(parseInt(input.max)-parseInt(input.min)))*parseInt(input.min);
        // show the setting itself, not the thumb's position (they differ when min isn't 0)
        var scaledValue = Math.round(input.value/scale);
        var children = input.parentNode.childNodes[1].childNodes;
        children[1].style.width=value+'%';
        children[3].style.width=(100-value)+'%';
        children[5].style.left=value+'%';
        children[7].style.left=value+'%';
        children[7].childNodes[1].innerHTML = scaledValue;
    }

    // Screen readers announce a slider's raw value. Where that isn't what it means
    // (death 98 = 2%, duration 40 = 2 intervals, speed 80 = 4 of 5), say what it means.
    function describeSliderValue(input){
        const value = parseInt(input.value);
        let text = value + '%';
        if(input.id === 'die' || input.id === 'new-die'){
            text = (100 - value) + '%';
        }
        else if(input.id === 'duration' || input.id === 'new-duration'){
            text = (value / 20) + ' intervals';
        }
        else if(input.id === 'speed' || input.id === 'new-speed'){
            text = (value / 20) + ' of 5';
        }
        input.setAttribute('aria-valuetext', text);
    }

    document.querySelectorAll('input[type="range"]').forEach(describeSliderValue);
    document.addEventListener('input', function(e){
        if(e.target.type === 'range'){
            describeSliderValue(e.target);
        }
    });

    /***------- Settings panel templates ------***/

    function newTransmissionRateGuts(){
        return `
        <div>
            <div fill-left style="width:${settings.transmission}%;"></div>
            <div inverse-right style="width:${100-settings.transmission}%;"></div>
            <span thumb style="left:${settings.transmission}%;"></span>
            <div sign style="left:${settings.transmission}%;">
                <span class="value">${settings.transmission}</span>
            </div>
        </div>
        <input type="range" value="${settings.transmission}" max="95" min="1" step="1" id="new-transmission" aria-label="Transmission rate, percent"> `;
    }

    function newHealthDeathRatesGuts(){
        return `
        <div>
            <div fill-left style="width:${settings.survival}%;"></div>
            <div fill-right style="width:${100-settings.death}%;"></div>
            <div middle style="left:${settings.survival}%;right:${100-settings.death}%;"></div>
            <span thumb style="left:${settings.survival}%;"></span>
            <span thumb style="left:${settings.death}%"></span>
            <div sign style="left:${settings.survival}%;">
                <span class="value">${settings.survival}</span>
            </div>
            <div sign style="left:${settings.death}%;">
                <span class="value">${100-settings.death}</span>
            </div>
        </div>
        <input type="range" value="${settings.survival}" max="100" min="1" step="1" id="new-survive" aria-label="Chance of recovering, percent">
        <input type="range" value="${settings.death}" max="100" min="1" step="1" id="new-die" aria-label="Chance of dying">`;
    }

    function newIllnessDurationGuts(){
        const illnessFormValue = (settings.illnessDuration - 1) * 20;
        return `
        <div>
            <div fill-left style="width:${illnessFormValue}%;"></div>
            <div inverse-right style="width:${100-illnessFormValue}%;"></div>
            <span thumb style="left:${illnessFormValue}%;"></span>
            <div sign style="left:${illnessFormValue}%;">
                <span class="value">${settings.illnessDuration-1}</span>
            </div>
        </div>
        <input type="range" value="${illnessFormValue}" max="100" min="0" step="20" id="new-duration" aria-label="Minimum illness duration">`;
    }

    function newSpeedGuts(){
        const speedVal = Math.max(0, SPEEDS.indexOf(settings.speed)) * 20;
        return `
        <div>
            <div fill-left style="width:${speedVal}%;"></div>
            <div inverse-right style="width:${100-speedVal}%;"></div>
            <span thumb style="left:${speedVal}%;"></span>
            <div sign style="left:${speedVal}%;">
                <span class="value">${speedVal/20}</span>
            </div>
        </div>
        <input type="range" value="${speedVal}" max="100" min="0" step="20" id="new-speed" aria-label="Simulation speed">`;
    }

    /***------- Start ------***/

    setRunControls(false);
    createPopulation();

})();
