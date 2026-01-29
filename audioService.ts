import { MusicGenre } from '../types';

export class AudioService {
  private audioCtx: AudioContext | null = null;
  private activeNodes: AudioNode[] = [];
  private sequencerInterval: number | null = null;
  private songIndex: number = 1;
  
  // FX Buses
  private masterGain: GainNode | null = null;
  private delayNode: DelayNode | null = null;
  private delayFeedback: GainNode | null = null;

  constructor() {}

  public init() {
    if (!this.audioCtx) {
      this.audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
    }
    if (this.audioCtx.state === 'suspended') {
      this.audioCtx.resume();
    }
    
    // Setup Master and FX Bus
    if (!this.masterGain) {
        this.masterGain = this.audioCtx.createGain();
        this.masterGain.gain.value = 0.5; // Master volume
        this.masterGain.connect(this.audioCtx.destination);
        
        // Simple Delay Line for atmosphere
        this.delayNode = this.audioCtx.createDelay(2.0);
        this.delayNode.delayTime.value = 0.35;
        this.delayFeedback = this.audioCtx.createGain();
        this.delayFeedback.gain.value = 0.3; // Feedback amount
        
        this.delayNode.connect(this.delayFeedback);
        this.delayFeedback.connect(this.delayNode);
        this.delayFeedback.connect(this.masterGain);
    }
  }

  public stop() {
    if (this.sequencerInterval) {
      window.clearInterval(this.sequencerInterval);
      this.sequencerInterval = null;
    }

    this.activeNodes.forEach(node => {
      try {
        node.disconnect();
        if (node instanceof OscillatorNode || node instanceof AudioBufferSourceNode) {
          (node as any).stop(); 
        }
      } catch (e) {
        // Ignore
      }
    });
    this.activeNodes = [];
  }

  public playGenre(genre: MusicGenre, onTrackChange: (name: string) => void) {
    this.stop();
    this.init();
    
    // Generate distinct seed parameters for "Uniqueness"
    // We use these to pick different scales, tempos, and rhythms
    const seed = Math.random();
    const tempoMultiplier = 0.85 + (Math.random() * 0.3); // 0.85 to 1.15
    const rootNoteShift = Math.floor(Math.random() * 7) - 3; // -3 to +3 semitones
    const patternVariant = Math.floor(Math.random() * 3); // 0, 1, 2
    
    onTrackChange(`${genre} Radio - Track ${this.songIndex++}`);

    this.playGenrePattern(genre, seed, tempoMultiplier, rootNoteShift, patternVariant);
  }

  // --- AUDIO HELPERS ---
  
  private makeDistortionCurve(amount: number) {
    const k = typeof amount === 'number' ? amount : 50,
      n_samples = 44100,
      curve = new Float32Array(n_samples),
      deg = Math.PI / 180;
    for (let i = 0; i < n_samples; ++i) {
      let x = i * 2 / n_samples - 1;
      curve[i] = (3 + k) * x * 20 * deg / (Math.PI + k * Math.abs(x));
    }
    return curve;
  }

  // --- INSTRUMENTS ---

  private playTone(freq: number, type: OscillatorType, duration: number, volume = 0.1) {
    if (!this.audioCtx || !this.masterGain) return;
    const osc = this.audioCtx.createOscillator();
    const gain = this.audioCtx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, this.audioCtx.currentTime);

    gain.gain.setValueAtTime(0, this.audioCtx.currentTime);
    gain.gain.linearRampToValueAtTime(volume, this.audioCtx.currentTime + 0.05); 
    gain.gain.exponentialRampToValueAtTime(0.001, this.audioCtx.currentTime + duration);

    osc.connect(gain);
    gain.connect(this.masterGain);

    osc.start();
    osc.stop(this.audioCtx.currentTime + duration);

