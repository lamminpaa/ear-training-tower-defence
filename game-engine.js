class GameEngine {
    constructor(canvas) {
        this.canvas = canvas;
        this.ctx = canvas.getContext('2d');
        this.gameState = 'menu';
        this.towers = [];
        this.enemies = [];
        this.projectiles = [];
        this.selectedTowerType = null;
        this.path = this.generatePath();
        
        this.gameStats = {
            health: 100,
            score: 0,
            wave: 1,
            coins: 50,
            lives: 5
        };

        this.waveConfig = {
            enemiesPerWave: 5,
            enemySpeed: 1,
            enemyHealth: 1,
            spawnDelay: 1000
        };

        this.towerTypes = {
            'interval': { cost: 25, damage: 1, range: 80, fireRate: 1000, color: '#66bb6a' },
            'chord': { cost: 40, damage: 2, range: 100, fireRate: 800, color: '#42a5f5' },
            'scale': { cost: 60, damage: 3, range: 120, fireRate: 600, color: '#ab47bc' }
        };

        this.lastUpdate = 0;
        this.animationId = null;
        
        this.setupEventListeners();
        this.drawPath();
    }

    generatePath() {
        const path = [
            { x: 0, y: this.canvas.height / 2 },
            { x: this.canvas.width * 0.2, y: this.canvas.height * 0.3 },
            { x: this.canvas.width * 0.4, y: this.canvas.height * 0.7 },
            { x: this.canvas.width * 0.6, y: this.canvas.height * 0.2 },
            { x: this.canvas.width * 0.8, y: this.canvas.height * 0.8 },
            { x: this.canvas.width, y: this.canvas.height / 2 }
        ];
        return path;
    }

    setupEventListeners() {
        this.canvas.addEventListener('click', (e) => {
            const rect = this.canvas.getBoundingClientRect();
            const x = e.clientX - rect.left;
            const y = e.clientY - rect.top;
            
            if (this.selectedTowerType) {
                this.placeTower(x, y);
            }
        });

        document.querySelectorAll('.tower-option').forEach(option => {
            option.addEventListener('click', (e) => {
                const towerType = e.currentTarget.dataset.tower;
                const cost = parseInt(e.currentTarget.dataset.cost);
                
                if (this.gameStats.coins >= cost) {
                    this.selectTower(towerType);
                }
            });
        });
    }

    selectTower(towerType) {
        document.querySelectorAll('.tower-option').forEach(opt => opt.classList.remove('selected'));
        document.querySelector(`[data-tower="${towerType}"]`).classList.add('selected');
        this.selectedTowerType = towerType;
        this.canvas.style.cursor = 'crosshair';
    }

    placeTower(x, y) {
        if (!this.selectedTowerType) return;
        
        const towerConfig = this.towerTypes[this.selectedTowerType];
        const cost = towerConfig.cost;
        
        if (this.gameStats.coins < cost) return;
        if (this.isOnPath(x, y, 40)) return;
        if (this.towers.some(tower => this.distance(tower, {x, y}) < 50)) return;

        const tower = {
            x: x,
            y: y,
            type: this.selectedTowerType,
            lastFire: 0,
            target: null,
            ...towerConfig
        };

        this.towers.push(tower);
        this.gameStats.coins -= cost;
        this.updateUI();
        
        this.selectedTowerType = null;
        this.canvas.style.cursor = 'default';
        document.querySelectorAll('.tower-option').forEach(opt => opt.classList.remove('selected'));
    }

    isOnPath(x, y, buffer = 30) {
        for (let i = 0; i < this.path.length - 1; i++) {
            const start = this.path[i];
            const end = this.path[i + 1];
            
            const distance = this.pointToLineDistance(x, y, start.x, start.y, end.x, end.y);
            if (distance < buffer) return true;
        }
        return false;
    }

    pointToLineDistance(px, py, x1, y1, x2, y2) {
        const A = px - x1;
        const B = py - y1;
        const C = x2 - x1;
        const D = y2 - y1;
        
        const dot = A * C + B * D;
        const lenSq = C * C + D * D;
        
        if (lenSq === 0) return Math.sqrt(A * A + B * B);
        
        let t = dot / lenSq;
        t = Math.max(0, Math.min(1, t));
        
        const projection = { x: x1 + t * C, y: y1 + t * D };
        const dx = px - projection.x;
        const dy = py - projection.y;
        
        return Math.sqrt(dx * dx + dy * dy);
    }

    startWave() {
        if (this.gameState !== 'playing') {
            this.gameState = 'playing';
            this.start();
        }
        
        this.spawnWave();
    }

    spawnWave() {
        const enemiesInWave = this.waveConfig.enemiesPerWave + Math.floor(this.gameStats.wave / 3);
        
        for (let i = 0; i < enemiesInWave; i++) {
            setTimeout(() => {
                this.spawnEnemy();
            }, i * this.waveConfig.spawnDelay);
        }
        
        setTimeout(() => {
            if (this.enemies.length === 0) {
                this.nextWave();
            }
        }, enemiesInWave * this.waveConfig.spawnDelay + 5000);
    }

    spawnEnemy() {
        const enemy = {
            x: this.path[0].x,
            y: this.path[0].y,
            pathIndex: 0,
            progress: 0,
            health: this.waveConfig.enemyHealth + Math.floor(this.gameStats.wave / 5),
            maxHealth: this.waveConfig.enemyHealth + Math.floor(this.gameStats.wave / 5),
            speed: this.waveConfig.enemySpeed + (this.gameStats.wave * 0.1),
            reward: 5 + Math.floor(this.gameStats.wave / 2)
        };
        
        this.enemies.push(enemy);
    }

    nextWave() {
        this.gameStats.wave++;
        this.gameStats.coins += 10 + (this.gameStats.wave * 2);
        this.updateUI();
        
        this.waveConfig.enemyHealth += 0.5;
        this.waveConfig.enemySpeed += 0.05;
    }

    start() {
        if (this.animationId) return;
        this.lastUpdate = performance.now();
        this.gameLoop();
    }

    stop() {
        if (this.animationId) {
            cancelAnimationFrame(this.animationId);
            this.animationId = null;
        }
    }

    gameLoop(currentTime = performance.now()) {
        const deltaTime = currentTime - this.lastUpdate;
        this.lastUpdate = currentTime;
        
        this.update(deltaTime);
        this.draw();
        
        this.animationId = requestAnimationFrame((time) => this.gameLoop(time));
    }

    update(deltaTime) {
        this.updateEnemies(deltaTime);
        this.updateTowers(deltaTime);
        this.updateProjectiles(deltaTime);
        this.checkCollisions();
    }

    updateEnemies(deltaTime) {
        for (let i = this.enemies.length - 1; i >= 0; i--) {
            const enemy = this.enemies[i];
            
            if (enemy.pathIndex >= this.path.length - 1) {
                this.enemies.splice(i, 1);
                this.gameStats.health -= 10;
                this.updateUI();
                
                if (this.gameStats.health <= 0) {
                    this.gameOver();
                }
                continue;
            }
            
            const target = this.path[enemy.pathIndex + 1];
            const dx = target.x - enemy.x;
            const dy = target.y - enemy.y;
            const distance = Math.sqrt(dx * dx + dy * dy);
            
            if (distance < 5) {
                enemy.pathIndex++;
            } else {
                const speed = enemy.speed * deltaTime / 16.67;
                enemy.x += (dx / distance) * speed;
                enemy.y += (dy / distance) * speed;
            }
        }
    }

    updateTowers(deltaTime) {
        this.towers.forEach(tower => {
            const currentTime = performance.now();
            
            if (currentTime - tower.lastFire > tower.fireRate) {
                const target = this.findNearestEnemy(tower);
                
                if (target && this.distance(tower, target) <= tower.range) {
                    this.fireTower(tower, target);
                    tower.lastFire = currentTime;
                }
            }
        });
    }

    findNearestEnemy(tower) {
        let nearest = null;
        let nearestDistance = tower.range;
        
        this.enemies.forEach(enemy => {
            const distance = this.distance(tower, enemy);
            if (distance < nearestDistance) {
                nearest = enemy;
                nearestDistance = distance;
            }
        });
        
        return nearest;
    }

    fireTower(tower, target) {
        const projectile = {
            x: tower.x,
            y: tower.y,
            targetX: target.x,
            targetY: target.y,
            speed: 300,
            damage: tower.damage,
            target: target
        };
        
        this.projectiles.push(projectile);
        
        const dx = target.x - tower.x;
        const dy = target.y - tower.y;
        const distance = Math.sqrt(dx * dx + dy * dy);
        
        projectile.vx = (dx / distance) * projectile.speed;
        projectile.vy = (dy / distance) * projectile.speed;
    }

    updateProjectiles(deltaTime) {
        for (let i = this.projectiles.length - 1; i >= 0; i--) {
            const projectile = this.projectiles[i];
            
            projectile.x += projectile.vx * deltaTime / 1000;
            projectile.y += projectile.vy * deltaTime / 1000;
            
            if (projectile.x < 0 || projectile.x > this.canvas.width ||
                projectile.y < 0 || projectile.y > this.canvas.height) {
                this.projectiles.splice(i, 1);
                continue;
            }
            
            if (projectile.target && this.distance(projectile, projectile.target) < 15) {
                this.hitEnemy(projectile.target, projectile.damage);
                this.projectiles.splice(i, 1);
            }
        }
    }

    hitEnemy(enemy, damage) {
        enemy.health -= damage;
        
        if (enemy.health <= 0) {
            const index = this.enemies.indexOf(enemy);
            if (index > -1) {
                this.enemies.splice(index, 1);
                this.gameStats.coins += enemy.reward;
                this.gameStats.score += 10;
                this.updateUI();
            }
        }
    }

    checkCollisions() {
    }

    distance(obj1, obj2) {
        const dx = obj1.x - obj2.x;
        const dy = obj1.y - obj2.y;
        return Math.sqrt(dx * dx + dy * dy);
    }

    draw() {
        this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
        
        this.drawPath();
        this.drawTowers();
        this.drawEnemies();
        this.drawProjectiles();
        this.drawUI();
    }

    drawPath() {
        this.ctx.strokeStyle = '#8bc34a';
        this.ctx.lineWidth = 30;
        this.ctx.lineCap = 'round';
        this.ctx.lineJoin = 'round';
        
        this.ctx.beginPath();
        this.ctx.moveTo(this.path[0].x, this.path[0].y);
        
        for (let i = 1; i < this.path.length; i++) {
            this.ctx.lineTo(this.path[i].x, this.path[i].y);
        }
        
        this.ctx.stroke();
    }

    drawTowers() {
        this.towers.forEach(tower => {
            this.ctx.fillStyle = tower.color;
            this.ctx.beginPath();
            this.ctx.arc(tower.x, tower.y, 20, 0, Math.PI * 2);
            this.ctx.fill();
            
            this.ctx.strokeStyle = '#fff';
            this.ctx.lineWidth = 2;
            this.ctx.stroke();
            
            this.ctx.fillStyle = '#fff';
            this.ctx.font = '16px Arial';
            this.ctx.textAlign = 'center';
            this.ctx.fillText(tower.type === 'interval' ? '♪' : 
                             tower.type === 'chord' ? '♫' : '♬', 
                             tower.x, tower.y + 5);
        });
    }

    drawEnemies() {
        this.enemies.forEach(enemy => {
            this.ctx.fillStyle = '#f44336';
            this.ctx.beginPath();
            this.ctx.arc(enemy.x, enemy.y, 10, 0, Math.PI * 2);
            this.ctx.fill();
            
            this.ctx.strokeStyle = '#b71c1c';
            this.ctx.lineWidth = 2;
            this.ctx.stroke();
            
            this.ctx.fillStyle = '#4caf50';
            this.ctx.fillRect(enemy.x - 12, enemy.y - 18, 24, 4);
            this.ctx.fillStyle = '#f44336';
            this.ctx.fillRect(enemy.x - 12, enemy.y - 18, 24 * (1 - enemy.health / enemy.maxHealth), 4);
        });
    }

    drawProjectiles() {
        this.projectiles.forEach(projectile => {
            this.ctx.fillStyle = '#ffeb3b';
            this.ctx.beginPath();
            this.ctx.arc(projectile.x, projectile.y, 3, 0, Math.PI * 2);
            this.ctx.fill();
            
            this.ctx.strokeStyle = '#f57f17';
            this.ctx.lineWidth = 1;
            this.ctx.stroke();
        });
    }

    drawUI() {
        if (this.selectedTowerType) {
            this.ctx.fillStyle = 'rgba(255, 255, 255, 0.3)';
            this.ctx.font = '14px Arial';
            this.ctx.fillText('Click to place tower', 10, 30);
        }
    }

    updateUI() {
        document.getElementById('health').textContent = `Health: ${this.gameStats.health}`;
        document.getElementById('score').textContent = `Score: ${this.gameStats.score}`;
        document.getElementById('wave').textContent = `Wave: ${this.gameStats.wave}`;
        document.getElementById('coins').textContent = `Coins: ${this.gameStats.coins}`;
    }

    gameOver() {
        this.gameState = 'gameOver';
        this.stop();
        alert(`Game Over! Final Score: ${this.gameStats.score}`);
    }

    reset() {
        this.gameState = 'menu';
        this.towers = [];
        this.enemies = [];
        this.projectiles = [];
        this.gameStats = {
            health: 100,
            score: 0,
            wave: 1,
            coins: 50,
            lives: 5
        };
        this.updateUI();
        this.draw();
    }
}