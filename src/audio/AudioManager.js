import { CONFIG } from '../config.js';

export class AudioManager {
    constructor() {
        this.ctx = null;
        this.analyser = null;
        this.micStream = null;
        this.recorder = null;

        this.chunks = [];
        this.isListening = false;

        // Pitch Factor buffer
        this.pitchFactor = CONFIG.PITCH_FACTOR;
    }

    async init() {
        this.ctx = new (window.AudioContext || window.webkitAudioContext)();
        this.analyser = this.ctx.createAnalyser();
        this.analyser.fftSize = 64; // Low res for simple visualizer
        this.analyser.smoothingTimeConstant = 0.5;

        try {
            this.micStream = await navigator.mediaDevices.getUserMedia({ audio: true });
            const source = this.ctx.createMediaStreamSource(this.micStream);
            source.connect(this.analyser);
            // Do NOT connect source to destination (speakers) to avoid feedback loop

            return true;
        } catch (e) {
            console.error("Mic access denied", e);
            alert("Microphone access is required for Talking Tom to hear you!");
            return false;
        }
    }

    startRecording() {
        if (!this.micStream) return;

        // Use MediaRecorder for simplicity in capturing raw audio
        this.chunks = [];

        // We need robust "silence detection", but for Web API simpler approach:
        // We use the same MediaRecorder but controlled by the Core logic's silence timer.

        if (!this.recorder || this.recorder.state === "inactive") {
            this.recorder = new MediaRecorder(this.micStream);

            this.recorder.ondataavailable = (e) => {
                this.chunks.push(e.data);
            };

            this.recorder.start();
            this.isListening = true;
        }
    }

    stopRecording() {
        return new Promise((resolve) => {
            if (this.recorder && this.recorder.state === "recording") {
                this.recorder.onstop = async () => {
                    this.isListening = false;
                    const blob = new Blob(this.chunks, { 'type': 'audio/webm; codecs=opus' });
                    const buffer = await blob.arrayBuffer();
                    const audioBuffer = await this.ctx.decodeAudioData(buffer);
                    resolve(audioBuffer);
                };
                this.recorder.stop();
            } else {
                resolve(null);
            }
        });
    }

    playPitchShifted(audioBuffer) {
        if (!this.ctx) return 0;

        const source = this.ctx.createBufferSource();
        source.buffer = audioBuffer;

        // Chipmunk Effect: Increase playback rate
        source.playbackRate.value = this.pitchFactor;

        // Pitch shifting usually preserves duration if using Phase Vocoder,
        // but simple replacement speeds it up. This is the desired "Chipmunk" effect.
        source.connect(this.ctx.destination);
        source.connect(this.analyser); // Also send output to visualizer

        source.start();

        // Return duration for UI sync
        return source.buffer.duration / this.pitchFactor;
    }

    playTone(freq, type, duration) {
        if (!this.ctx) return;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = type;
        osc.frequency.value = freq;
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start();

        gain.gain.setValueAtTime(0.1, this.ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + duration);
        osc.stop(this.ctx.currentTime + duration);
    }

    playEatSound() {
        // Crunch sound (Noise burst)
        this.playTone(100, 'sawtooth', 0.1);
        setTimeout(() => this.playTone(120, 'square', 0.1), 150);
        setTimeout(() => this.playTone(80, 'sawtooth', 0.1), 300);
    }

    playSleepSound() {
        // Snore (Low Sine)
        this.playTone(150, 'sine', 1.0);
        setTimeout(() => this.playTone(100, 'sine', 1.0), 1200);
    }

    playHurtSound() {
        // Ouch (High pitch slide)
        this.playTone(800, 'triangle', 0.3);
        setTimeout(() => this.playTone(400, 'triangle', 0.4), 100);
    }

    getVolume() {
        if (!this.analyser) return 0;
        const dataArray = new Uint8Array(this.analyser.frequencyBinCount);
        this.analyser.getByteTimeDomainData(dataArray);

        // Calculate RMS
        let sum = 0;
        for (let i = 0; i < dataArray.length; i++) {
            const x = (dataArray[i] - 128) / 128; // Normalize
            sum += x * x;
        }
        return Math.sqrt(sum / dataArray.length);
    }

    getFrequencyData() {
        if (!this.analyser) return new Uint8Array(0);
        const dataArray = new Uint8Array(this.analyser.frequencyBinCount);
        this.analyser.getByteFrequencyData(dataArray);
        return dataArray;
    }
}
