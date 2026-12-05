(function(){
    "use strict";

    // DOM Elements
    const overlay = document.querySelector('#overlay');
    const navBtn = document.querySelector('#nav-toggle');
    const navArrow = document.querySelector('#nav-toggle img');
    const panelInfo = document.querySelector('#sidepanel .info');
    const narrowScreen = window.matchMedia('(max-width: 767px)');
    const panel = document.querySelector('#sidepanel');
    const heading = document.querySelector('#sidepanel h1');
    const messageContainer = document.querySelector('#messages');
    const popCounter = document.querySelector('#population');
    const infoPanels = document.querySelectorAll('.infopanel');
    const panelbtns = document.querySelectorAll('.panelbtn');
    const restartBtns = document.querySelectorAll('.restart');
    const continueBtns = document.querySelectorAll('.continue');
    const infoPanelBtn = document.querySelector('#info-btn');
    const settingsBtn = document.querySelector('#cog');
    const formEl = document.querySelector('#theform');
    const tickerDiv = document.querySelector('#ticker div');
    const infectionLowEnd = document.querySelector('#infection-low-end');
    const infectionHighEnd = document.querySelector('#infection-high-end');
    const transmission = document.querySelector('#transmission');
    const survive = document.querySelector('#survive');
    const die = document.querySelector('#die');
    const duration = document.querySelector('#duration');
    const simSpeed = document.querySelector('#speed');
    const settings = document.querySelector('#settings');
    const updateSettings = document.querySelector('#update-settings');
    // these use let because the variables have to be able to be reassigned on the change setting form
    let newTransmission = document.querySelector('#new-transmission');
    let newSurvive = document.querySelector('#new-survive');
    let newDie = document.querySelector('#new-die');
    let newDuration = document.querySelector('#new-duration');
    let newSimSpeed = document.querySelector('#new-speed');

    // Calculations
    const stageHeight = document.querySelector('#world').offsetHeight-20;
    const stagewWidth = formEl.offsetWidth;
    const radioBtnContainer= document.querySelector('.rb');
    const radioBtnWidth = radioBtnContainer.offsetWidth;
    const radioBtnHeight = radioBtnContainer.offsetHeight;
    const columns = Math.floor(stagewWidth/radioBtnWidth);
    const rows = Math.floor(stageHeight/radioBtnHeight);
    

    //console.log(`${stageHeight} ${radioBtnHeight} ${rows}`);

    // Data containers and variables
    const sick = {};
    let speed = 100;
    let counter = 0;
    let levelTotal = 0;
    let timeInterval = 1;
    let panelNum = 1;
    let rowPos = 0;
    let rowCounter = 1;
    let population = [];
    let healthy = [];
    let infected = [];
    let intInfected =[];
    let died = [];
    let numInfected = 0;
    let totalPopulation = 0;
    let deaths = 0;
    let healOrDie = '';
    let shownAllSick = false;
    let lowMarker = 1;
    let highMarker = 10;
    let transmissionMarker = 10;
    let survivalMarker = 10;
    let deathMarker = 98;
    let illnessDuration = 3;

    // remove the radio button already in the HTML 
    formEl.innerHTML='';
    // create blinking population heading
    messageContainer.innerHTML = `<span class="blink">Creating Population...</span>`;
    // put an overlay on top of the stage as the radio buttons are created so they can not be clicked
    overlay.className = "showing transparent";

    // This starts everything off...
    runProgram();
    // Starts the recursion
    function runProgram(){
        setTimeout(createRadioBtnRow, 100);
    }
    // Creates each row of buttons until the screen is full
    function createRadioBtnRow(){
        if(rowCounter <= rows){
            let radioId = '';
            let rowOfBtns = '';
            for( let i=0; i<columns; i++){
                rowPos++;
                radioId = `r${rowCounter}p${rowPos}`;
                totalPopulation++;
                population.push(radioId);
                // only the first person is in the tab order; arrow keys move around the grid
                const tabStop = (rowCounter === 1 && rowPos === 1) ? '0' : '-1';
                rowOfBtns += `<span class="rb"><input type="radio" id="${radioId}" tabindex="${tabStop}" aria-label="Row ${rowCounter}, person ${rowPos}"></span>`;
            }  
            formEl.innerHTML += rowOfBtns;
            popCounter.innerHTML = totalPopulation;
            rowPos = 0;
            rowCounter++;
            runProgram();
        }
        else{
            // adds the handler to all the radio buttons so they function properly
            addRadioBtnClickHandler();
            // hide the overlay that keeps the user from accidentally clicking buttons before they are ready
            overlay.className = "hidden opaque";
            // Starts the initial infection
            //initialInfection();
            setTimeout(function(){
                showPanel('#infopanel1');
            }, speed);
            
        }
    }

    // Starts the initial infecton
    function initialInfection(){
        const highEnd = Math.round((population.length*highMarker)/100);
        const lowEnd = Math.round((population.length*lowMarker)/100);
        numInfected = Math.max(1, getRandomInt(lowEnd, highEnd));
        let percentage = (numInfected/population.length)*100;
        // holds the random percentage of infected population
        percentage = percentage.toFixed(2);
        // copy the population array into the healthy array
        healthy = [...population];
        messageContainer.innerHTML = `<p class="blink">Oh Noos!</p><p>${percentage}% of the population became infected!</p>`;
        setTimeout(function(){
            // Randomly pulls from the healthy array and adds them to the infected array
            for(let i=0; i<numInfected; i++){
                let item = Math.floor(Math.random()*healthy.length);
                document.querySelector(`#${healthy[item]}`).setAttribute('checked', 'checked');
                infected.push(healthy[item]);
                sick[healthy[item]] = 1;
                healthy.splice(item, 1);
            }
            document.querySelector('#infected').innerHTML = numInfected;
            // shows the percentage of infected population
            if(panelNum === 2){
                panelNum = 3;
                document.querySelector('#percentage').innerHTML = percentage;
                showPanel('#infopanel2');
            } else {
                // Starts the first interval which starts the infection
                //setTimeout(startInterval, (2000));
            }
            
        }, (2000));
    }

    function startInterval(){
        messageContainer.innerHTML = `<p class="blink">Time Interval #${timeInterval}</p>`;
        messageContainer.innerHTML +='<div id="percentage-container"><div id="percentage-bar"></div></div>';
        intInfected = [...infected];
        levelTotal = intInfected.length;
        setTimeout(function(){
            transmitInfection();
        }, 3000);
    }

    function transmitInfection(){
        // skip anyone who recovered (by a click) since this interval started
        while(intInfected[counter] && infected.indexOf(intInfected[counter]) === -1){
            counter++;
        }
        if(intInfected[counter]){
            const item = intInfected[counter];
            const parentSpan = document.querySelector(`#${item}`).parentNode;
            parentSpan.classList.add('current');
            const hasHealthyNeighbors = checkForHealthyNeighbors(item);
            if(hasHealthyNeighbors){
                setTimeout(function(){
                    surroundingItem('above', item);
                    setTimeout(function(){
                        surroundingItem('below', item);
                        setTimeout(function(){
                            surroundingItem('left', item);
                            setTimeout(function(){
                                surroundingItem('right', item);
                                setTimeout(function(){
                                    processThisItem(parentSpan, item);  
                                }, speed);
                            }, speed);
                        }, speed);
                    }, speed);
                }, speed);
            }
            else {
                setTimeout(function(){
                    processThisItem(parentSpan, item);
                }, speed);
            } 
        }
        else {
            //empty out this array...
            intInfected = [];
            document.getElementById('percentage-bar').style.width = '100%';
            timeInterval++;
            counter = 0;
            
            //Add check for ending condition here...
            // everyone dead is checked first: then no one is infected either
            if(deaths >= population.length){
                showPanel('#infopanel4');
            }
            else if(numInfected <= 0){
                const data = document.querySelector("#data");
                data.innerHTML = `${deaths} or ${((deaths/population.length)*100).toFixed(3)}% of the population died`;
                showPanel('#infopanel3');
            }
            // everyone still alive is sick (shown once; "Continue Simulation" carries on)
            else if(!shownAllSick && numInfected >= totalPopulation) {
                shownAllSick = true;
                showPanel('#infopanel5');
            }
            else {
                setTimeout(startInterval, 1000);
            }
        }
    }

    function processThisItem(parentElement, item){
        parentElement.classList.remove('current');
        let percentDone = (counter/levelTotal)*100;
        updatePercentageBar(percentDone);
        // a fresh roll for each sick member: die, heal, or (in between) stay sick
        // chance is 0-99: ">= deathMarker" is (100 - deathMarker)%, "< survivalMarker" is survivalMarker%
        const chance = Math.floor(Math.random()*100);
        if( chance >= deathMarker ){ healOrDie = 'die'; }
        else if ( chance < survivalMarker ){ healOrDie = 'heal'; }
        else { healOrDie = 'stay sick'; }
        if(sick[item] >= illnessDuration){
            if(healOrDie == 'die'){
                killMember(item);
            } else if (healOrDie == 'heal'){
                survivedMember(item);
            }
        }
        if(infected.indexOf(item) !== -1){
            sick[item] = sick[item]+1;
        }
        counter++;
        // recursion for the next sick member
        transmitInfection();
    }

    function updatePercentageBar(amountDone){
        const bar = document.getElementById('percentage-bar');
        bar.style.width = amountDone + '%';
    }

    // Returns the radio button next to an item ('above', 'below', 'left' or 'right'), or null at the edge
    function neighborOf(item, position){
        const itemRow = parseInt(item.substring( item.indexOf('r')+1, item.indexOf('p') ) );
        const itemPosition = parseInt(item.substr(item.indexOf('p')+1));
        const offsets = {
            above: [-1, 0],
            below: [1, 0],
            left: [0, -1],
            right: [0, 1]
        };
        const [rowOffset, positionOffset] = offsets[position];
        return document.querySelector(`#r${itemRow + rowOffset}p${itemPosition + positionOffset}`);
    }

    // Healthy means not infected and not dead
    function isHealthy(member){
        return infected.indexOf(member.id) === -1 && !member.disabled;
    }

    function checkForHealthyNeighbors(item){
        return ['above', 'below', 'left', 'right'].some(function(position){
            const neighbor = neighborOf(item, position);
            return neighbor !== null && isHealthy(neighbor);
        });
    }

    // This function checks each surrounding item
    function surroundingItem(position, item){
        const target = neighborOf(item, position);
        if(target){
            const parentSpan = target.parentNode;
            if(isHealthy(target)){
                parentSpan.className = 'rb checking';

                // chance is 0-99, so "< transmissionMarker" gives exactly transmissionMarker%
                const chance = Math.floor(Math.random()*100);
                if(chance < transmissionMarker){
                    infectMember(parentSpan, target);
                }
                else {
                    setTimeout(function(){
                        if(!target.hasAttribute('disabled')){
                            parentSpan.className = 'rb';
                        }
                    }, (speed * 5));
                }
            }
        }
    }

    function killMember(item){
        document.querySelector(`#${item}`).checked = true;
        document.querySelector(`#${item}`).setAttribute('disabled', 'disabled');
        document.querySelector(`#${item}`).parentNode.className = 'rb death';
        tickerDiv.innerHTML += `<span class="died">${item} died!</span>`;
        deaths++;
        numInfected--;
        totalPopulation--;
        document.querySelector('#infected').innerHTML = numInfected;
        document.querySelector('#population').innerHTML = totalPopulation;
        document.querySelector('#dead').innerHTML = deaths;
        const indexInInfected = infected.indexOf(item);
        if(indexInInfected !== -1){
            infected.splice(indexInInfected, 1);
        }
        died.push(item);
        sick[item] = 0;
        setTimeout(function(){
            document.querySelector(`#${item}`).parentNode.className = 'rb dead';
        }, (speed * 5));
    }

    function survivedMember(memberID){
        const thisRbSpan = document.querySelector(`#${memberID}`).parentNode;
        const indexInInfected = infected.indexOf(memberID);
        if(indexInInfected != -1){
            thisRbSpan.className = 'rb healed';
            tickerDiv.innerHTML += `<span class="survived">${memberID} survived!</span>`;
            numInfected--;
            document.querySelector('#infected').innerHTML = numInfected;
            infected.splice(indexInInfected, 1);
            if( healthy.indexOf(memberID) === -1){
                sick[memberID] = 0;
                healthy.push(memberID);
                setTimeout(function(){
                    // skip if they were infected again during the delay
                    if(infected.indexOf(memberID) !== -1){ return; }
                    thisRbSpan.className = 'rb';
                    document.querySelector(`#${memberID}`).checked = false;
                    document.querySelector(`#${memberID}`).removeAttribute('checked');
                }, (speed * 5));
            }
        }
    }

    function infectMember(memberParent, member){
        memberParent.className = 'rb infected';
        const inArray = infected.indexOf(member.id);
        if(inArray === -1){
            infected.push(member.id);
            const indexInhealthy = healthy.indexOf(member.id);
            if(indexInhealthy !== -1){
                healthy.splice(indexInhealthy, 1);
            }
            sick[member.id] = 1;
            numInfected++;
            document.querySelector('#infected').innerHTML = numInfected;
            tickerDiv.innerHTML += `<span>${member.id} became infected!</span>`;
            setTimeout(function(){
                // skip if they recovered (by a click) during the delay
                if(infected.indexOf(member.id) === -1){ return; }
                member.checked = true;
                member.setAttribute('checked', 'checked');
                setTimeout(function(){
                    memberParent.className = 'rb';
                }, (speed * 5));
            }, (speed * 5));
        }
    }

    function addRadioBtnClickHandler(){
        const allRadioBtns = document.querySelectorAll('#theform input[type="radio"]');
        allRadioBtns.forEach(function(eachBtn){
            eachBtn.addEventListener('click', function(evt){
                const thisBtn = evt.target.id;
                handleBtnClick(thisBtn);
            });
        });
    }

    function handleBtnClick(clickedBtn){
        if(infected.indexOf(clickedBtn) != -1){
            survivedMember(clickedBtn);
        }
        else{
            const parentSpan = document.querySelector(`#${clickedBtn}`).parentNode;
            const target = document.querySelector(`#${clickedBtn}`);
            infectMember(parentSpan, target);
            setTimeout(function(){
                parentSpan.className = 'rb';
            }, 1000);
        }
    }

    panelbtns.forEach(function(eachBtn){
        eachBtn.addEventListener('click', function(){
            hidePanels();
            setTimeout(startInterval, 500);
        });
    });

    // handles clicking the restart button in the info panels
    // reloads the page, starting the simulation over.
    restartBtns.forEach(function(eachBtn){
        eachBtn.addEventListener('click', function(){
            location.reload();
        });
    });

    continueBtns.forEach(function(eachBtn){
        eachBtn.addEventListener('click', hidePanels);
    });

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

    // Arrow keys move around the grid; Space infects or heals (as a click does)
    formEl.addEventListener('keydown', function(e){
        const directions = { ArrowUp: 'above', ArrowDown: 'below', ArrowLeft: 'left', ArrowRight: 'right' };
        const direction = directions[e.key];
        if(!direction || e.target.type !== 'radio'){ return; }
        e.preventDefault();
        const next = neighborOf(e.target.id, direction);
        if(next){
            e.target.tabIndex = -1;
            next.tabIndex = 0;
            next.focus();
        }
    });

    /***-------These functions handle the settings------***/

    infoPanelBtn.addEventListener('click', function(){
        showPanel('#infopanel6');
    });

    settingsBtn.addEventListener('click', function(){
        document.querySelector('#new-transmission-rate').innerHTML = newTranmissionRateGuts();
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
    
    function handleNewTransmissionForm(e){
        const thisInput = e.target;
        oneHandle(thisInput, 1);
    }

    function handleNewSurviveForm(){
        leftHandle.call(this);
    }

    function handleNewDieForm(){
        rightHandle2.call(this);
    }

    function handleNewDurationForm(e){
        const thisInput = e.target;
        oneHandle(thisInput, 20);
    }

    function handleNewSimSpeedForm(e){
        const thisInput = e.target;
        oneHandle(thisInput, 20);
    }

    //settings event handlers...
    infectionLowEnd.oninput = leftHandle;
    infectionHighEnd.addEventListener('input', function(e){
        const thisInput = e.target;
        const mode = 'addative';
        rightHandle(thisInput, mode);
    });
    transmission.addEventListener('input', function(e){
        const thisInput = e.target;
        oneHandle(thisInput, 1);
    });
    survive.oninput = leftHandle;
    die.addEventListener('input', function(e){
        const thisInput = e.target;
        const mode = 'subtractive';
        rightHandle(thisInput, mode);
    });

    duration.addEventListener('input', function(e){
        const thisInput = e.target;
        oneHandle(thisInput, 20);
    });

    simSpeed.addEventListener('input', function(e){
        const thisInput = e.target;
        oneHandle(thisInput, 20);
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

    function convertSpeedValue(value){
        switch(value) {
            case 0: speed = 1000; break;
            case 20: speed = 500; break;
            case 40: speed = 300; break;
            case 60: speed = 200; break;
            case 80: speed = 100; break;
            case 100: speed = 50; break;
            default: speed = 100;
        }
    }

    settings.addEventListener('submit', function(e){
        e.preventDefault();
        lowMarker = parseInt(infectionLowEnd.value);
        highMarker = parseInt(infectionHighEnd.value);
        transmissionMarker = parseInt(transmission.value);
        showTransmissionRate();
        survivalMarker = parseInt(survive.value);
        deathMarker = parseInt(die.value);
        illnessDuration = (parseInt(duration.value)/20) + 1;
        const speedValue = parseInt(simSpeed.value);
        convertSpeedValue(speedValue);
        panelNum = 2;
        setTimeout(initialInfection, 500);
        //console.log(`min infected ${infectionLowEnd.value}\n max infected ${infectionHighEnd.value}\n transmission % ${transmission.value}\n survival ${survive.value}\n dying ${die.value} `);
    });

    updateSettings.addEventListener('submit', function(e){
        e.preventDefault();
        transmissionMarker = parseInt(newTransmission.value);
        showTransmissionRate();
        survivalMarker = parseInt(newSurvive.value);
        deathMarker = parseInt(newDie.value);
        illnessDuration = (parseInt(newDuration.value)/20) + 1;
        convertSpeedValue(parseInt(newSimSpeed.value));
        newTransmission.removeEventListener('input', handleNewTransmissionForm, true );
        newSurvive.removeEventListener('input', handleNewSurviveForm, true );
        newDie.removeEventListener('input', handleNewDieForm, true );
        newDuration.removeEventListener('input', handleNewDurationForm, true );
        newSimSpeed.removeEventListener('input', handleNewSimSpeedForm, true );
        //console.log(`transmission % ${newTransmission.value}\n survival ${newSurvive.value}\n dying ${newDie.value}\n duration ${newDuration.value}\n speed ${newSimSpeed.value} `);
    });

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

    /***-------Helper functions------***/

    // keeps the info panel's transmission percentage in step with the settings
    function showTransmissionRate(){
        document.querySelectorAll('.transmission-value').forEach(function(span){
            span.textContent = transmissionMarker;
        });
    }

    function getRandomInt(min, max) {
        return Math.floor(Math.random() * (max - min + 1)) + min;
    }

    /***-------HTML Templates------***/
    function newTranmissionRateGuts(){
        const guts = `
        <div>
            <div fill-left style="width:${transmissionMarker}%;"></div>
            <div inverse-right style="width:${100-transmissionMarker}%;"></div>
            <span thumb style="left:${transmissionMarker}%;"></span>
            <div sign style="left:${transmissionMarker}%;">
                <span class="value">${transmissionMarker}</span>
            </div>
        </div>
        <input type="range" value="${transmissionMarker}" max="95" min="1" step="1" id="new-transmission" aria-label="Transmission rate, percent"> `;
        return guts;
    }

    function newHealthDeathRatesGuts(){
        const guts =`
        <div>
            <div fill-left style="width:${survivalMarker}%;"></div>
            <div fill-right style="width:${100-deathMarker}%;"></div>
            <div middle style="left:${survivalMarker}%;right:${100-deathMarker}%;"></div>
            <span thumb style="left:${survivalMarker}%;"></span>
            <span thumb style="left:${deathMarker}%"></span>
            <div sign style="left:${survivalMarker}%;">
                <span class="value">${survivalMarker}</span>
            </div>
            <div sign style="left:${deathMarker}%;">
                <span class="value">${100-deathMarker}</span>
            </div>
        </div>
        <input type="range" value="${survivalMarker}" max="100" min="1" step="1" id="new-survive" aria-label="Chance of recovering, percent">
        <input type="range" value="${deathMarker}" max="100" min="1" step="1" id="new-die" aria-label="Chance of dying">`;
        return guts;
    }

    function newIllnessDurationGuts(){
        const illnessFormValue = ((illnessDuration-1)*20);
        const guts =`
        <div>
            <div fill-left style="width:${illnessFormValue}%;"></div>
            <div inverse-right style="width:${100-illnessFormValue}%;"></div>
            <span thumb style="left:${illnessFormValue}%;"></span>
            <div sign style="left:${illnessFormValue}%;">
                <span class="value">${illnessDuration-1}</span>
            </div>
        </div>
        <input type="range" value="${illnessFormValue}" max="100" min="0" step="20" id="new-duration" aria-label="Minimum illness duration">`;
        return guts;
    }

    function newSpeedGuts(){
        let speedVal = 100;
        switch(speed) {
            case 1000: speedVal = 0; break;
            case 500: speedVal = 20; break;
            case 300: speedVal = 40; break;
            case 200: speedVal = 60; break;
            case 100: speedVal = 80; break;
            case 50: speedVal = 100; break;
            default: speedVal = 100;
        }
        const guts =`
        <div>
            <div fill-left style="width:${speedVal}%;"></div>
            <div inverse-right style="width:${100-speedVal}%;"></div>
            <span thumb style="left:${speedVal}%;"></span>
            <div sign style="left:${speedVal}%;">
                <span class="value">${speedVal/20}</span>
            </div>
        </div>
        <input type="range" value="${speedVal}" max="100" min="0" step="20" id="new-speed" aria-label="Simulation speed">`;
        return guts;
    }
    
})();