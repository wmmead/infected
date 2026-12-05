/*
 * Sound for Infected!, made with the Web Audio API: no audio files.
 *
 * Every sound goes through one chain:
 *
 *   voices → bus → compressor → master volume → speakers
 *                ↘ reverb → wet ↗
 *
 * The compressor turns the level down when many sounds overlap, so a busy moment
 * gets fuller instead of distorted. The reverb is a short room made from decaying
 * noise, mixed in quietly so the tones don't sound dry and electronic.
 *
 * Each sound is a small voice, not a single oscillator: two oscillators (detuned, or
 * a tone plus a quieter partial for a bell) → a lowpass filter that closes as the note
 * fades (bright, then darker, like a plucked string) → a volume envelope → a stereo
 * panner. Every pitch comes from one key (C minor by default), so notes that overlap
 * still sound fine together, and the drone wanders between notes of the same key.
 *
 *   Sound.toggle()                       turn sound on or off (call it from a click)
 *   Sound.play('infect', {row, col, rows, cols})   'infect' | 'heal' | 'die'
 *   Sound.play('eradicated') / Sound.play('allDead')   short phrases for the end screens
 *   Sound.play('tick')                   the steady pulse, once per simulation step
 *   Sound.play('hat', {col, cols})       a hi-hat for clicking a person
 *   Sound.drone(amount)                  a low, continuous sound: 0 = silent, 1 = everyone sick
 *   Sound.setPace(ms)                    the simulation's milliseconds per step
 *   Sound.setPaused(true / false)        the drone fades out while paused (sound stays on)
 */
