class Tower {
    constructor(x, y, type, config) {
        this.x = x;
        this.y = y;
        this.type = type;
        this.level = 1;
        this.size = 20;
        
        // Configuración base
        this.baseDamage = config.damage;
        this.baseRange = config.range;
        this.baseAttackSpeed = config.attackSpeed;
        this.cost = config.cost;
        this.color = config.color;
        this.projectileSpeed = config.projectileSpeed;
        
        // Propiedades específicas del tipo
        this.explosionRadius = config.explosionRadius || 0;
        this.slowEffect = config.slowEffect || 0;
        this.slowDuration = config.slowDuration || 0;
        
        // Estado actual
        this.damage = this.baseDamage;
        this.range = this.baseRange;
        this.attackSpeed = this.baseAttackSpeed;
        
        // Control de ataque
        this.lastAttack = 0;
        this.target = null;
        this.kills = 0;
        
        // Animación
        this.angle = 0;
        this.shootAnimation = 0;
    }
    
    update(deltaTime, enemies, projectiles) {
        this.shootAnimation = Math.max(0, this.shootAnimation - deltaTime * 5);
        
        // Buscar objetivo
        if (!this.target || this.target.health <= 0 || this.getDistanceTo(this.target) > this.range) {
            this.target = this.findClosestEnemy(enemies);
        }
        
        // Atacar
        if (this.target && this.canAttack()) {
            this.attack(projectiles);
        }
        
        // Actualizar ángulo hacia el objetivo
        if (this.target) {
            this.angle = Math.atan2(this.target.y - this.y, this.target.x - this.x);
        }
    }
    
    findClosestEnemy(enemies) {
        let closest = null;
        let closestDistance = Infinity;
        
        for (let enemy of enemies) {
            const distance = this.getDistanceTo(enemy);
            if (distance <= this.range && distance < closestDistance) {
                closest = enemy;
                closestDistance = distance;
            }
        }
        
        return closest;
    }
    
    getDistanceTo(enemy) {
        return Math.sqrt((this.x - enemy.x) ** 2 + (this.y - enemy.y) ** 2);
    }
    
    canAttack() {
        const attackCooldown = 1000 / this.attackSpeed;
        return Date.now() - this.lastAttack > attackCooldown;
    }
    
    attack(projectiles) {
        if (this.type === 'bomb') {
            // Torre de bomba ataca área
            const projectile = new Projectile(
                this.x, this.y,
                this.target.x, this.target.y,
                this.damage,
                this.projectileSpeed,
                'bomb'
            );
            projectile.explosionRadius = this.explosionRadius;
            projectiles.push(projectile);
        } else {
            // Torres de flecha e hielo atacan objetivo específico
            const projectile = new Projectile(
                this.x, this.y,
                this.target.x, this.target.y,
                this.damage,
                this.projectileSpeed,
                this.type,
                this.target
            );
            
            if (this.type === 'ice') {
                projectile.slowEffect = this.slowEffect;
                projectile.slowDuration = this.slowDuration;
            }
            
            projectiles.push(projectile);
        }
        
        this.lastAttack = Date.now();
        this.shootAnimation = 1;
    }
    
    upgrade() {
        if (this.level < 5) {
            this.level++;
            this.damage = Math.floor(this.baseDamage * (1 + (this.level - 1) * 0.5));
            this.range = Math.floor(this.baseRange * (1 + (this.level - 1) * 0.2));
            this.attackSpeed = this.baseAttackSpeed * (1 + (this.level - 1) * 0.3);
            
            if (this.type === 'bomb') {
                this.explosionRadius = Math.floor(this.explosionRadius * (1 + (this.level - 1) * 0.1));
            }
        }
    }
    
    getUpgradeCost() {
        if (this.level >= 5) return Infinity;
        return Math.floor(this.cost * Math.pow(1.5, this.level - 1));
    }
    
    getSellValue() {
        let totalCost = this.cost;
        for (let i = 2; i <= this.level; i++) {
            totalCost += Math.floor(this.cost * Math.pow(1.5, i - 2));
        }
        return Math.floor(totalCost * 0.7);
    }
    
    getDisplayName() {
        const names = {
            arrow: '🏹 Torre de Flecha',
            bomb: '💣 Torre de Bomba',
            ice: '❄️ Torre de Hielo'
        };
        return `${names[this.type]} (Nv.${this.level})`;
    }
    
