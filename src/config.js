export const CONFIG = {
    PITCH_FACTOR: 1.4, // Speed/Pitch multiplier (Chipmunk effect)
    SILENCE_THRESHOLD: 0.02, // RMS Amplitude threshold (0.0 - 1.0)
    PAUSE_DELAY: 1000, // ms of silence to wait before processing
    VISUALIZER_BARS: 32,
    ASSETS: {
        IDLE: 'tom_idle.png',
        TALK: 'tom_talk.png',
        EAT: 'tom_eat.png',
        SLEEP: 'tom_sleep.png',
        HURT: 'tom_hurt.png'
    },
    DURATIONS: {
        EAT: 2000,
        SLEEP: 4000,
        HURT: 1500
    }
};
