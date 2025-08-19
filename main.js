class Game {
    constructor() {
        this.audioEngine = null;
        this.gameEngine = null;
        this.exerciseSystem = null;
        this.isInitialized = false;
        
        this.init();
    }

    async init() {
        try {
            const canvas = document.getElementById('game-canvas');
            if (!canvas) {
                throw new Error('Canvas element not found');
            }

            this.audioEngine = new AudioEngine();
            await this.audioEngine.initialize();

            this.gameEngine = new GameEngine(canvas);
            this.exerciseSystem = new ExerciseSystem(this.audioEngine, this.gameEngine);

            this.setupEventListeners();
            this.isInitialized = true;

            console.log('Ear Training Tower Defense initialized successfully');
        } catch (error) {
            console.error('Failed to initialize game:', error);
            this.showError('Failed to initialize the game. Please check your browser compatibility.');
        }
    }

    setupEventListeners() {
        document.getElementById('start-wave').addEventListener('click', () => {
            this.startWave();
        });

        document.getElementById('pause-game').addEventListener('click', () => {
            this.togglePause();
        });

        document.getElementById('settings').addEventListener('click', () => {
            this.showSettings();
        });

        document.getElementById('close-settings').addEventListener('click', () => {
            this.hideSettings();
        });

        document.getElementById('volume-slider').addEventListener('input', (e) => {
            const volume = parseFloat(e.target.value) / 100;
            this.audioEngine.setVolume(volume);
        });

        document.getElementById('difficulty').addEventListener('change', (e) => {
            this.exerciseSystem.setDifficulty(e.target.value);
        });

        document.addEventListener('keydown', (e) => {
            this.handleKeyPress(e);
        });

        window.addEventListener('beforeunload', () => {
            this.cleanup();
        });

        window.addEventListener('resize', () => {
            this.handleResize();
        });
    }

    startWave() {
        if (!this.isInitialized) {
            this.showError('Game not initialized yet. Please wait.');
            return;
        }

        if (this.audioEngine.audioContext.state === 'suspended') {
            this.audioEngine.audioContext.resume();
        }

        this.gameEngine.startWave();
        document.getElementById('start-wave').textContent = 'Next Wave';
    }

    togglePause() {
        if (!this.isInitialized) return;

        if (this.gameEngine.gameState === 'playing') {
            this.gameEngine.gameState = 'paused';
            this.gameEngine.stop();
            document.getElementById('pause-game').textContent = 'Resume';
        } else if (this.gameEngine.gameState === 'paused') {
            this.gameEngine.gameState = 'playing';
            this.gameEngine.start();
            document.getElementById('pause-game').textContent = 'Pause';
        }
    }

    showSettings() {
        document.getElementById('settings-modal').classList.remove('hidden');
    }

    hideSettings() {
        document.getElementById('settings-modal').classList.add('hidden');
    }

    handleKeyPress(e) {
        if (!this.isInitialized) return;

        switch (e.key) {
            case ' ':
                e.preventDefault();
                this.exerciseSystem.playCurrentExercise();
                break;
            case 'Enter':
                e.preventDefault();
                this.startWave();
                break;
            case 'Escape':
                this.hideSettings();
                break;
            case 'p':
            case 'P':
                this.togglePause();
                break;
            case '1':
            case '2':
            case '3':
            case '4':
            case '5':
            case '6':
            case '7':
            case '8':
                this.handleNumberKeyAnswer(parseInt(e.key) - 1);
                break;
        }
    }

    handleNumberKeyAnswer(index) {
        const answerButtons = document.querySelectorAll('.answer-btn');
        if (answerButtons[index]) {
            answerButtons[index].click();
        }
    }

    handleResize() {
        if (!this.isInitialized) return;
        
        const canvas = document.getElementById('game-canvas');
        const container = canvas.parentElement;
        
        const rect = container.getBoundingClientRect();
        canvas.width = rect.width;
        canvas.height = rect.height;
        
        this.gameEngine.path = this.gameEngine.generatePath();
        this.gameEngine.draw();
    }

    showError(message) {
        const errorDiv = document.createElement('div');
        errorDiv.style.cssText = `
            position: fixed;
            top: 50%;
            left: 50%;
            transform: translate(-50%, -50%);
            background: #f44336;
            color: white;
            padding: 20px;
            border-radius: 10px;
            z-index: 9999;
            font-weight: bold;
        `;
        errorDiv.textContent = message;
        document.body.appendChild(errorDiv);
        
        setTimeout(() => {
            document.body.removeChild(errorDiv);
        }, 5000);
    }

    showSuccess(message) {
        const successDiv = document.createElement('div');
        successDiv.style.cssText = `
            position: fixed;
            top: 20px;
            right: 20px;
            background: #4caf50;
            color: white;
            padding: 15px;
            border-radius: 8px;
            z-index: 9999;
            font-weight: bold;
        `;
        successDiv.textContent = message;
        document.body.appendChild(successDiv);
        
        setTimeout(() => {
            document.body.removeChild(successDiv);
        }, 3000);
    }

    getGameStats() {
        if (!this.isInitialized) return null;

        return {
            gameStats: this.gameEngine.gameStats,
            accuracy: this.exerciseSystem.getAccuracy(),
            totalQuestions: this.exerciseSystem.totalQuestions,
            correctAnswers: this.exerciseSystem.correctAnswers
        };
    }

    reset() {
        if (!this.isInitialized) return;

        this.gameEngine.reset();
        this.exerciseSystem.reset();
        document.getElementById('start-wave').textContent = 'Start Wave';
        document.getElementById('pause-game').textContent = 'Pause';
    }

    cleanup() {
        if (this.gameEngine) {
            this.gameEngine.stop();
        }
        if (this.audioEngine && this.audioEngine.audioContext) {
            this.audioEngine.audioContext.close();
        }
    }
}

document.addEventListener('DOMContentLoaded', () => {
    const game = new Game();
    
    window.game = game;
    
    const welcomeMessage = `
🎵 Welcome to Musical Ear Training Tower Defense! 🏰

Controls:
- SPACEBAR: Play/Replay exercise
- ENTER: Start wave
- P: Pause/Resume
- Numbers 1-8: Quick answer selection
- ESC: Close settings

How to Play:
1. Listen to musical intervals, chords, and scales
2. Answer correctly to damage enemies and earn coins
3. Use coins to buy towers that automatically attack
4. Wrong answers damage your health
5. Survive as many waves as possible!

Good luck, musician! 🎼
    `;
    
    console.log(welcomeMessage);
});

document.getElementById('settings-modal').addEventListener('click', (e) => {
    if (e.target.id === 'settings-modal') {
        document.getElementById('settings-modal').classList.add('hidden');
    }
});