    this.activeNodes.push(osc, gain);
    setTimeout(() => {
        const nodesToRemove = [osc, gain] as AudioNode[];
        this.activeNodes = this.activeNodes.filter(n => !nodesToRemove.includes(n));
    }, duration * 1000 + 200);
  }

  private playPiano(freq: number, duration: number, volume = 0.1) {
    if (!this.audioCtx || !this.masterGain) return;
    const t = this.audioCtx.currentTime;
    
    const osc = this.audioCtx.createOscillator();
    osc.type = 'triangle'; 
    osc.frequency.setValueAtTime(freq, t);

    const filter = this.audioCtx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1200, t); 

    const gain = this.audioCtx.createGain();
    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(volume, t + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.01, t + duration); 

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    
    // Add some delay for spaciousness
    if (this.delayNode) {
        gain.connect(this.delayNode);
    }

    osc.start();
    osc.stop(t + duration);

    this.activeNodes.push(osc, filter, gain);
    setTimeout(() => {
        const nodesToRemove = [osc, filter, gain] as AudioNode[];
        this.activeNodes = this.activeNodes.filter(n => !nodesToRemove.includes(n));
    }, duration * 1000 + 200);
  }

  private playStringPad(freq: number, duration: number, volume = 0.08) {
    if (!this.audioCtx || !this.masterGain) return;
    const t = this.audioCtx.currentTime;

    const osc = this.audioCtx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(freq, t);

    const filter = this.audioCtx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(400, t); 

    const gain = this.audioCtx.createGain();
    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(volume, t + 0.5); 
    gain.gain.linearRampToValueAtTime(0, t + duration); 

    const lfo = this.audioCtx.createOscillator();
    lfo.frequency.value = 3.5; 
    const lfoGain = this.audioCtx.createGain();
    lfoGain.gain.value = 4;

    lfo.connect(lfoGain);
    lfoGain.connect(osc.frequency);
    lfo.start();
    lfo.stop(t + duration);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    if(this.delayNode) gain.connect(this.delayNode);

    osc.start();
    osc.stop(t + duration);

    this.activeNodes.push(osc, filter, gain, lfo, lfoGain);
    setTimeout(() => {
        const nodesToRemove = [osc, filter, gain, lfo, lfoGain] as AudioNode[];
        this.activeNodes = this.activeNodes.filter(n => !nodesToRemove.includes(n));
    }, duration * 1000 + 200);
  }

  private playElectricGuitar(freq: number, duration: number, volume = 0.1, distortionAmount = 50) {
    if (!this.audioCtx || !this.masterGain) return;
    const t = this.audioCtx.currentTime;

    const osc = this.audioCtx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(freq, t);

    // Distortion
    const shaper = this.audioCtx.createWaveShaper();
    shaper.curve = this.makeDistortionCurve(distortionAmount);
    shaper.oversample = '4x';

    // Tone Control (Lowpass to dampen harsh highs from distortion)
    const filter = this.audioCtx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(2000, t);
    filter.Q.value = 1;

    const gain = this.audioCtx.createGain();
    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(volume, t + 0.05);
    gain.gain.exponentialRampToValueAtTime(0.001, t + duration);

    osc.connect(shaper);
    shaper.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    // Guitar Delay
    if(this.delayNode) gain.connect(this.delayNode);

    osc.start();
    osc.stop(t + duration);

    this.activeNodes.push(osc, shaper, filter, gain);
    setTimeout(() => {
        const nodesToRemove = [osc, shaper, filter, gain] as AudioNode[];
        this.activeNodes = this.activeNodes.filter(n => !nodesToRemove.includes(n));
    }, duration * 1000 + 200);
  }

  private playDrum(type: 'kick' | 'snare' | 'hihat', time: number, vol = 0.5) {
     if (!this.audioCtx || !this.masterGain) return;
     
     if (type === 'kick') {
         const osc = this.audioCtx.createOscillator();
         const gain = this.audioCtx.createGain();
         osc.frequency.setValueAtTime(150, time);
         osc.frequency.exponentialRampToValueAtTime(0.01, time + 0.5);
         gain.gain.setValueAtTime(vol, time);
         gain.gain.exponentialRampToValueAtTime(0.01, time + 0.5);
         osc.connect(gain);
         gain.connect(this.masterGain);
         osc.start(time);
         osc.stop(time + 0.5);
         this.activeNodes.push(osc, gain);
     } else if (type === 'snare') {
         this.playNoise(0.2, vol * 0.7);
     } else {
         this.playNoise(0.05, vol * 0.5);
     }
  }

  private playNoise(duration: number, vol = 0.05) {
    if (!this.audioCtx || !this.masterGain) return;
    const bufferSize = this.audioCtx.sampleRate * duration;
    const buffer = this.audioCtx.createBuffer(1, bufferSize, this.audioCtx.sampleRate);
    const data = buffer.getChannelData(0);

    for (let i = 0; i < bufferSize; i++) {
        data[i] = Math.random() * 2 - 1;
    }

    const noise = this.audioCtx.createBufferSource();
    noise.buffer = buffer;

    const gain = this.audioCtx.createGain();
    gain.gain.setValueAtTime(vol, this.audioCtx.currentTime);
    gain.gain.linearRampToValueAtTime(0, this.audioCtx.currentTime + duration);

    noise.connect(gain);
    gain.connect(this.masterGain);
    noise.start();
    
    this.activeNodes.push(noise, gain);
    setTimeout(() => {
        const nodesToRemove = [noise, gain] as AudioNode[];
        this.activeNodes = this.activeNodes.filter(n => !nodesToRemove.includes(n));
    }, duration * 1000 + 200);
  }

  // --- SEQUENCER ---

  private playGenrePattern(genre: MusicGenre, seed: number, speed: number, shift: number, variant: number) {
    if (!this.audioCtx) return;

    // Helper: Chord progressions (Semitone offsets from root)
    const progressions = [
        [0, 5, 7, 0], // I-IV-V-I
        [0, -2, 5, 7], // I-vi-IV-V
        [0, -5, -2, 5], // I-V(low)-vi-IV
    ];
    const prog = progressions[variant % progressions.length];
    
    const rootBase = 261.63 * Math.pow(2, shift/12); // C4 adjusted

    switch(genre) {
        case 'White Noise': {
            const bufferSize = this.audioCtx.sampleRate * 2;
            const buffer = this.audioCtx.createBuffer(1, bufferSize, this.audioCtx.sampleRate);
            const data = buffer.getChannelData(0);
            for (let i = 0; i < bufferSize; i++) data[i] = Math.random() * 2 - 1;

            const noise = this.audioCtx.createBufferSource();
            noise.buffer = buffer;
            noise.loop = true;
            const gain = this.audioCtx.createGain();
            gain.gain.value = 0.05;
            noise.connect(gain);
            if(this.masterGain) gain.connect(this.masterGain);
            noise.start();
            this.activeNodes.push(noise, gain);
            break;
        }

        case 'Classical': {
            let step = 0;
            // More complex chord structures based on variant
            const chordMultipliers = [[1, 1.25, 1.5], [1, 1.2, 1.5], [1, 1.33, 1.6]]; // Major, Minor, Fourth-ish
            
            this.sequencerInterval = window.setInterval(() => {
                const measurePos = Math.floor(step / 32); 
                const chordStep = measurePos % 4;
                const rootFreq = rootBase * Math.pow(2, prog[chordStep]/12);
                
                // Arpeggio logic changes based on variant
                const arpeggioTypes = [
                    [0, 1, 2, 1],
                    [0, 1, 2, 0, 1, 2, 1, 0],
                    [0, 2, 1, 2]
                ];
                const arp = arpeggioTypes[variant % arpeggioTypes.length];

                // Play Arpeggio (Piano)
                if (step % 2 === 0) { // 8th notes
                    const noteIdx = arp[(step/2) % arp.length];
                    const interval = chordMultipliers[variant % 2][noteIdx]; // Alternate major/minor feel
                    this.playPiano(rootFreq * interval, 0.4, 0.15);
                }

                // Play String Pad
                if (step % 32 === 0) {
                   this.playStringPad(rootFreq * 0.5, 4.0, 0.1); 
                }

                step++;
            }, 125 * speed); 
            break;
        }

        case 'Pop': { // Renamed to "Electric Guitar Pop" internally via sound
            let step = 0;
            const strumPattern = variant === 0 ? [1,0,0,1,0,0,1,0] : [1,0,1,0,1,1,0,0];
            
            this.sequencerInterval = window.setInterval(() => {
                const measurePos = Math.floor(step / 16);
                const chordStep = measurePos % 4;
                const rootFreq = rootBase * Math.pow(2, prog[chordStep]/12) * 0.5; // Lower octave for guitar power chords

                // Guitar Power Chords (Root + Fifth)
                if (step % 4 === 0) {
                   const isStrum = strumPattern[(step/4) % 8];
                   if (isStrum) {
                       this.playElectricGuitar(rootFreq, 0.6, 0.15, 200); // Root
                       this.playElectricGuitar(rootFreq * 1.5, 0.6, 0.12, 200); // Fifth
                   }
                }
                
                // Lead Guitar Licks (Higher freq)
                if (step % 32 > 24 && seed > 0.4) {
                    if (step % 2 === 0) {
                        const scale = [1, 1.125, 1.25, 1.33, 1.5]; // Pentatonic-ish
                        const note = rootFreq * 2 * scale[step % 5];
                        this.playElectricGuitar(note, 0.2, 0.1, 400); // More distortion for lead
                    }
                }

                // Basic Drum Beat
                if (step % 8 === 0) this.playDrum('kick', this.audioCtx!.currentTime, 0.6);
                if (step % 8 === 4) this.playDrum('snare', this.audioCtx!.currentTime, 0.4);

                step++;
            }, 110 * speed); 
            break;
        }

        case 'Lofi Hip Hop': {
            let lStep = 0;
            const chordSet = [ [rootBase, rootBase*1.2, rootBase*1.5], [rootBase*0.8, rootBase, rootBase*1.2] ]; 
            
            this.sequencerInterval = window.setInterval(() => {
                const beat = lStep % 16;
                // Chords
                if (beat === 0) {
                    const chord = chordSet[(lStep/16) % 2];
                    chord.forEach(f => this.playTone(f, 'triangle', 2.0, 0.05));
                }
                
                // Varied Drums
                if (beat === 0) this.playDrum('kick', this.audioCtx!.currentTime, 0.5);
                if (beat === 8) this.playDrum('snare', this.audioCtx!.currentTime, 0.3);
                if (beat % 2 === 0 && seed > 0.3) this.playDrum('hihat', this.audioCtx!.currentTime, 0.1); 

                lStep++;
            }, 180 * speed);
            break;
        }

        case 'Rap':
        case 'Rock':
        case 'Indie':
        case 'Alternative Rock': {
             // Generic fallback with updated quality for other genres using similar logic
             // but varying speed/instrumentation slightly
             let gStep = 0;
             const isRock = genre.includes('Rock');
             
             this.sequencerInterval = window.setInterval(() => {
                 const beat = gStep % 8;
                 
                 // Bassline
                 if (beat === 0 || beat === 3) {
                     const f = rootBase * (beat===0 ? 0.5 : 0.75);
                     if (isRock) this.playElectricGuitar(f, 0.3, 0.2, 50); // Clean guitar bass
                     else this.playTone(f, 'square', 0.2, 0.2); // Synth bass
                 }

                 // Drums
                 if (beat === 0) this.playDrum('kick', this.audioCtx!.currentTime);
                 if (beat === 4) this.playDrum('snare', this.audioCtx!.currentTime);
                 
                 gStep++;
             }, (isRock ? 130 : 160) * speed);
             break;
        }
    }
  }
}

export const audioService = new AudioService();