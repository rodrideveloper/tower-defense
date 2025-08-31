class Game {
    constructor() {
        this.canvas = document.getElementById('gameCanvas');
        this.ctx = this.canvas.getContext('2d');
        this.width = this.canvas.width;
        this.height = this.canvas.height;
        
        // Estado del juego
        this.gold = 100;
        this.health = 20;
        this.wave = 1;
        this.isPaused = false;
        this.isGameOver = false;
        this.selectedTowerType = null;
        this.selectedTower = null;
        
        // Arrays de entidades
        this.towers = [];
        this.enemies = [];
        this.projectiles = [];
        this.effects = [];
        
        // Camino de los enemigos
        this.path = [
            {x: 0, y: 300},
            {x: 200, y: 300},
            {x: 200, y: 150},
            {x: 400, y: 150},
            {x: 400, y: 450},
            {x: 600, y: 450},
            {x: 600, y: 100},
            {x: 800, y: 100}
        ];
        
        // Configuración de oleadas
        this.waveConfig = {
            enemiesPerWave: 10,
            enemySpawnInterval: 1000,
            waveInterval: 5000
        };
        
        this.enemiesSpawned = 0;
        this.enemiesKilled = 0;
        this.lastEnemySpawn = 0;
        this.waveInProgress = false;
        this.nextWaveTimer = 0;
        
        this.lastTime = 0;
        this.setupEventListeners();
        this.initializeUI();
    }
    
    setupEventListeners() {
        // Click en el canvas
        this.canvas.addEventListener('click', (e) => this.handleCanvasClick(e));
        this.canvas.addEventListener('mousemove', (e) => this.handleMouseMove(e));
        
        // Botones de torres
        document.querySelectorAll('.tower-btn').forEach(btn => {
            btn.addEventListener('click', (e) => this.selectTowerType(e.target.closest('.tower-btn')));
        });
        
        // Controles del juego
        document.getElementById('startWave').addEventListener('click', () => this.startWave());
        document.getElementById('pauseGame').addEventListener('click', () => this.togglePause());
        document.getElementById('resetGame').addEventListener('click', () => this.resetGame());
        document.getElementById('restartBtn').addEventListener('click', () => this.restartGame());
        
        // Escape para cancelar selección
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') {
                this.deselectTower();
            }
        });
    }
    
    initializeUI() {
        this.updateUI();
        this.drawPath();
    }
    
    selectTowerType(button) {
        const towerType = button.dataset.type;
        const cost = parseInt(button.dataset.cost);
        
        if (this.gold >= cost) {
            // Deseleccionar otros botones
            document.querySelectorAll('.tower-btn').forEach(btn => {
                btn.classList.remove('selected');
            });
            
            if (this.selectedTowerType === towerType) {
                // Si ya estaba seleccionado, deseleccionar
                this.selectedTowerType = null;
                this.canvas.classList.remove('placing-tower');
            } else {
                // Seleccionar nueva torre
                button.classList.add('selected');
                this.selectedTowerType = towerType;
                this.canvas.classList.add('placing-tower');
            }
            this.selectedTower = null;
        }
    }
    
    deselectTower() {
        this.selectedTowerType = null;
        this.selectedTower = null;
        this.canvas.classList.remove('placing-tower');
        document.querySelectorAll('.tower-btn').forEach(btn => {
            btn.classList.remove('selected');
        });
        document.getElementById('selectedTowerInfo').style.display = 'none';
    }
    
    handleCanvasClick(e) {
        const rect = this.canvas.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;
        
        if (this.selectedTowerType) {
            this.placeTower(x, y);
        } else {
            this.selectExistingTower(x, y);
        }
    }
    
    handleMouseMove(e) {
        if (this.selectedTowerType) {
            this.mouseX = e.clientX - this.canvas.getBoundingClientRect().left;
            this.mouseY = e.clientY - this.canvas.getBoundingClientRect().top;
        }
    }
    
    placeTower(x, y) {
        if (!this.canPlaceTowerAt(x, y)) return;
        
        const towerConfig = this.getTowerConfig(this.selectedTowerType);
        if (this.gold < towerConfig.cost) return;
        
        const tower = new Tower(x, y, this.selectedTowerType, towerConfig);
        this.towers.push(tower);
        this.gold -= towerConfig.cost;
        
        this.updateUI();
        this.deselectTower();
        
        // Notificar a otros jugadores
        if (multiplayer.isConnected()) {
            multiplayer.sendMessage({
                type: 'tower_placed',
                data: {
                    x: x,
                    y: y,
                    type: this.selectedTowerType,
                    playerId: multiplayer.playerId
                }
            });
        }
    }
    
    selectExistingTower(x, y) {
        for (let tower of this.towers) {
            const distance = Math.sqrt((x - tower.x) ** 2 + (y - tower.y) ** 2);
            if (distance < tower.size) {
                this.selectedTower = tower;
                this.showTowerInfo(tower);
                return;
            }
        }
        this.selectedTower = null;
        document.getElementById('selectedTowerInfo').style.display = 'none';
    }
    
    showTowerInfo(tower) {
        const info = document.getElementById('selectedTowerInfo');
        info.innerHTML = `
            <h4>${tower.getDisplayName()}</h4>
            <p>Nivel: ${tower.level}</p>
            <p>Daño: ${tower.damage}</p>
            <p>Alcance: ${tower.range}</p>
            <p>Velocidad: ${tower.attackSpeed.toFixed(1)}/s</p>
            <p>Kills: ${tower.kills}</p>
            <button onclick="game.upgradeTower()" class="control-btn" style="margin-top: 10px;">
                Mejorar (${tower.getUpgradeCost()}💰)
            </button>
            <button onclick="game.sellTower()" class="control-btn" style="background: #f44336; margin-top: 5px;">
                Vender (${tower.getSellValue()}💰)
            </button>
        `;
        info.style.display = 'block';
    }
    
    upgradeTower() {
        if (this.selectedTower && this.gold >= this.selectedTower.getUpgradeCost()) {
            this.gold -= this.selectedTower.getUpgradeCost();
            this.selectedTower.upgrade();
            this.showTowerInfo(this.selectedTower);
            this.updateUI();
        }
    }
    
    sellTower() {
        if (this.selectedTower) {
            this.gold += this.selectedTower.getSellValue();
            this.towers = this.towers.filter(t => t !== this.selectedTower);
            this.selectedTower = null;
            document.getElementById('selectedTowerInfo').style.display = 'none';
            this.updateUI();
        }
    }
    
    canPlaceTowerAt(x, y) {
        // Verificar si está en el camino
        if (this.isOnPath(x, y)) return false;
        
        // Verificar si hay otra torre cerca
        for (let tower of this.towers) {
            const distance = Math.sqrt((x - tower.x) ** 2 + (y - tower.y) ** 2);
            if (distance < 50) return false;
        }
        
        // Verificar límites del canvas
        if (x < 25 || x > this.width - 25 || y < 25 || y > this.height - 25) {
            return false;
        }
        
        return true;
    }
    
    isOnPath(x, y) {
        for (let i = 0; i < this.path.length - 1; i++) {
            const start = this.path[i];
            const end = this.path[i + 1];
            
            const distance = this.distanceToLineSegment(x, y, start.x, start.y, end.x, end.y);
            if (distance < 40) return true;
        }
        return false;
    }
    
    distanceToLineSegment(px, py, x1, y1, x2, y2) {
        const dx = x2 - x1;
        const dy = y2 - y1;
        const length = Math.sqrt(dx * dx + dy * dy);
        
        if (length === 0) return Math.sqrt((px - x1) ** 2 + (py - y1) ** 2);
        
        const t = Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / (length * length)));
        const projX = x1 + t * dx;
        const projY = y1 + t * dy;
        
        return Math.sqrt((px - projX) ** 2 + (py - projY) ** 2);
    }
    
    getTowerConfig(type) {
        const configs = {
            arrow: {
                cost: 25,
                damage: 20,
                range: 100,
                attackSpeed: 2,
                projectileSpeed: 300,
                color: '#8B4513'
            },
            bomb: {
                cost: 50,
                damage: 30,
                range: 80,
                attackSpeed: 1,
                projectileSpeed: 200,
                explosionRadius: 60,
                color: '#FF4500'
            },
            ice: {
                cost: 40,
                damage: 15,
                range: 90,
                attackSpeed: 1.5,
                projectileSpeed: 250,
                slowEffect: 0.5,
                slowDuration: 2000,
                color: '#00BFFF'
            }
        };
        return configs[type];
    }
    
    startWave() {
        if (!this.waveInProgress && !this.isGameOver) {
            this.waveInProgress = true;
            this.enemiesSpawned = 0;
            this.enemiesKilled = 0;
            this.lastEnemySpawn = Date.now();
            
            document.getElementById('startWave').textContent = '⏳ Oleada en curso...';
            document.getElementById('startWave').disabled = true;
        }
    }
    
    togglePause() {
        this.isPaused = !this.isPaused;
        document.getElementById('pauseGame').textContent = this.isPaused ? '▶️ Continuar' : '⏸️ Pausar';
    }
    
    resetGame() {
        this.gold = 100;
        this.health = 20;
        this.wave = 1;
        this.isPaused = false;
        this.isGameOver = false;
        this.selectedTowerType = null;
        this.selectedTower = null;
        
        this.towers = [];
        this.enemies = [];
        this.projectiles = [];
        this.effects = [];
        
        this.enemiesSpawned = 0;
        this.enemiesKilled = 0;
        this.waveInProgress = false;
        this.nextWaveTimer = 0;
        
        document.getElementById('gameOverModal').style.display = 'none';
        document.getElementById('startWave').textContent = '🚀 Iniciar Oleada';
        document.getElementById('startWave').disabled = false;
        
        this.updateUI();
        this.deselectTower();
    }
    
    restartGame() {
        this.resetGame();
    }
    
    update(deltaTime) {
        if (this.isPaused || this.isGameOver) return;
        
        // Spawning de enemigos
        if (this.waveInProgress && this.enemiesSpawned < this.waveConfig.enemiesPerWave) {
            if (Date.now() - this.lastEnemySpawn > this.waveConfig.enemySpawnInterval) {
                this.spawnEnemy();
                this.lastEnemySpawn = Date.now();
            }
        }
        
        // Actualizar enemigos
        for (let i = this.enemies.length - 1; i >= 0; i--) {
            const enemy = this.enemies[i];
            enemy.update(deltaTime, this.path);
            
            if (enemy.reachedEnd) {
                this.health -= enemy.damage;
                this.enemies.splice(i, 1);
                this.checkGameOver();
            } else if (enemy.health <= 0) {
                this.gold += enemy.goldReward;
                this.enemiesKilled++;
                this.enemies.splice(i, 1);
                this.addEffect(enemy.x, enemy.y, 'gold', `+${enemy.goldReward}`);
            }
        }
        
        // Actualizar torres
        this.towers.forEach(tower => {
            tower.update(deltaTime, this.enemies, this.projectiles);
        });
        
        // Actualizar proyectiles
        for (let i = this.projectiles.length - 1; i >= 0; i--) {
            const projectile = this.projectiles[i];
            projectile.update(deltaTime);
            
            if (projectile.hasHit || projectile.isExpired()) {
                if (projectile.hasHit) {
                    this.handleProjectileHit(projectile);
                }
                this.projectiles.splice(i, 1);
            }
        }
        
        // Actualizar efectos
        for (let i = this.effects.length - 1; i >= 0; i--) {
            const effect = this.effects[i];
            effect.update(deltaTime);
            if (effect.isExpired()) {
                this.effects.splice(i, 1);
            }
        }
        
        // Verificar fin de oleada
        if (this.waveInProgress && this.enemiesSpawned >= this.waveConfig.enemiesPerWave && this.enemies.length === 0) {
            this.endWave();
        }
        
        this.updateUI();
    }
    
    spawnEnemy() {
        const enemy = new Enemy(this.path[0].x, this.path[0].y, this.wave);
        this.enemies.push(enemy);
        this.enemiesSpawned++;
    }
    
    handleProjectileHit(projectile) {
        if (projectile.type === 'bomb') {
            // Daño de área
            this.enemies.forEach(enemy => {
                const distance = Math.sqrt((enemy.x - projectile.x) ** 2 + (enemy.y - projectile.y) ** 2);
                if (distance < projectile.explosionRadius) {
                    enemy.takeDamage(projectile.damage);
                    this.addEffect(enemy.x, enemy.y, 'damage', projectile.damage);
                }
            });
            this.addEffect(projectile.x, projectile.y, 'explosion');
        } else {
            // Daño directo
            if (projectile.target && projectile.target.health > 0) {
                projectile.target.takeDamage(projectile.damage);
                this.addEffect(projectile.target.x, projectile.target.y, 'damage', projectile.damage);
                
                if (projectile.type === 'ice') {
                    projectile.target.applySlow(projectile.slowEffect, projectile.slowDuration);
                    this.addEffect(projectile.target.x, projectile.target.y, 'freeze');
                }
            }
        }
    }
    
    addEffect(x, y, type, value = null) {
        this.effects.push(new Effect(x, y, type, value));
    }
    
    endWave() {
        this.waveInProgress = false;
        this.wave++;
        this.gold += 20; // Bonus por completar oleada
        
        document.getElementById('startWave').textContent = '🚀 Iniciar Oleada';
        document.getElementById('startWave').disabled = false;
        
        // Incrementar dificultad
        this.waveConfig.enemiesPerWave += 2;
        this.waveConfig.enemySpawnInterval = Math.max(500, this.waveConfig.enemySpawnInterval - 50);
    }
    
    checkGameOver() {
        if (this.health <= 0) {
            this.isGameOver = true;
            this.showGameOver();
        }
    }
    
    showGameOver() {
        const modal = document.getElementById('gameOverModal');
        const text = document.getElementById('gameOverText');
        text.textContent = `¡Llegaste a la oleada ${this.wave}! Eliminaste ${this.enemiesKilled} enemigos.`;
        modal.style.display = 'block';
    }
    
    updateUI() {
        document.getElementById('gold').textContent = this.gold;
        document.getElementById('health').textContent = this.health;
        document.getElementById('wave').textContent = this.wave;
        
        // Actualizar disponibilidad de torres
        document.querySelectorAll('.tower-btn').forEach(btn => {
            const cost = parseInt(btn.dataset.cost);
            btn.disabled = this.gold < cost;
            btn.classList.toggle('affordable', this.gold >= cost);
        });
    }
    
    draw() {
        // Limpiar canvas
        this.ctx.clearRect(0, 0, this.width, this.height);
        
        // Dibujar fondo
        this.drawBackground();
        
        // Dibujar camino
        this.drawPath();
        
        // Dibujar torres
        this.towers.forEach(tower => tower.draw(this.ctx));
        
        // Dibujar enemigos
        this.enemies.forEach(enemy => enemy.draw(this.ctx));
        
        // Dibujar proyectiles
        this.projectiles.forEach(projectile => projectile.draw(this.ctx));
        
        // Dibujar efectos
        this.effects.forEach(effect => effect.draw(this.ctx));
        
        // Dibujar preview de torre
        if (this.selectedTowerType && this.mouseX && this.mouseY) {
            this.drawTowerPreview();
        }
        
        // Dibujar rango de torre seleccionada
        if (this.selectedTower) {
            this.drawTowerRange(this.selectedTower);
        }
    }
    
    drawBackground() {
        const gradient = this.ctx.createLinearGradient(0, 0, this.width, this.height);
        gradient.addColorStop(0, '#2c5530');
        gradient.addColorStop(1, '#1a3d1f');
        this.ctx.fillStyle = gradient;
        this.ctx.fillRect(0, 0, this.width, this.height);
    }
    
    drawPath() {
        this.ctx.strokeStyle = '#8B4513';
        this.ctx.lineWidth = 40;
        this.ctx.lineCap = 'round';
        this.ctx.lineJoin = 'round';
        
        this.ctx.beginPath();
        this.ctx.moveTo(this.path[0].x, this.path[0].y);
        for (let i = 1; i < this.path.length; i++) {
            this.ctx.lineTo(this.path[i].x, this.path[i].y);
        }
        this.ctx.stroke();
        
        // Dibujar bordes del camino
        this.ctx.strokeStyle = '#654321';
        this.ctx.lineWidth = 44;
        this.ctx.globalCompositeOperation = 'destination-over';
        this.ctx.beginPath();
        this.ctx.moveTo(this.path[0].x, this.path[0].y);
        for (let i = 1; i < this.path.length; i++) {
            this.ctx.lineTo(this.path[i].x, this.path[i].y);
        }
        this.ctx.stroke();
        this.ctx.globalCompositeOperation = 'source-over';
        
        // Marcar inicio y fin
        this.drawFlag(this.path[0].x - 30, this.path[0].y - 20, '🏁', 'Inicio');
        this.drawFlag(this.path[this.path.length - 1].x + 30, this.path[this.path.length - 1].y - 20, '🎯', 'Meta');
    }
    
    drawFlag(x, y, icon, text) {
        this.ctx.font = '20px Arial';
        this.ctx.textAlign = 'center';
        this.ctx.fillText(icon, x, y);
        this.ctx.font = '12px Arial';
        this.ctx.fillStyle = '#fff';
        this.ctx.fillText(text, x, y + 15);
    }
    
    drawTowerPreview() {
        const config = this.getTowerConfig(this.selectedTowerType);
        const canPlace = this.canPlaceTowerAt(this.mouseX, this.mouseY);
        
        // Dibujar rango
        this.ctx.beginPath();
        this.ctx.arc(this.mouseX, this.mouseY, config.range, 0, Math.PI * 2);
        this.ctx.fillStyle = canPlace ? 'rgba(0, 255, 0, 0.2)' : 'rgba(255, 0, 0, 0.2)';
        this.ctx.fill();
        this.ctx.strokeStyle = canPlace ? '#00ff00' : '#ff0000';
        this.ctx.lineWidth = 2;
        this.ctx.stroke();
        
        // Dibujar torre preview
        this.ctx.beginPath();
        this.ctx.arc(this.mouseX, this.mouseY, 20, 0, Math.PI * 2);
        this.ctx.fillStyle = canPlace ? config.color : '#ff0000';
        this.ctx.fill();
        this.ctx.strokeStyle = '#000';
        this.ctx.lineWidth = 2;
        this.ctx.stroke();
        
        // Dibujar icono
        this.ctx.font = '16px Arial';
        this.ctx.textAlign = 'center';
        this.ctx.fillStyle = '#fff';
        const icons = { arrow: '🏹', bomb: '💣', ice: '❄️' };
        this.ctx.fillText(icons[this.selectedTowerType], this.mouseX, this.mouseY + 5);
    }
    
    drawTowerRange(tower) {
        this.ctx.beginPath();
        this.ctx.arc(tower.x, tower.y, tower.range, 0, Math.PI * 2);
        this.ctx.strokeStyle = 'rgba(255, 255, 255, 0.5)';
        this.ctx.lineWidth = 2;
        this.ctx.setLineDash([5, 5]);
        this.ctx.stroke();
        this.ctx.setLineDash([]);
    }
    
    gameLoop(currentTime) {
        const deltaTime = (currentTime - this.lastTime) / 1000;
        this.lastTime = currentTime;
        
        this.update(deltaTime);
        this.draw();
        
        requestAnimationFrame((time) => this.gameLoop(time));
    }
    
    start() {
        this.gameLoop(0);
    }
}