    draw(ctx) {
        ctx.save();
        
        // Sombra
        ctx.shadowColor = 'rgba(0, 0, 0, 0.3)';
        ctx.shadowBlur = 5;
        ctx.shadowOffsetX = 2;
        ctx.shadowOffsetY = 2;
        
        // Base de la torre
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
        ctx.fillStyle = this.color;
        ctx.fill();
        ctx.strokeStyle = '#000';
        ctx.lineWidth = 2;
        ctx.stroke();
        
        // Indicador de nivel
        if (this.level > 1) {
            for (let i = 0; i < this.level - 1; i++) {
                ctx.beginPath();
                ctx.arc(this.x - 15 + i * 7, this.y - 25, 2, 0, Math.PI * 2);
                ctx.fillStyle = '#ffd700';
                ctx.fill();
            }
        }
        
        ctx.shadowColor = 'transparent';
        
        // Cañón/dirección
        if (this.target) {
            ctx.translate(this.x, this.y);
            ctx.rotate(this.angle);
            
            // Efecto de disparo
            const barrelLength = this.size + (this.shootAnimation * 5);
            
            ctx.beginPath();
            ctx.rect(0, -3, barrelLength, 6);
            ctx.fillStyle = this.getBarrelColor();
            ctx.fill();
            ctx.strokeStyle = '#000';
            ctx.lineWidth = 1;
            ctx.stroke();
            
            // Efectos especiales
            if (this.shootAnimation > 0.7) {
                this.drawMuzzleFlash(ctx, barrelLength);
            }
        }
        
        ctx.restore();
        
        // Icono del tipo de torre
        ctx.font = '16px Arial';
        ctx.textAlign = 'center';
        ctx.fillStyle = '#fff';
        const icons = { arrow: '🏹', bomb: '💣', ice: '❄️' };
        ctx.fillText(icons[this.type], this.x, this.y + 5);
        
        // Contador de kills
        if (this.kills > 0) {
            ctx.font = '10px Arial';
            ctx.fillStyle = '#ffd700';
            ctx.fillText(this.kills, this.x + 20, this.y - 15);
        }
    }
    
    getBarrelColor() {
        const colors = {
            arrow: '#8B4513',
            bomb: '#FF4500',
            ice: '#00BFFF'
        };
        return colors[this.type];
    }
    
