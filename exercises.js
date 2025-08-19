class ExerciseSystem {
    constructor(audioEngine, gameEngine) {
        this.audioEngine = audioEngine;
        this.gameEngine = gameEngine;
        this.currentExercise = null;
        this.correctAnswers = 0;
        this.totalQuestions = 0;
        this.difficulty = 'medium';
        this.streak = 0;
        this.autoPlayDelay = 1500;
        this.isAnswering = false;
        this.questionTimer = null;
        
        this.exerciseTypes = {
            'interval': {
                name: 'Interval Recognition Task',
                description: 'Identify the interval to earn coins!',
                generate: () => this.generateIntervalExercise(),
                play: (exercise) => this.playInterval(exercise)
            },
            'chord': {
                name: 'Chord Recognition Task',
                description: 'Identify the chord to earn coins!',
                generate: () => this.generateChordExercise(),
                play: (exercise) => this.playChord(exercise)
            },
            'scale': {
                name: 'Scale Recognition Task',
                description: 'Identify the scale to earn coins!',
                generate: () => this.generateScaleExercise(),
                play: (exercise) => this.playScale(exercise)
            }
        };
        
        this.currentExerciseType = 'interval';
        this.setupEventListeners();
        this.startContinuousMode();
    }

    startContinuousMode() {
        this.generateNewExercise();
        setTimeout(() => {
            this.playCurrentExercise();
        }, 500);
    }

    setupEventListeners() {
        document.getElementById('play-exercise').addEventListener('click', () => {
            this.playCurrentExercise();
        });

        document.getElementById('replay-exercise').addEventListener('click', () => {
            this.playCurrentExercise();
        });

        document.querySelectorAll('.answer-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                this.handleAnswer(e.target.dataset.answer);
            });
        });
    }

    generateNewExercise() {
        const exerciseType = this.exerciseTypes[this.currentExerciseType];
        this.currentExercise = exerciseType.generate();
        
        document.querySelector('#current-exercise h3').textContent = exerciseType.name;
        document.querySelector('#exercise-description').textContent = exerciseType.description;
        
        this.updateAnswerOptions();
        this.clearFeedback();
        this.isAnswering = false;
        
        this.enableAnswerButtons();
        this.startTimerBar();
        
        if (this.questionTimer) {
            clearTimeout(this.questionTimer);
        }
        
        this.questionTimer = setTimeout(() => {
            if (!this.isAnswering) {
                this.handleTimeout();
            }
        }, 10000);
    }
    
    startTimerBar() {
        const timerBar = document.getElementById('timer-bar');
        if (timerBar) {
            timerBar.style.transition = 'none';
            timerBar.style.width = '100%';
            timerBar.className = '';
            
            setTimeout(() => {
                timerBar.style.transition = 'width 10s linear';
                timerBar.style.width = '0%';
                
                setTimeout(() => {
                    timerBar.className = 'warning';
                }, 6000);
                
                setTimeout(() => {
                    timerBar.className = 'danger';
                }, 8500);
            }, 50);
        }
    }
    
    handleTimeout() {
        this.showFeedback(`Time's up! The answer was ${this.getAnswerLabel(this.currentExercise.correctAnswer)}`, 'incorrect');
        this.streak = 0;
        this.gameEngine.gameStats.health -= 3;
        this.gameEngine.updateUI();
        this.updateStreakDisplay();
        
        if (this.gameEngine.gameStats.health <= 0) {
            this.gameEngine.gameOver();
        }
        
        setTimeout(() => {
            this.startContinuousMode();
        }, 1500);
    }
    
    enableAnswerButtons() {
        document.querySelectorAll('.answer-btn').forEach(btn => {
            btn.disabled = false;
            btn.classList.remove('correct', 'incorrect');
        });
    }
    
    disableAnswerButtons() {
        document.querySelectorAll('.answer-btn').forEach(btn => {
            btn.disabled = true;
        });
    }

    generateIntervalExercise() {
        const intervals = this.getIntervalsForDifficulty();
        const rootNote = this.audioEngine.getRandomNote();
        const correctInterval = intervals[Math.floor(Math.random() * intervals.length)];
        
        return {
            type: 'interval',
            rootNote: rootNote,
            correctAnswer: correctInterval,
            octave: 4
        };
    }

    generateChordExercise() {
        const chords = this.getChordsForDifficulty();
        const rootNote = this.audioEngine.getRandomNote();
        const correctChord = chords[Math.floor(Math.random() * chords.length)];
        
        return {
            type: 'chord',
            rootNote: rootNote,
            correctAnswer: correctChord,
            octave: 4
        };
    }

    generateScaleExercise() {
        const scales = this.getScalesForDifficulty();
        const rootNote = this.audioEngine.getRandomNote();
        const correctScale = scales[Math.floor(Math.random() * scales.length)];
        
        return {
            type: 'scale',
            rootNote: rootNote,
            correctAnswer: correctScale,
            octave: 4
        };
    }

    getIntervalsForDifficulty() {
        const easy = ['perfect-4th', 'perfect-5th', 'octave', 'major-3rd'];
        const medium = ['minor-2nd', 'major-2nd', 'minor-3rd', 'major-3rd', 'perfect-4th', 'tritone', 'perfect-5th', 'octave'];
        const hard = ['minor-2nd', 'major-2nd', 'minor-3rd', 'major-3rd', 'perfect-4th', 'tritone', 'perfect-5th', 'minor-6th', 'major-6th', 'minor-7th', 'major-7th', 'octave'];
        
        switch (this.difficulty) {
            case 'easy': return easy;
            case 'medium': return medium;
            case 'hard': return hard;
            default: return medium;
        }
    }

    getChordsForDifficulty() {
        const easy = ['major', 'minor'];
        const medium = ['major', 'minor', 'diminished', 'augmented'];
        const hard = ['major', 'minor', 'diminished', 'augmented', 'major7', 'minor7', 'dominant7'];
        
        switch (this.difficulty) {
            case 'easy': return easy;
            case 'medium': return medium;
            case 'hard': return hard;
            default: return medium;
        }
    }

    getScalesForDifficulty() {
        const easy = ['major', 'minor'];
        const medium = ['major', 'minor', 'dorian', 'mixolydian'];
        const hard = ['major', 'minor', 'dorian', 'mixolydian', 'pentatonic'];
        
        switch (this.difficulty) {
            case 'easy': return easy;
            case 'medium': return medium;
            case 'hard': return hard;
            default: return medium;
        }
    }

    updateAnswerOptions() {
        const answerContainer = document.getElementById('answer-options');
        answerContainer.innerHTML = '';

        if (this.currentExercise.type === 'interval') {
            this.createIntervalAnswerButtons();
        } else if (this.currentExercise.type === 'chord') {
            this.createChordAnswerButtons();
        } else if (this.currentExercise.type === 'scale') {
            this.createScaleAnswerButtons();
        }
    }

    createIntervalAnswerButtons() {
        const intervals = this.getIntervalsForDifficulty();
        const answerContainer = document.getElementById('answer-options');
        
        const intervalLabels = {
            'minor-2nd': 'm2',
            'major-2nd': 'M2',
            'minor-3rd': 'm3',
            'major-3rd': 'M3',
            'perfect-4th': 'P4',
            'tritone': 'TT',
            'perfect-5th': 'P5',
            'minor-6th': 'm6',
            'major-6th': 'M6',
            'minor-7th': 'm7',
            'major-7th': 'M7',
            'octave': '8va'
        };

        intervals.forEach(interval => {
            const button = document.createElement('button');
            button.className = 'answer-btn';
            button.dataset.answer = interval;
            button.textContent = intervalLabels[interval];
            answerContainer.appendChild(button);
        });
    }

    createChordAnswerButtons() {
        const chords = this.getChordsForDifficulty();
        const answerContainer = document.getElementById('answer-options');
        
        const chordLabels = {
            'major': 'Major',
            'minor': 'Minor',
            'diminished': 'Dim',
            'augmented': 'Aug',
            'major7': 'Maj7',
            'minor7': 'Min7',
            'dominant7': 'Dom7'
        };

        chords.forEach(chord => {
            const button = document.createElement('button');
            button.className = 'answer-btn';
            button.dataset.answer = chord;
            button.textContent = chordLabels[chord];
            answerContainer.appendChild(button);
        });
    }

    createScaleAnswerButtons() {
        const scales = this.getScalesForDifficulty();
        const answerContainer = document.getElementById('answer-options');
        
        const scaleLabels = {
            'major': 'Major',
            'minor': 'Minor',
            'dorian': 'Dorian',
            'mixolydian': 'Mixolydian',
            'pentatonic': 'Pentatonic'
        };

        scales.forEach(scale => {
            const button = document.createElement('button');
            button.className = 'answer-btn';
            button.dataset.answer = scale;
            button.textContent = scaleLabels[scale];
            answerContainer.appendChild(button);
        });
    }

    playCurrentExercise() {
        if (!this.currentExercise) return;
        
        const exerciseType = this.exerciseTypes[this.currentExercise.type];
        exerciseType.play(this.currentExercise);
    }

    playInterval(exercise) {
        this.audioEngine.playInterval(
            exercise.rootNote, 
            exercise.correctAnswer, 
            exercise.octave, 
            1500
        );
    }

    playChord(exercise) {
        const chordNotes = this.audioEngine.getChordNotes(exercise.rootNote, exercise.correctAnswer);
        this.audioEngine.playChord(chordNotes, exercise.octave, 2000);
    }

    playScale(exercise) {
        this.audioEngine.playScale(exercise.rootNote, exercise.correctAnswer, exercise.octave, 300);
    }

    handleAnswer(selectedAnswer) {
        if (this.isAnswering) return;
        this.isAnswering = true;
        
        if (this.questionTimer) {
            clearTimeout(this.questionTimer);
        }
        
        this.totalQuestions++;
        
        const isCorrect = selectedAnswer === this.currentExercise.correctAnswer;
        
        this.disableAnswerButtons();
        
        document.querySelectorAll('.answer-btn').forEach(btn => {
            btn.classList.remove('correct', 'incorrect');
            if (btn.dataset.answer === this.currentExercise.correctAnswer) {
                btn.classList.add('correct');
            } else if (btn.dataset.answer === selectedAnswer && !isCorrect) {
                btn.classList.add('incorrect');
            }
        });

        if (isCorrect) {
            this.handleCorrectAnswer();
        } else {
            this.handleIncorrectAnswer();
        }

        setTimeout(() => {
            this.rotateExerciseType();
            this.startContinuousMode();
        }, 1500);
    }

    handleCorrectAnswer() {
        this.correctAnswers++;
        this.streak++;
        
        const streakBonus = Math.floor(this.streak / 3) * 5;
        const coinsEarned = 10 + streakBonus;
        
        this.showFeedback(`Correct! +${coinsEarned} coins ${this.streak > 2 ? `(Streak: ${this.streak})` : ''}`, 'correct');
        
        this.gameEngine.gameStats.coins += coinsEarned;
        this.gameEngine.gameStats.score += 50 + (this.streak * 10);
        this.gameEngine.updateUI();
        this.updateStreakDisplay();
        
        if (this.gameEngine.enemies.length > 0) {
            const randomEnemy = this.gameEngine.enemies[Math.floor(Math.random() * this.gameEngine.enemies.length)];
            randomEnemy.health -= 1;
            
            if (randomEnemy.health <= 0) {
                const index = this.gameEngine.enemies.indexOf(randomEnemy);
                this.gameEngine.enemies.splice(index, 1);
                this.gameEngine.gameStats.coins += randomEnemy.reward;
                this.gameEngine.gameStats.score += 10;
                this.gameEngine.updateUI();
            }
        }
    }

    handleIncorrectAnswer() {
        this.streak = 0;
        this.showFeedback(`Incorrect. The answer was ${this.getAnswerLabel(this.currentExercise.correctAnswer)}`, 'incorrect');
        
        this.gameEngine.gameStats.health -= 5;
        this.gameEngine.updateUI();
        this.updateStreakDisplay();
        
        if (this.gameEngine.gameStats.health <= 0) {
            this.gameEngine.gameOver();
        }
    }
    
    updateStreakDisplay() {
        const streakCount = document.getElementById('streak-count');
        if (streakCount) {
            streakCount.textContent = this.streak;
            if (this.streak > 0) {
                streakCount.style.color = this.streak >= 5 ? '#ff9800' : '#66bb6a';
            } else {
                streakCount.style.color = '#999';
            }
        }
    }

    getAnswerLabel(answer) {
        const labels = {
            'minor-2nd': 'Minor 2nd', 'major-2nd': 'Major 2nd',
            'minor-3rd': 'Minor 3rd', 'major-3rd': 'Major 3rd',
            'perfect-4th': 'Perfect 4th', 'tritone': 'Tritone',
            'perfect-5th': 'Perfect 5th', 'octave': 'Octave',
            'major': 'Major', 'minor': 'Minor',
            'diminished': 'Diminished', 'augmented': 'Augmented'
        };
        return labels[answer] || answer;
    }

    showFeedback(message, type) {
        const feedbackElement = document.getElementById('feedback');
        feedbackElement.textContent = message;
        feedbackElement.className = type;
    }

    clearFeedback() {
        const feedbackElement = document.getElementById('feedback');
        feedbackElement.textContent = '';
        feedbackElement.className = '';
    }

    rotateExerciseType() {
        const types = Object.keys(this.exerciseTypes);
        const currentIndex = types.indexOf(this.currentExerciseType);
        const nextIndex = (currentIndex + 1) % types.length;
        this.currentExerciseType = types[nextIndex];
    }

    setDifficulty(difficulty) {
        this.difficulty = difficulty;
        this.generateNewExercise();
    }

    getAccuracy() {
        if (this.totalQuestions === 0) return 0;
        return (this.correctAnswers / this.totalQuestions * 100).toFixed(1);
    }

    reset() {
        this.correctAnswers = 0;
        this.totalQuestions = 0;
        this.currentExerciseType = 'interval';
        this.generateNewExercise();
    }
}