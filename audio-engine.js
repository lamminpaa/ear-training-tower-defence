class AudioEngine {
    constructor() {
        this.audioContext = null;
        this.volume = 0.7;
        this.isInitialized = false;
    }

    async initialize() {
        if (this.isInitialized) return;
        
        try {
            this.audioContext = new (window.AudioContext || window.webkitAudioContext)();
            this.isInitialized = true;
        } catch (error) {
            console.error('Failed to initialize audio context:', error);
        }
    }

    createOscillator(frequency, type = 'sine') {
        if (!this.audioContext) return null;
        
        const oscillator = this.audioContext.createOscillator();
        oscillator.frequency.setValueAtTime(frequency, this.audioContext.currentTime);
        oscillator.type = type;
        return oscillator;
    }

    createGainNode(gain = 1) {
        if (!this.audioContext) return null;
        
        const gainNode = this.audioContext.createGain();
        gainNode.gain.setValueAtTime(gain * this.volume, this.audioContext.currentTime);
        return gainNode;
    }

    noteToFrequency(note, octave = 4) {
        const noteFrequencies = {
            'C': 261.63,
            'C#': 277.18, 'Db': 277.18,
            'D': 293.66,
            'D#': 311.13, 'Eb': 311.13,
            'E': 329.63,
            'F': 349.23,
            'F#': 369.99, 'Gb': 369.99,
            'G': 392.00,
            'G#': 415.30, 'Ab': 415.30,
            'A': 440.00,
            'A#': 466.16, 'Bb': 466.16,
            'B': 493.88
        };
        
        const baseFreq = noteFrequencies[note];
        if (!baseFreq) return 440;
        
        const octaveMultiplier = Math.pow(2, octave - 4);
        return baseFreq * octaveMultiplier;
    }

    async playInterval(rootNote, interval, octave = 4, duration = 1000) {
        if (!this.audioContext) await this.initialize();
        if (!this.audioContext) return;

        const intervalSemitones = {
            'unison': 0,
            'minor-2nd': 1,
            'major-2nd': 2,
            'minor-3rd': 3,
            'major-3rd': 4,
            'perfect-4th': 5,
            'tritone': 6,
            'perfect-5th': 7,
            'minor-6th': 8,
            'major-6th': 9,
            'minor-7th': 10,
            'major-7th': 11,
            'octave': 12
        };

        const rootFreq = this.noteToFrequency(rootNote, octave);
        const intervalFreq = rootFreq * Math.pow(2, intervalSemitones[interval] / 12);

        await this.playTwoNotes(rootFreq, intervalFreq, duration);
    }

    async playTwoNotes(freq1, freq2, duration = 1000, sequential = false) {
        if (!this.audioContext) return;

        const currentTime = this.audioContext.currentTime;

        if (sequential) {
            await this.playNote(freq1, duration / 2);
            setTimeout(() => {
                this.playNote(freq2, duration / 2);
            }, duration / 2);
        } else {
            this.playNote(freq1, duration);
            this.playNote(freq2, duration);
        }
    }

    async playNote(frequency, duration = 1000, waveform = 'sine') {
        if (!this.audioContext) return;

        const oscillator = this.createOscillator(frequency, waveform);
        const gainNode = this.createGainNode(0.3);
        
        oscillator.connect(gainNode);
        gainNode.connect(this.audioContext.destination);

        const currentTime = this.audioContext.currentTime;
        
        gainNode.gain.setValueAtTime(0, currentTime);
        gainNode.gain.linearRampToValueAtTime(0.3 * this.volume, currentTime + 0.05);
        gainNode.gain.exponentialRampToValueAtTime(0.001, currentTime + duration / 1000);

        oscillator.start(currentTime);
        oscillator.stop(currentTime + duration / 1000);
    }

    async playChord(notes, octave = 4, duration = 2000) {
        if (!this.audioContext) return;

        const frequencies = notes.map(note => this.noteToFrequency(note, octave));
        
        frequencies.forEach(freq => {
            this.playNote(freq, duration, 'sine');
        });
    }

    async playScale(rootNote, scaleType, octave = 4, duration = 200) {
        if (!this.audioContext) return;

        const scales = {
            'major': [0, 2, 4, 5, 7, 9, 11, 12],
            'minor': [0, 2, 3, 5, 7, 8, 10, 12],
            'dorian': [0, 2, 3, 5, 7, 9, 10, 12],
            'mixolydian': [0, 2, 4, 5, 7, 9, 10, 12],
            'pentatonic': [0, 2, 4, 7, 9, 12]
        };

        const intervals = scales[scaleType] || scales['major'];
        const rootFreq = this.noteToFrequency(rootNote, octave);

        for (let i = 0; i < intervals.length; i++) {
            setTimeout(() => {
                const freq = rootFreq * Math.pow(2, intervals[i] / 12);
                this.playNote(freq, duration * 0.8);
            }, i * duration);
        }
    }

    async playArpeggio(chordNotes, octave = 4, duration = 300) {
        if (!this.audioContext) return;

        for (let i = 0; i < chordNotes.length; i++) {
            setTimeout(() => {
                const freq = this.noteToFrequency(chordNotes[i], octave);
                this.playNote(freq, duration * 0.9);
            }, i * duration);
        }
    }

    setVolume(volume) {
        this.volume = Math.max(0, Math.min(1, volume));
    }

    getRandomNote() {
        const notes = ['C', 'D', 'E', 'F', 'G', 'A', 'B'];
        return notes[Math.floor(Math.random() * notes.length)];
    }

    getRandomInterval() {
        const intervals = [
            'minor-2nd', 'major-2nd', 'minor-3rd', 'major-3rd',
            'perfect-4th', 'tritone', 'perfect-5th', 'octave'
        ];
        return intervals[Math.floor(Math.random() * intervals.length)];
    }

    getRandomChordType() {
        const chords = ['major', 'minor', 'diminished', 'augmented', 'major7', 'minor7'];
        return chords[Math.floor(Math.random() * chords.length)];
    }

    getChordNotes(rootNote, chordType) {
        const chordIntervals = {
            'major': [0, 4, 7],
            'minor': [0, 3, 7],
            'diminished': [0, 3, 6],
            'augmented': [0, 4, 8],
            'major7': [0, 4, 7, 11],
            'minor7': [0, 3, 7, 10],
            'dominant7': [0, 4, 7, 10]
        };

        const intervals = chordIntervals[chordType] || chordIntervals['major'];
        const rootFreq = this.noteToFrequency(rootNote, 4);
        
        return intervals.map(interval => {
            const freq = rootFreq * Math.pow(2, interval / 12);
            return this.frequencyToNote(freq);
        });
    }

    frequencyToNote(frequency) {
        const notes = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
        const A4 = 440;
        const C4 = A4 * Math.pow(2, -9/12);
        
        const halfStepsFromC4 = Math.round(12 * Math.log2(frequency / C4));
        const noteIndex = ((halfStepsFromC4 % 12) + 12) % 12;
        
        return notes[noteIndex];
    }
}