    drawMuzzleFlash(ctx, barrelLength) {
        ctx.beginPath();
        ctx.arc(barrelLength, 0, 8, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(255, 255, 0, ${this.shootAnimation})`;
        ctx.fill();
        
        // Partículas
        for (let i = 0; i < 3; i++) {
            const angle = (Math.PI / 6) * (i - 1);
            const length = 10 + Math.random() * 10;
            ctx.beginPath();
            ctx.moveTo(barrelLength, 0);
            ctx.lineTo(
                barrelLength + Math.cos(angle) * length,
                Math.sin(angle) * length
            );
            ctx.strokeStyle = `rgba(255, 200, 0, ${this.shootAnimation})`;
            ctx.lineWidth = 2;
            ctx.stroke();
        }
    }
}

class Projectile {
    constructor(startX, startY, targetX, targetY, damage, speed, type, target = null) {
        this.x = startX;
        this.y = startY;
        this.startX = startX;
        this.startY = startY;
        this.targetX = targetX;
        this.targetY = targetY;
        this.damage = damage;
        this.speed = speed;
        this.type = type;
        this.target = target;
        
        // Calcular dirección
        const dx = targetX - startX;
        const dy = targetY - startY;
        const distance = Math.sqrt(dx * dx + dy * dy);
        
        this.velocityX = (dx / distance) * speed;
        this.velocityY = (dy / distance) * speed;
        
        this.hasHit = false;
        this.createdAt = Date.now();
        this.maxLifetime = 5000; // 5 segundos máximo
        
        // Propiedades específicas
        this.explosionRadius = 0;
        this.slowEffect = 0;
        this.slowDuration = 0;
        
        // Efectos visuales
        this.trail = [];
        this.rotation = Math.atan2(dy, dx);
    }
    
    update(deltaTime) {
        // Guardar posición anterior para trail
        this.trail.push({ x: this.x, y: this.y, time: Date.now() });
        if (this.trail.length > 5) {
            this.trail.shift();
        }
        
        // Actualizar posición
        this.x += this.velocityX * deltaTime;
        this.y += this.velocityY * deltaTime;
        
        // Verificar impacto con objetivo específico
        if (this.target && this.target.health > 0) {
            const distance = Math.sqrt((this.x - this.target.x) ** 2 + (this.y - this.target.y) ** 2);
            if (distance < 15) {
                this.hasHit = true;
                return;
            }
        }
        
        // Para proyectiles de bomba, verificar si llegó cerca del objetivo
        if (this.type === 'bomb') {
            const distance = Math.sqrt((this.x - this.targetX) ** 2 + (this.y - this.targetY) ** 2);
            if (distance < 20) {
                this.hasHit = true;
                return;
            }
        }
        
        // Verificar límites del canvas
        if (this.x < 0 || this.x > 800 || this.y < 0 || this.y > 600) {
            this.hasHit = true;
        }
    }
    
    isExpired() {
        return Date.now() - this.createdAt > this.maxLifetime;
    }
    
    draw(ctx) {
        // Dibujar trail
        this.drawTrail(ctx);
        
        ctx.save();
        ctx.translate(this.x, this.y);
        ctx.rotate(this.rotation);
        
        // Dibujar proyectil según tipo
        switch (this.type) {
            case 'arrow':
                this.drawArrow(ctx);
                break;
            case 'bomb':
                this.drawBomb(ctx);
                break;
            case 'ice':
                this.drawIce(ctx);
                break;
        }
        
        ctx.restore();
    }
    
    drawTrail(ctx) {
        if (this.trail.length < 2) return;
        
        ctx.globalAlpha = 0.6;
        ctx.strokeStyle = this.getTrailColor();
        ctx.lineWidth = 3;
        ctx.lineCap = 'round';
        
        ctx.beginPath();
        ctx.moveTo(this.trail[0].x, this.trail[0].y);
        
        for (let i = 1; i < this.trail.length; i++) {
            ctx.lineTo(this.trail[i].x, this.trail[i].y);
        }
        
        ctx.stroke();
        ctx.globalAlpha = 1;
    }
    
    getTrailColor() {
        const colors = {
            arrow: '#8B4513',
            bomb: '#FF4500',
            ice: '#00BFFF'
        };
        return colors[this.type];
    }
    
    drawArrow(ctx) {
        // Punta de flecha
        ctx.beginPath();
        ctx.moveTo(8, 0);
        ctx.lineTo(-2, -4);
        ctx.lineTo(-2, 4);
        ctx.closePath();
        ctx.fillStyle = '#8B4513';
        ctx.fill();
        ctx.strokeStyle = '#000';
        ctx.lineWidth = 1;
        ctx.stroke();
        
        // Plumas
        ctx.beginPath();
        ctx.moveTo(-8, -2);
        ctx.lineTo(-6, -4);
        ctx.lineTo(-4, -2);
        ctx.moveTo(-8, 2);
        ctx.lineTo(-6, 4);
        ctx.lineTo(-4, 2);
        ctx.strokeStyle = '#654321';
        ctx.lineWidth = 2;
        ctx.stroke();
    }
    
    drawBomb(ctx) {
        // Cuerpo de la bomba
        ctx.beginPath();
        ctx.arc(0, 0, 6, 0, Math.PI * 2);
        ctx.fillStyle = '#333';
        ctx.fill();
        ctx.strokeStyle = '#000';
        ctx.lineWidth = 1;
        ctx.stroke();
        
        // Mecha brillante
        ctx.beginPath();
        ctx.moveTo(-6, -6);
        ctx.lineTo(-8, -8);
        ctx.strokeStyle = '#FFD700';
        ctx.lineWidth = 2;
        ctx.stroke();
        
        // Chispa
        ctx.beginPath();
        ctx.arc(-8, -8, 2, 0, Math.PI * 2);
        ctx.fillStyle = '#FF4500';
        ctx.fill();
    }
    
    drawIce(ctx) {
        // Cristal de hielo
        ctx.beginPath();
        ctx.moveTo(6, 0);
        ctx.lineTo(3, -3);
        ctx.lineTo(-3, -3);
        ctx.lineTo(-6, 0);
        ctx.lineTo(-3, 3);
        ctx.lineTo(3, 3);
        ctx.closePath();
        ctx.fillStyle = '#B0E0E6';
        ctx.fill();
        ctx.strokeStyle = '#00BFFF';
        ctx.lineWidth = 2;
        ctx.stroke();
        
        // Brillo interior
        ctx.beginPath();
        ctx.moveTo(3, 0);
        ctx.lineTo(1, -1);
        ctx.lineTo(-1, -1);
        ctx.lineTo(-3, 0);
        ctx.lineTo(-1, 1);
        ctx.lineTo(1, 1);
        ctx.closePath();
        ctx.fillStyle = '#E6F7FF';
        ctx.fill();
    }
}
