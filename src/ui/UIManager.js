import { CONFIG } from '../config.js';

export class UIManager {
    constructor() {
        this.charImg = document.getElementById('character-img');
        this.statusEl = document.getElementById('status-indicator');
        this.canvas = document.getElementById('visualizer-canvas');
        this.canvasCtx = this.canvas.getContext('2d');

        this.resizeCanvas();
        window.addEventListener('resize', () => this.resizeCanvas());

        // Preload
        this.idleSrc = CONFIG.ASSETS.IDLE;
        this.talkSrc = CONFIG.ASSETS.TALK;

        // Animation State
        this.imgToggle = false;
        this.animInterval = null;
    }

    resizeCanvas() {
        this.canvas.width = this.canvas.offsetWidth;
        this.canvas.height = this.canvas.offsetHeight;
    }

    setIdle() {
        this.stopTalkingAnim();
        this.charImg.src = this.idleSrc;
        this.statusEl.textContent = "Listening...";
        this.statusEl.className = "";
    }

    setRecording() {
        this.statusEl.textContent = "Recording...";
        this.statusEl.className = "recording";
        // Maybe small bounce effect
    }

    setProcessing() {
        this.statusEl.textContent = "Processing...";
        this.statusEl.className = "";
    }

    setPlaying() {
        this.statusEl.textContent = "Talking!";
        this.statusEl.className = "playing";
        this.startTalkingAnim();
    }

    startTalkingAnim() {
        if (this.animInterval) return;
        this.animInterval = setInterval(() => {
            this.imgToggle = !this.imgToggle;
            this.charImg.src = this.imgToggle ? this.talkSrc : this.idleSrc;
        }, 150); // 150ms frame time
    }

    stopTalkingAnim() {
        if (this.animInterval) {
            clearInterval(this.animInterval);
            this.animInterval = null;
        }
        this.charImg.classList.remove('bounce', 'shake', 'sleep-anim'); // Clear FX
        this.charImg.src = this.idleSrc;
    }

    setEating() {
        this.stopTalkingAnim();
        this.charImg.src = CONFIG.ASSETS.EAT;
        this.statusEl.textContent = "Yum yum!";
        this.charImg.classList.add('bounce');
    }

    setSleeping() {
        this.stopTalkingAnim();
        this.charImg.src = CONFIG.ASSETS.SLEEP;
        this.statusEl.textContent = "Zzz...";
        this.charImg.classList.add('sleep-anim');
    }

    setHurt() {
        this.stopTalkingAnim();
        this.charImg.src = CONFIG.ASSETS.HURT;
        this.statusEl.textContent = "Ouch!";
        this.charImg.classList.add('shake');
    }

    drawVisualizer(freqData) {
        const w = this.canvas.width;
        const h = this.canvas.height;
        const ctx = this.canvasCtx;

        ctx.clearRect(0, 0, w, h);

        const barWidth = (w / freqData.length) * 2.5;
        let x = 0;

        for (let i = 0; i < freqData.length; i++) {
            const v = freqData[i]; // 0-255
            const barHeight = (v / 255) * h * 0.8;

            ctx.fillStyle = `rgb(${v + 50}, 100, 255)`; // Dynamic blue
            ctx.fillRect(x, h - barHeight, barWidth, barHeight);

            x += barWidth + 2;
        }
    }
}
