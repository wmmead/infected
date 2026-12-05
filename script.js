(function(){
    "use strict";

    // DOM Elements
    const overlay = document.querySelector('#overlay');
    const navBtn = document.querySelector('#mobilenav img');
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
                rowOfBtns += `<span class="rb"><input type="radio" id="${radioId}"></span>`;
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
                overlay.className = "fade-in frosted";
                document.querySelector('#infopanel1').className = "infopanel showing";
            }, speed);
            
        }
    }

    // Starts the initial infecton
    function initialInfection(){
        const highEnd = Math.round((population.length*highMarker)/100);
        const lowEnd = Math.round((population.length*lowMarker)/100);
        numInfected = getRandomInt(lowEnd, highEnd);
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
                overlay.className = "fade-in frosted";
                document.querySelector('#percentage').innerHTML = percentage;
                document.querySelector('#infopanel2').className = "infopanel showing";
            } else {
                // Starts the first interval which starts the infection
                //setTimeout(startInterval, (2000));
            }
            
        }, (2000));
    }

    function startInterval(){
        messageContainer.innerHTML = `<p class="blink">Time Interval #${timeInterval}</p>`;
        messageContainer.innerHTML +='<div id="percentage-container"><div id="percentage-bar">';
        intInfected = [...infected];
        levelTotal = intInfected.length;
        setTimeout(function(){
            transmitInfection();
        }, 3000);
    }

    function transmitInfection(){
        const chance = Math.floor(Math.random()*100);
        if( chance >= deathMarker ){ healOrDie = 'die'; }
        else if ( chance <= survivalMarker ){ healOrDie = 'heal'; }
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
            if(healthy.length >= totalPopulation || numInfected == 0){
                const thisPanel = "#infopanel3";
                overlay.className = "fade-in frosted";
                const data = document.querySelector("#data");
                data.innerHTML = `${deaths} or ${((deaths/population.length)*100).toFixed(3)}% of the population died`;
                document.querySelector(thisPanel).className = "infopanel showing";
            }
            else if(deaths >= population.length){
                const thisPanel = "#infopanel4";
                overlay.className = "fade-in frosted";
                document.querySelector(thisPanel).className = "infopanel showing";
            }
            else if(infected.length >= population.length) {
                const thisPanel = "#infopanel5";
                overlay.className = "fade-in frosted";
                document.querySelector(thisPanel).className = "infopanel showing";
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
        if(sick[item] >= illnessDuration){
            if(healOrDie == 'die'){
                killMember(item);
            } else if (healOrDie == 'heal'){
                survivedMember(item);
            } 
        }
        sick[item] = sick[item]+1;
        counter++;
        // recursion for the next sick member
        transmitInfection();
    }

    function updatePercentageBar(amountDone){
        const bar = document.getElementById('percentage-bar');
        bar.style.width = amountDone + '%';
    }

    function checkForHealthyNeighbors(item){
        const itemRow = parseInt(item.substring( item.indexOf('r')+1, item.indexOf('p') ) );
        const itemPosition = parseInt(item.substr(item.indexOf('p')+1));
        let targetId;
        let numOfHealthyNeighbors = 0;
        let offset = -1;
        targetId = `#r${itemRow + offset}p${itemPosition}`;
        const above = document.querySelector(targetId);
        if(above){
           if(above.checked === false) { 
               numOfHealthyNeighbors++;
               return true; } 
        }

        offset = 1;
        const below = document.querySelector(targetId);
        if(below){
           if(below.checked === false) { 
               numOfHealthyNeighbors++; 
               return true; 
            } 
        }

        offset = -1;
        targetId = `#r${itemRow}p${itemPosition + offset}`;
        const left = document.querySelector(targetId);
        if(left){
           if(left.checked === false) { 
               numOfHealthyNeighbors++; 
               return true; 
            } 
        }

        offset = 1;
        const right = document.querySelector(targetId);
        if(right){
           if(right.checked === false) { 
               numOfHealthyNeighbors++;
               return true; } 
        }
        return false;
    }

    // This function checks each surrounding item
    function surroundingItem(position, item){
        const itemRow = parseInt(item.substring( item.indexOf('r')+1, item.indexOf('p') ) );
        const itemPosition = parseInt(item.substr(item.indexOf('p')+1));
        let targetId;
        let offset;
        if(position == 'above'){
            offset = -1;
            targetId = `#r${itemRow + offset}p${itemPosition}`;
        }
        else if( position == 'below'){
            offset = 1;
            targetId = `#r${itemRow + offset}p${itemPosition}`;
        }
        else if( position == 'left'){
            offset = -1;
            targetId = `#r${itemRow}p${itemPosition + offset}`;
        }
        else if( position == 'right'){
            offset = 1;
            targetId = `#r${itemRow}p${itemPosition + offset}`;
        }
        if(document.querySelector(targetId)){
            const parentSpan = document.querySelector(targetId).parentNode;
            const target = document.querySelector(targetId);
            if(target.attributes.length < 3){
                parentSpan.className = 'rb checking';

                const chance = Math.floor(Math.random()*100);
                if(chance <= transmissionMarker){
                    //has neither checked or disabled
                    if(target.attributes.length < 3){
                        infectMember(parentSpan, target);
                    }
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
        const removed = infected.splice(indexInInfected, 1);
        died.push(removed);
        sick[removed] = 0;
        setTimeout(function(){
            document.querySelector(`#${item}`).parentNode.className = 'rb dead';
        }, (speed * 5));
    }

    function survivedMember(memberID){
        const thisRbSpan = document.querySelector(`#${memberID}`).parentNode;
        thisRbSpan.className = 'rb healed';
        tickerDiv.innerHTML += `<span class="survived">${memberID} survived!</span>`;
        numInfected--;
        document.querySelector('#infected').innerHTML = numInfected;
        const indexInInfected = infected.indexOf(memberID);
        if(indexInInfected != -1){
            const survived = infected.splice(indexInInfected, 1);
            if( healthy.indexOf(survived) === -1){
                sick[survived] = 0;
                healthy.push(survived);
                setTimeout(function(){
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
            const newSick = healthy.splice(indexInhealthy, 1);
            sick[newSick] = 1;
            numInfected++;
            document.querySelector('#infected').innerHTML = numInfected;
            tickerDiv.innerHTML += `<span>${member.id} became infected!</span>`;
            setTimeout(function(){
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
            infoPanels.forEach(function(eachPanel){
                eachPanel.className = 'infopanel';
            });
            overlay.className = "fade-out frosted";
            setTimeout(startInterval, 500);
            setTimeout(function(){
                overlay.className = "opaque hidden";
            }, 1200);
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
        eachBtn.addEventListener('click', function(){
            infoPanels.forEach(function(eachPanel){
                eachPanel.className = 'infopanel';
            });
            overlay.className = "fade-out frosted";
            setTimeout(function(){
                overlay.className = "opaque hidden";
            }, 1200);
        });
    });

    navBtn.addEventListener('click', function(){
        if(panel.classList.contains('closed-panel')){
            panel.className = 'open-panel';
            navBtn.className = 'point-left';
            heading.className = 'open-heading';
        } else {
            panel.className = 'closed-panel';
            navBtn.className = 'point-right';
            heading.className = 'closed-heading';
        }
    });

    /***-------These functions handle the settings------***/

    infoPanelBtn.addEventListener('click', function(){
        const thisPanel = "#infopanel6";
        overlay.className = "fade-in frosted";
        document.querySelector(thisPanel).className = "infopanel showing";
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

        const thisPanel = "#infopanel7";
        overlay.className = "fade-in frosted";

        document.querySelector(thisPanel).className = "infopanel showing";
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
        newSurvive.oninput = leftHandle;
    }

    function handleNewDieForm(){
        newDie.oninput = rightHandle2;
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
        var inverse = Math.round((100-value));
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
        var inverse = Math.round((100-value));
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
        var scaledValue = Math.round(value/scale);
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

    /***-------Helper functions------***/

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
                <span id="value">${transmissionMarker}</span>
            </div>
        </div>
        <input type="range" value="${transmissionMarker}" max="95" min="1" step="1" id="new-transmission"> `;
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
                <span id="value">${survivalMarker}</span>
            </div>
            <div sign style="left:${deathMarker}%;">
                <span id="value">${100-deathMarker}</span>
            </div>
        </div>
        <input type="range" value="${survivalMarker}" max="100" min="1" step="1" id="new-survive">
        <input type="range" value="${deathMarker}" max="100" min="1" step="1" id="new-die">`;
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
                <span id="value">${illnessDuration-1}</span>
            </div>
        </div>
        <input type="range" value="${illnessFormValue}" max="100" min="0" step="20" id="new-duration">`;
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
                <span id="value">${speedVal/20}</span>
            </div>
        </div>
        <input type="range" value="${speedVal}" max="100" min="0" step="20" id="new-speed">`;
        return guts;
    }
    
})();