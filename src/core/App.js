import { AudioManager } from '../audio/AudioManager.js';
import { UIManager } from '../ui/UIManager.js';
import { CONFIG } from '../config.js';

export class App {
    constructor() {
        this.audio = new AudioManager();
        this.ui = new UIManager();

        this.state = "IDLE"; // INIT, IDLE, RECORDING, PROCESSING, PLAYING
        this.silenceTimer = 0;
        this.lastFrameTime = 0;
    }

    async start() {
        document.getElementById('start-btn').classList.add('hidden');
        document.getElementById('status-indicator').classList.remove('hidden');

        const success = await this.audio.init();
        if (success) {
            // Needed to resume context on user gesture
            if (this.audio.ctx.state === 'suspended') {
                await this.audio.ctx.resume();
            }

            this.state = "IDLE";
            this.ui.setIdle();

            // Start Loop
            requestAnimationFrame((t) => this.loop(t));
        }
    }

    handleAction(action) {
        if (this.state !== "IDLE" && this.state !== "RECORDING") return;

        // Stop listening temporarily
        this.state = "ACTION";

        if (action === "EAT") {
            this.ui.setEating();
            this.audio.playEatSound();
            setTimeout(() => this.resetState(), CONFIG.DURATIONS.EAT);
        }
        else if (action === "SLEEP") {
            this.ui.setSleeping();
            this.audio.playSleepSound();
            setTimeout(() => this.resetState(), CONFIG.DURATIONS.SLEEP);
        }
        else if (action === "KICK") {
            this.ui.setHurt();
            this.audio.playHurtSound();
            setTimeout(() => this.resetState(), CONFIG.DURATIONS.HURT);
        }
    }

    resetState() {
        this.state = "IDLE";
        this.ui.setIdle();
        // Do NOT start recording here. IDLE state passively monitors volume.
    }

    loop(timestamp) {
        const dt = timestamp - this.lastFrameTime;
        this.lastFrameTime = timestamp;

        // 1. Get Volume Level
        const volume = this.audio.getVolume();

        // 2. State Machine
        if (this.state === "IDLE") {
            // Draw Visualizer
            this.ui.drawVisualizer(this.audio.getFrequencyData());

            if (volume > CONFIG.SILENCE_THRESHOLD) {
                console.log("Voice detected!");
                this.state = "RECORDING";
                this.audio.startRecording();
                this.ui.setRecording();
                this.silenceTimer = 0;
            }

        } else if (this.state === "RECORDING") {
            // Draw Visualizer
            this.ui.drawVisualizer(this.audio.getFrequencyData());

            if (volume < CONFIG.SILENCE_THRESHOLD) {
                this.silenceTimer += dt;
                if (this.silenceTimer > CONFIG.PAUSE_DELAY) {
                    this.finishRecording();
                }
            } else {
                this.silenceTimer = 0;
            }
        }
        else {
            // Disable visualizer during Action/Playback
            this.ui.drawVisualizer([]);
        }

        requestAnimationFrame((t) => this.loop(t));
    }

    async finishRecording() {
        this.state = "PROCESSING";
        this.ui.setProcessing();

        const audioBuffer = await this.audio.stopRecording();

        if (audioBuffer && audioBuffer.duration > 0.1) {
            this.state = "PLAYING";
            this.ui.setPlaying();

            const duration = this.audio.playPitchShifted(audioBuffer);

            // Wait for playback to finish
            setTimeout(() => {
                this.state = "IDLE";
                this.ui.setIdle();
            }, duration * 1000);

        } else {
            // Too short or empty
            this.state = "IDLE";
            this.ui.setIdle();
        }
    }
}
