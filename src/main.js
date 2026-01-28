import { App } from './core/App.js';

const app = new App();

// Web Audio requires a user interaction to start
document.getElementById('start-btn').addEventListener('click', () => {
    app.start();
    // Show actions after start
    document.getElementById('action-bar').classList.remove('hidden');
});

document.getElementById('btn-eat').addEventListener('click', () => app.handleAction('EAT'));
document.getElementById('btn-sleep').addEventListener('click', () => app.handleAction('SLEEP'));
document.getElementById('btn-kick').addEventListener('click', () => app.handleAction('KICK'));