const Sound = (function(){
    "use strict";

    // Scales as semitones above the tonic
    const SCALES = {
        minor:           [0, 2, 3, 5, 7, 8, 10],    // natural minor: C D E♭ F G A♭ B♭
        harmonicMinor:   [0, 2, 3, 5, 7, 8, 11],    // B instead of B♭: more drama
        minorPentatonic: [0, 3, 5, 7, 10]           // C E♭ F G B♭: nothing can clash
    };

    // The key every sound uses. tonic: 0 = C, 1 = C♯ … 9 = A, 11 = B
    const key = { tonic: 0, scale: 'minor' };

    // The voices. Every number here can be tried in sound-lab.html.
    //   root     MIDI note of the lowest pitch (48 = C3, 60 = C4); moved to the nearest
    //            note in the key if it isn't in it
    //   range    how many scale notes the grid's rows spread over (top row = highest)
    //   wave     oscillator shape: sine, triangle, sawtooth, square
    //   ratio    second oscillator's pitch as a multiple of the first (1 = same pitch)
    //   partial  second oscillator's volume compared with the first
    //   detune   cents the two oscillators are pulled apart (warmth; 0 for a pure bell)
    //   attack   seconds to reach full volume (at least a few ms, or it clicks)
    //   decay    seconds to fade out
    //   bright / dark   filter cutoff (Hz) at the start and the end of the note
    //                   (dark above bright opens the filter instead: the note gets brighter)
    //   q        filter resonance
    //   glide    semitones the pitch slides by over the note (negative = down)
    //   level    volume of this voice
    //   reverb   how much of it goes to the reverb
    const voices = {
        infect: { root: 48, range: 3, wave: 'triangle', ratio: 0.97, partial: 0.82, detune: 7,
                  attack: 0.018, decay: 0.35, bright: 2200, dark: 3760, q: 2.1,
                  glide: -8, level: 0.55, reverb: 0.17 },
        heal:   { root: 51, range: 3, wave: 'sine', ratio: 3, partial: 0.18, detune: 23,
                  attack: 0.019, decay: 1.75, bright: 5000, dark: 1400, q: 0.7,
                  glide: 0, level: 0.1, reverb: 0.8 },
        die:    { root: 43, range: 2, wave: 'sine', ratio: 1.26, partial: 0.71, detune: 4,
                  attack: 0.316, decay: 2.53, bright: 9340, dark: 3030, q: 13.2,
                  glide: -7.5, level: 0.65, reverb: 0.87 }
    };

    // The tick: a quiet, steady pulse on every simulation step, the outbreak's clock.
    // It has its own settings because it isn't a pitched voice.
    //   sound    'click' (a burst of filtered noise, like a clock) or 'wood' (a short knock)
    //   pitch    Hz: the centre of the noise filter (click, try 2000-5000) or the knock's
    //            note (wood, try 600-1200)
    //   q        how narrow the noise filter is: higher sounds more pitched (click only)
    //   decay    seconds: keep it very short
    //   level    volume: keep it low, it plays all the time
    //   accent   how much louder the first tick of each group is (1 = no accent)
    //   accentEvery  ticks in a group (4 = counting 1-2-3-4)
    //   minGap   seconds: when steps come faster than this, some skip their tick, so the
    //            fastest speeds give a steady pulse instead of a buzz
    //   reverb   how much of it goes to the reverb
    const tick = { sound: 'wood', pitch: 523, q: 5.5, decay: 0.03, level: 0.16,
                   accent: 1.2, accentEvery: 4, minGap: 0.15, reverb: 0.1 };

    // The hi-hat: the sound of clicking a person. Not pitched, so it ignores the key.
    //   sound    'metal' (six square waves at clashing pitches, the classic drum-machine
    //            hi-hat) or 'noise' (white noise, a softer, airier hat)
    //   tone     Hz: the lowest of the six squares (metal only); higher sounds smaller
    //   band     Hz: the centre of the bandpass filter that gives it its shimmer
    //   cutoff   Hz: the highpass filter that takes away everything below the sizzle
    //   decay    seconds: about 0.05 is a closed hat, 0.3 or more an open one
    //   level    volume
    //   reverb   how much of it goes to the reverb
    const hat = { sound: 'metal', tone: 81, band: 3500, cutoff: 7000, decay: 0.265,
                  level: 0.5, reverb: 0.47 };

    // The drone: one continuous low sound that follows how much of the population is
    // sick (the `amount`, 0 to 1). More sickness: louder, brighter, and a fifth fades in.
    //   root     MIDI note of its home note (36 = C2), moved into the key if needed
    //   wave     oscillator shape
    //   detune   cents between its two oscillators: slow beating, so it feels alive
    //   fifth    volume of the fifth above at amount 1 (adds tension as it grows)
    //   level    volume at amount 1
    //   dark / bright   filter cutoff (Hz) at amount 0 and amount 1
    //   q        filter resonance
    //   wobble   speed (Hz) of the slow filter movement: it breathes
    //   depth    how far the filter moves, as a share of its cutoff
    //   glide    seconds to follow a change in amount (no jumps)
    //   reverb   how much of it goes to the reverb
    //   wander   average seconds between moves to another note of the key (0 = stays home)
    //   slide    seconds the pitch takes to glide to the new note
    //   home     chance (0 to 1) that a move away from home goes back home
    const drone = { root: 36, wave: 'sawtooth', detune: 8, fifth: 0.35, level: 0.08,
                    dark: 120, bright: 900, q: 1.6, wobble: 0.24, depth: 0.2,
                    glide: 1.7, reverb: 0.14, wander: 20, slide: 3, home: 0.2 };

    // The shared chain and limits
    const mix = {
        volume: 0.7,          // master volume after the compressor
        maxVoices: 6,         // more than this at once and new notes are skipped
        minGap: 0.06          // seconds between two sounds of the same kind
    };

    let engine = null;        // the chain, built on the first toggle (browsers need a click first)
    let on = false;
    let pace = 200;           // ms per simulation step; faster runs get shorter, quieter notes

    /*** The chain ***/

    function buildEngine(ctx){
        const bus = ctx.createGain();

        const compressor = ctx.createDynamicsCompressor();
        compressor.threshold.value = -18;
        compressor.knee.value = 12;
        compressor.ratio.value = 4;
        compressor.attack.value = 0.005;
        compressor.release.value = 0.2;

        const master = ctx.createGain();
        master.gain.value = mix.volume;

        const reverb = ctx.createConvolver();
        reverb.buffer = roomImpulse(ctx, 1.8);
        const wet = ctx.createGain();     // each voice sends its own amount in here

        bus.connect(compressor);
        wet.connect(reverb);
        reverb.connect(compressor);
        compressor.connect(master);
        master.connect(ctx.destination);

        return { ctx, bus, wet, master, endTimes: [], lastPlayed: {},
                 noise: noiseBuffer(ctx, 1), tickCount: 0, lastTick: -1, drone: null };
    }

    // One second of white noise, made once and reused by every click
    function noiseBuffer(ctx, seconds){
        const buffer = ctx.createBuffer(1, Math.floor(ctx.sampleRate * seconds), ctx.sampleRate);
        const data = buffer.getChannelData(0);
        for(let i = 0; i < data.length; i++){
            data[i] = Math.random() * 2 - 1;
        }
        return buffer;
    }

    // A reverb's "impulse response": what a room does to one click. Noise that fades
    // away quickly sounds like a small, soft room. Two channels differ, so it's wide.
    function roomImpulse(ctx, seconds){
        const length = Math.floor(ctx.sampleRate * seconds);
        const buffer = ctx.createBuffer(2, length, ctx.sampleRate);
        for(let channel = 0; channel < 2; channel++){
            const data = buffer.getChannelData(channel);
            for(let i = 0; i < length; i++){
                data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / length, 4);
            }
        }
        return buffer;
    }

    /*** Voices ***/

    // MIDI note number to frequency: A4 (69) is 440 Hz, each semitone is ×2^(1/12)
    function frequency(note){
        return 440 * Math.pow(2, (note - 69) / 12);
    }

    // The nth note of the scale above a root (n can go past one octave)
    // Is this MIDI note in the key?
    function inKey(midi){
        const degree = ((midi - key.tonic) % 12 + 12) % 12;
        return (SCALES[key.scale] || SCALES.minor).includes(degree);
    }

    // The nearest note in the key (the one below on a tie)
    function snap(midi){
        midi = Math.round(midi);
        for(const step of [0, -1, 1, -2, 2]){
            if(inKey(midi + step)){ return midi + step; }
        }
        return midi;
    }

    // The nth note of the key, counting up from a root (snapped into the key first)
    function scaleNote(root, n){
        let midi = snap(root);
        for(let i = 0; i < n; i++){
            do { midi++; } while(!inKey(midi));
        }
        return midi;
    }

    // Hz to MIDI note number, the other way from frequency()
    function midiOf(hz){
        return 69 + 12 * Math.log2(hz / 440);
    }

    // A little variety, so a repeated sound isn't identical: 1 ± amount
    function vary(amount){
        return 1 + (Math.random() * 2 - 1) * amount;
    }

    // Play one note of a voice. Returns false if the limits skipped it.
    function note(p, midi, when, pan, kind){
        const e = engine;
        const ctx = e.ctx;

        // Limits: one sound of a kind per minGap, and no more than maxVoices at once
        if(kind && e.lastPlayed[kind] !== undefined && when - e.lastPlayed[kind] < mix.minGap){ return false; }
        e.endTimes = e.endTimes.filter(t => t > when);
        if(e.endTimes.length >= mix.maxVoices){ return false; }
        if(kind){ e.lastPlayed[kind] = when; }

        // Fast simulations get shorter, quieter notes so they don't pile up
        const busy = pace < 150 ? 0.6 : 1;
        const decay = p.decay * busy;
        const level = p.level * busy * vary(0.1);
        const end = when + p.attack + decay;
        e.endTimes.push(end);

        const freq = frequency(midi);
        const osc1 = ctx.createOscillator();
        const osc2 = ctx.createOscillator();
        osc1.type = osc2.type = p.wave;
        osc1.frequency.value = freq;
        osc2.frequency.value = freq * p.ratio;
        osc1.detune.value = -p.detune;
        osc2.detune.value = p.detune;
        if(p.glide){
            // Slide both oscillators by the same interval over the note
            const slide = Math.pow(2, p.glide / 12);
            [osc1, osc2].forEach(function(osc){
                osc.frequency.setValueAtTime(osc.frequency.value, when);
                osc.frequency.exponentialRampToValueAtTime(osc.frequency.value * slide, end);
            });
        }

        const partial = ctx.createGain();
        partial.gain.value = p.partial;

        // The filter starts bright and closes as the note fades
        const filter = ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.Q.value = p.q;
        filter.frequency.setValueAtTime(p.bright * vary(0.1), when);
        filter.frequency.exponentialRampToValueAtTime(p.dark, end);

        // Volume envelope. Exponential ramps can't reach 0, so start and end at 0.0001
        // (-80 dB, silent). The ear hears an exponential fade as smooth; a straight
        // line seems to hang, then drop off.
        const amp = ctx.createGain();
        amp.gain.setValueAtTime(0.0001, when);
        amp.gain.exponentialRampToValueAtTime(level, when + p.attack);
        amp.gain.exponentialRampToValueAtTime(0.0001, end);

        const panner = ctx.createStereoPanner();
        panner.pan.value = pan;

        const send = ctx.createGain();
        send.gain.value = p.reverb;

        osc1.connect(filter);
        osc2.connect(partial).connect(filter);
        filter.connect(amp).connect(panner);
        panner.connect(e.bus);
        panner.connect(send).connect(e.wet);

        osc1.start(when);
        osc2.start(when);
        osc1.stop(end + 0.05);
        osc2.stop(end + 0.05);

        // Free the nodes once the note is over
        osc1.onended = function(){
            [osc1, osc2, partial, filter, amp, panner, send].forEach(node => node.disconnect());
        };
        return true;
    }

    // Where a person is becomes how they sound: the column pans left to right,
    // the row picks the note (top row highest), so a spreading cluster moves in pitch.
    function placeNote(p, where){
        const rows = where.rows || 1;
        const cols = where.cols || 1;
        const row = where.row === undefined ? Math.floor(Math.random() * rows) : where.row;
        const col = where.col === undefined ? Math.floor(Math.random() * cols) : where.col;
        const height = rows > 1 ? 1 - row / (rows - 1) : 0.5;
        const n = Math.round(height * (p.range - 1));
        const pan = cols > 1 ? (col / (cols - 1) * 2 - 1) * 0.7 : 0;
        return { midi: scaleNote(p.root, n), pan };
    }

    // One tick. Ticks don't count against maxVoices: they are too short to pile up.
    function playTick(when){
        const e = engine;
        const ctx = e.ctx;
        const t = tick;
        if(when - e.lastTick < t.minGap - 0.001){ return false; }
        e.lastTick = when;

        const group = Math.max(1, Math.round(t.accentEvery));
        const accented = e.tickCount % group === 0;
        e.tickCount++;
        // A sine puts all its energy in one pitch, so it is much louder than the same
        // level of filtered noise: scale it down so switching sounds keeps the volume
        const loudness = t.sound === 'wood' ? 0.2 : 1;
        const level = t.level * loudness * (accented ? t.accent : 1) * vary(0.05);
        const end = when + t.decay;

        const amp = ctx.createGain();
        amp.gain.setValueAtTime(0.0001, when);
        amp.gain.exponentialRampToValueAtTime(level, when + 0.002);
        amp.gain.exponentialRampToValueAtTime(0.0001, end);

        let source;
        const nodes = [amp];
        if(t.sound === 'wood'){
            // A sine whose pitch drops fast sounds like a knock on wood. Its pitch is moved
            // to the nearest note in the key; the accent is four scale notes up (a fifth).
            source = ctx.createOscillator();
            const home = snap(midiOf(t.pitch));          // in the key
            const pitch = frequency(accented ? scaleNote(home, 4) : home);
            source.frequency.setValueAtTime(pitch, when);
            source.frequency.exponentialRampToValueAtTime(pitch * 0.6, end);
            source.connect(amp);
            source.start(when);
        } else {
            // Noise through a narrow bandpass filter: a clock-like tick.
            // The accent is a little lower, like a tock.
            source = ctx.createBufferSource();
            source.buffer = e.noise;
            const filter = ctx.createBiquadFilter();
            filter.type = 'bandpass';
            filter.frequency.value = t.pitch * (accented ? 0.75 : 1);
            filter.Q.value = t.q;
            source.connect(filter).connect(amp);
            nodes.push(filter);
            source.start(when, Math.random() * 0.9);   // a different slice of noise each time
        }
        source.stop(end + 0.02);

        const send = ctx.createGain();
        send.gain.value = t.reverb;
        amp.connect(e.bus);
        amp.connect(send).connect(e.wet);
        nodes.push(send, source);
        source.onended = function(){
            nodes.forEach(node => node.disconnect());
        };
        return true;
    }

    // The drone's nodes are made once and keep running; changes only move their settings.
    // An LFO (a slow oscillator, too slow to hear as a pitch) moves the filter up and down.
    function startDrone(when){
        const ctx = engine.ctx;
        const d = {
            osc1: ctx.createOscillator(),
            osc2: ctx.createOscillator(),
            osc3: ctx.createOscillator(),        // the fifth
            fifthGain: ctx.createGain(),
            filter: ctx.createBiquadFilter(),
            lfo: ctx.createOscillator(),
            lfoGain: ctx.createGain(),
            amp: ctx.createGain(),
            send: ctx.createGain()
        };
        d.offset = 0;                  // semitones away from home; wandering changes it
        d.amount = 0;
        d.nextMove = when + drone.wander;
        const freq = frequency(snap(drone.root));
        d.osc1.frequency.value = d.osc2.frequency.value = freq;
        d.osc3.frequency.value = freq * 1.5;
        d.fifthGain.gain.value = 0;
        d.filter.type = 'lowpass';
        d.filter.frequency.value = drone.dark;
        d.amp.gain.value = 0;
        d.lfo.type = 'sine';

        d.osc1.connect(d.filter);
        d.osc2.connect(d.filter);
        d.osc3.connect(d.fifthGain).connect(d.filter);
        d.lfo.connect(d.lfoGain).connect(d.filter.frequency);
        d.filter.connect(d.amp);
        d.amp.connect(engine.bus);
        d.amp.connect(d.send).connect(engine.wet);
        [d.osc1, d.osc2, d.osc3, d.lfo].forEach(osc => osc.start(when));
        engine.drone = d;

        // Check four times a second whether it's time to wander (not when only measuring)
        if(!(ctx instanceof OfflineAudioContext)){
            const e = engine;
            setInterval(function(){
                if(e.ctx.state === 'running'){ wander(d, e.ctx.currentTime); }
            }, 250);
        }
    }

    // The notes the drone can move to: in the key, within a fourth below and a fifth
    // above home, and only those whose fifth is in the key too (so the fifth that fades
    // in never clashes). In C minor: G, A♭, B♭, C, E♭, F, G (D is left out: its fifth is A).
    function droneNotes(home){
        const notes = [];
        for(let midi = home - 5; midi <= home + 7; midi++){
            if(inKey(midi) && inKey(midi + 7)){ notes.push(midi); }
        }
        return notes;
    }

    // Now and then, glide to another note. Only while it can be heard.
    function wander(d, now){
        const p = drone;
        if(p.wander <= 0 || d.amount <= 0 || now < d.nextMove){ return; }
        d.nextMove = now + p.wander * (0.5 + Math.random());    // not too regular
        const home = snap(p.root);
        if(d.offset !== 0 && Math.random() < p.home){
            d.offset = 0;
        } else {
            const choices = droneNotes(home).filter(midi => midi !== home + d.offset);
            if(!choices.length){ return; }
            d.offset = choices[Math.floor(Math.random() * choices.length)] - home;
        }
        dronePitch(d, now);
    }

    // Glide all three oscillators to the current note (and its fifth) over `slide` seconds
    function dronePitch(d, when){
        const freq = frequency(snap(drone.root) + d.offset);
        const tc = Math.max(0.01, drone.slide / 3);
        d.osc1.frequency.setTargetAtTime(freq, when, tc);
        d.osc2.frequency.setTargetAtTime(freq, when, tc);
        d.osc3.frequency.setTargetAtTime(freq * 1.5, when, tc);
    }

    function setDrone(amount, when){
        if(!engine.drone){ startDrone(when); }
        const d = engine.drone;
        const p = drone;
        amount = Math.min(1, Math.max(0, amount));
        // setTargetAtTime glides towards a value: after one time constant it is 63% of
        // the way, after three about 95%, so glide / 3 arrives in about `glide` seconds
        const tc = Math.max(0.01, p.glide / 3);
        // Coming back from silence: start a fresh wait before the next move
        if(d.amount <= 0 && amount > 0){ d.nextMove = when + p.wander * (0.5 + Math.random()); }
        d.amount = amount;

        [d.osc1, d.osc2, d.osc3].forEach(osc => { osc.type = p.wave; });
        dronePitch(d, when);
        d.osc1.detune.setTargetAtTime(-p.detune, when, tc);
        d.osc2.detune.setTargetAtTime(p.detune, when, tc);
        d.osc3.detune.setTargetAtTime(p.detune / 2, when, tc);
        d.fifthGain.gain.setTargetAtTime(p.fifth * amount, when, tc);

        // Cutoff moves exponentially from dark to bright, as pitch is heard
        const cutoff = p.dark * Math.pow(p.bright / p.dark, amount);
        d.filter.frequency.setTargetAtTime(cutoff, when, tc);
        d.filter.Q.setTargetAtTime(p.q, when, tc);
        d.lfo.frequency.setTargetAtTime(p.wobble, when, tc);
        d.lfoGain.gain.setTargetAtTime(cutoff * p.depth, when, tc);

        // Silent at 0; otherwise it starts at a third of its level and grows
        const level = amount > 0 ? p.level * (0.3 + 0.7 * amount) : 0;
        d.amp.gain.setTargetAtTime(level, when, tc);
        d.send.gain.setTargetAtTime(p.reverb, when, tc);
    }

    // The six ratios of a drum machine's hi-hat: no two in a simple ratio, so together
    // they sound like metal instead of a chord
    const HAT_RATIOS = [2, 3, 4.16, 5.43, 6.79, 8.21];

    function playHat(when, pan){
        const ctx = engine.ctx;
        const h = hat;
        const end = when + h.decay;

        const band = ctx.createBiquadFilter();
        band.type = 'bandpass';
        band.frequency.value = h.band;
        band.Q.value = 1;
        const high = ctx.createBiquadFilter();
        high.type = 'highpass';
        high.frequency.value = h.cutoff;

        // A very fast attack and a short exponential fade: the "tss"
        const amp = ctx.createGain();
        amp.gain.setValueAtTime(0.0001, when);
        amp.gain.exponentialRampToValueAtTime(h.level * vary(0.1), when + 0.001);
        amp.gain.exponentialRampToValueAtTime(0.0001, end);

        const panner = ctx.createStereoPanner();
        panner.pan.value = pan;
        const send = ctx.createGain();
        send.gain.value = h.reverb;

        let sources;
        if(h.sound === 'noise'){
            const noise = ctx.createBufferSource();
            noise.buffer = engine.noise;
            sources = [noise];
        } else {
            sources = HAT_RATIOS.map(function(ratio){
                const osc = ctx.createOscillator();
                osc.type = 'square';
                osc.frequency.value = h.tone * ratio;
                return osc;
            });
        }
        // The filters keep only the top of the squares (most of their energy is lower),
        // while noise is all highs: these make the two about as loud as each other
        const mixer = ctx.createGain();
        mixer.gain.value = h.sound === 'noise' ? 0.5 : 0.6;
        sources.forEach(function(source){
            source.connect(mixer);
            source.start(when, source.buffer ? Math.random() * 0.9 : 0);
            source.stop(end + 0.02);
        });

        mixer.connect(band).connect(high).connect(amp).connect(panner);
        panner.connect(engine.bus);
        panner.connect(send).connect(engine.wet);
        sources[0].onended = function(){
            sources.concat([mixer, band, high, amp, panner, send]).forEach(node => node.disconnect());
        };
    }

    // Left to right across the grid, like the notes
    function hatPan(where){
        const cols = where.cols || 1;
        return cols > 1 && where.col !== undefined ? (where.col / (cols - 1) * 2 - 1) * 0.7 : 0;
    }

    // The end screens: a few notes in a row
    const PHRASES = {
        eradicated: { voice: 'heal', steps: [0, 2, 4, 5, 7], gap: 0.14 },   // rising
        allDead:    { voice: 'die',  steps: [5, 4, 2, 1, 0], gap: 0.45 }    // falling
    };

    function phrase(name, when){
        const ph = PHRASES[name];
        const p = voices[ph.voice];
        ph.steps.forEach(function(step, i){
            note(p, scaleNote(p.root, step), when + i * ph.gap, 0);
        });
    }

    /*** The interface ***/

    function play(kind, where){
        if(!on || !engine){ return; }
        where = where || {};
        const when = engine.ctx.currentTime + (where.delay || 0) + 0.01;
        if(kind === 'tick'){ playTick(when); return; }
        if(kind === 'hat'){ playHat(when, hatPan(where)); return; }
        if(PHRASES[kind]){ phrase(kind, when); return; }
        const p = voices[kind];
        if(!p){ return; }
        const placed = placeNote(p, where);
        note(p, placed.midi, when, placed.pan, kind);
    }

    // The drone follows `amount`: the share of the population that is sick, 0 to 1
    // While the simulation is paused the drone fades out, and comes back on Play.
    // Paused is not muted: the sound setting stays as the user left it.
    let paused = false;
    let droneAmount = 0;

    function setDroneAmount(amount){
        droneAmount = amount;
        if(!on || !engine){ return; }
        setDrone(paused ? 0 : amount, engine.ctx.currentTime);
    }

    function setPaused(value){
        paused = Boolean(value);
        setDroneAmount(droneAmount);
    }

    // Must be called from a click or key press: browsers keep audio silent until then
    function toggle(force){
        on = force === undefined ? !on : Boolean(force);
        if(on && !engine){
            engine = buildEngine(new AudioContext());
        }
        if(engine){
            if(on){ engine.ctx.resume(); } else { engine.ctx.suspend(); }
        }
        return on;
    }

    function setPace(ms){
        pace = ms;
    }

    function setVolume(value){
        mix.volume = value;
        if(engine){ engine.master.gain.value = value; }
    }

    // For checking levels: play `script(play)` into an OfflineAudioContext, which renders
    // faster than real time without sound, and return the loudest sample (1.0 = clipping).
    async function measure(seconds, script){
        const saved = { engine, on };
        const offline = new OfflineAudioContext(2, Math.ceil(44100 * seconds), 44100);
        engine = buildEngine(offline);
        on = true;
        try {
            script(function(kind, where){
                where = where || {};
                const when = (where.at || 0) + 0.01;
                if(kind === 'tick'){ playTick(when); return; }
                if(kind === 'hat'){ playHat(when, hatPan(where)); return; }
                if(kind === 'drone'){ setDrone(where.amount, when); return; }
                if(PHRASES[kind]){ phrase(kind, when); return; }
                const placed = placeNote(voices[kind], where);
                note(voices[kind], placed.midi, when, placed.pan, kind);
            });
        } finally {
            engine = saved.engine;
            on = saved.on;
        }
        const buffer = await offline.startRendering();
        let peak = 0;
        for(let c = 0; c < buffer.numberOfChannels; c++){
            const data = buffer.getChannelData(c);
            for(let i = 0; i < data.length; i++){
                peak = Math.max(peak, Math.abs(data[i]));
            }
        }
        return peak;
    }

    return {
        toggle,
        play,
        setPace,
        setVolume,
        measure,
        voices,
        tick,
        hat,
        key,
        scales: Object.keys(SCALES),
        droneSettings: drone,
        drone: setDroneAmount,
        setPaused,
        mix,
        isOn: () => on
    };
})();
