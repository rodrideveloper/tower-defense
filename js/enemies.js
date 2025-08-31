class Enemy {
    constructor(x, y, wave) {
        this.x = x;
        this.y = y;
        this.wave = wave;
        
        // Configurar enemigo según la oleada
        this.configureByWave(wave);
        
        // Estado del movimiento
        this.pathIndex = 0;
        this.progress = 0;
        this.reachedEnd = false;
        
        // Efectos
        this.slowMultiplier = 1;
        this.slowEndTime = 0;
        this.flashTime = 0;
        this.deathAnimation = 0;
        
        // Animación
        this.animationTime = Math.random() * Math.PI * 2;
        this.bobOffset = 0;
    }
    
    configureByWave(wave) {
        // Tipos de enemigos basados en la oleada
        const enemyTypes = ['basic', 'fast', 'tank', 'armored'];
        const typeIndex = Math.floor(Math.random() * Math.min(enemyTypes.length, Math.floor(wave / 3) + 1));
        this.type = enemyTypes[typeIndex];
        
        // Configuración base
        const configs = {
            basic: {
                maxHealth: 20 + wave * 5,
                baseSpeed: 50,
                size: 12,
                goldReward: 5 + wave,
                damage: 1,
                color: '#FF6B6B',
                icon: '👹'
            },
            fast: {
                maxHealth: 15 + wave * 3,
                baseSpeed: 80,
                size: 10,
                goldReward: 7 + wave,
                damage: 1,
                color: '#4ECDC4',
                icon: '💨'
            },
            tank: {
                maxHealth: 40 + wave * 10,
                baseSpeed: 30,
                size: 16,
                goldReward: 12 + wave * 2,
                damage: 2,
                color: '#45B7D1',
                icon: '🛡️'
            },
            armored: {
                maxHealth: 60 + wave * 15,
                baseSpeed: 25,
                size: 18,
                goldReward: 20 + wave * 3,
                damage: 3,
                color: '#96CEB4',
                armor: 5,
                icon: '⚔️'
            }
        };
        
        const config = configs[this.type];
        this.maxHealth = config.maxHealth;
        this.health = this.maxHealth;
        this.baseSpeed = config.baseSpeed;
        this.size = config.size;
        this.goldReward = config.goldReward;
        this.damage = config.damage;
        this.color = config.color;
        this.icon = config.icon;
        this.armor = config.armor || 0;
        
        // Escalado por oleada
        this.maxHealth = Math.floor(this.maxHealth * (1 + (wave - 1) * 0.1));
        this.health = this.maxHealth;
        this.goldReward = Math.floor(this.goldReward * (1 + (wave - 1) * 0.05));
    }
    
    update(deltaTime, path) {
        this.animationTime += deltaTime * 5;
        this.bobOffset = Math.sin(this.animationTime) * 2;
        
        // Actualizar efectos de ralentización
        if (Date.now() > this.slowEndTime) {
            this.slowMultiplier = 1;
        }
        
        // Actualizar flash de daño
        this.flashTime = Math.max(0, this.flashTime - deltaTime);
        
        if (this.health <= 0) {
            this.deathAnimation += deltaTime * 3;
            return;
        }
        
        // Movimiento a lo largo del camino
        this.moveAlongPath(deltaTime, path);
    }
    
    moveAlongPath(deltaTime, path) {
        if (this.pathIndex >= path.length - 1) {
            this.reachedEnd = true;
            return;
        }
        
        const currentPoint = path[this.pathIndex];
        const nextPoint = path[this.pathIndex + 1];
        
        // Calcular distancia y dirección
        const dx = nextPoint.x - currentPoint.x;
        const dy = nextPoint.y - currentPoint.y;
        const segmentLength = Math.sqrt(dx * dx + dy * dy);
        
        // Calcular velocidad actual (con slow)
        const currentSpeed = this.baseSpeed * this.slowMultiplier;
        const moveDistance = currentSpeed * deltaTime;
        
        // Avanzar en el segmento actual
        this.progress += moveDistance / segmentLength;
        
        if (this.progress >= 1) {
            // Pasar al siguiente segmento
            this.pathIndex++;
            this.progress = 0;
            
            if (this.pathIndex >= path.length - 1) {
                this.x = path[path.length - 1].x;
                this.y = path[path.length - 1].y;
                this.reachedEnd = true;
                return;
            }
        }
        
        // Interpolar posición
        const currentSeg = path[this.pathIndex];
        const nextSeg = path[this.pathIndex + 1];
        this.x = currentSeg.x + (nextSeg.x - currentSeg.x) * this.progress;
        this.y = currentSeg.y + (nextSeg.y - currentSeg.y) * this.progress + this.bobOffset;
    }
    
    takeDamage(damage) {
        // Aplicar armadura
        const finalDamage = Math.max(1, damage - this.armor);
        this.health -= finalDamage;
        this.flashTime = 0.2; // Flash rojo por daño
        
        // Efecto visual de daño
        this.createDamageNumber(finalDamage);
        
        if (this.health <= 0) {
            this.health = 0;
        }
    }
    
    applySlow(slowFactor, duration) {
        this.slowMultiplier = slowFactor;
        this.slowEndTime = Date.now() + duration;
    }
    
    createDamageNumber(damage) {
        // Esto se manejará en el sistema de efectos del juego principal
    }
    
    getHealthPercentage() {
        return this.health / this.maxHealth;
    }
    
    draw(ctx) {
        if (this.health <= 0 && this.deathAnimation > 1) return;
        
        ctx.save();
        
        // Efecto de muerte
        if (this.health <= 0) {
            ctx.globalAlpha = 1 - this.deathAnimation;
            ctx.translate(this.x, this.y);
            ctx.rotate(this.deathAnimation * Math.PI * 2);
            ctx.scale(1 + this.deathAnimation, 1 + this.deathAnimation);
            ctx.translate(-this.x, -this.y);
        }
        
        // Sombra
        ctx.shadowColor = 'rgba(0, 0, 0, 0.3)';
        ctx.shadowBlur = 3;
        ctx.shadowOffsetX = 1;
        ctx.shadowOffsetY = 1;
        
        // Cuerpo del enemigo
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
        
        // Color base con flash de daño
        let fillColor = this.color;
        if (this.flashTime > 0) {
            const flashIntensity = this.flashTime / 0.2;
            fillColor = this.interpolateColor(this.color, '#FFFFFF', flashIntensity);
        }
        
        // Efecto de slow (azul)
        if (this.slowMultiplier < 1) {
            fillColor = this.interpolateColor(fillColor, '#87CEEB', 0.5);
        }
        
        ctx.fillStyle = fillColor;
        ctx.fill();
        
        // Borde
        ctx.strokeStyle = '#000';
        ctx.lineWidth = 2;
        ctx.stroke();
        
        ctx.shadowColor = 'transparent';
        
        // Indicadores especiales
        if (this.armor > 0) {
            this.drawArmorIndicator(ctx);
        }
        
        if (this.type === 'fast') {
            this.drawSpeedLines(ctx);
        }
        
        // Barra de salud
        this.drawHealthBar(ctx);
        
        // Icono del enemigo
        ctx.font = `${this.size}px Arial`;
        ctx.textAlign = 'center';
        ctx.fillStyle = '#000';
        ctx.fillText(this.icon, this.x, this.y + this.size/3);
        
        // Efecto de slow visual
        if (this.slowMultiplier < 1) {
            this.drawSlowEffect(ctx);
        }
        
        ctx.restore();
    }
    
    drawHealthBar(ctx) {
        const barWidth = this.size * 2;
        const barHeight = 4;
        const barY = this.y - this.size - 8;
        
        // Fondo de la barra
        ctx.fillStyle = '#333';
        ctx.fillRect(this.x - barWidth/2, barY, barWidth, barHeight);
        
        // Barra de salud
        const healthWidth = barWidth * this.getHealthPercentage();
        const healthColor = this.getHealthColor();
        ctx.fillStyle = healthColor;
        ctx.fillRect(this.x - barWidth/2, barY, healthWidth, barHeight);
        
        // Borde de la barra
        ctx.strokeStyle = '#000';
        ctx.lineWidth = 1;
        ctx.strokeRect(this.x - barWidth/2, barY, barWidth, barHeight);
    }
    
    getHealthColor() {
        const healthPercent = this.getHealthPercentage();
        if (healthPercent > 0.6) return '#4CAF50';
        if (healthPercent > 0.3) return '#FF9800';
        return '#F44336';
    }
    
    drawArmorIndicator(ctx) {
        ctx.save();
        ctx.translate(this.x + this.size - 5, this.y - this.size + 5);
        
        // Escudo
        ctx.beginPath();
        ctx.arc(0, 0, 6, 0, Math.PI * 2);
        ctx.fillStyle = '#C0C0C0';
        ctx.fill();
        ctx.strokeStyle = '#808080';
        ctx.lineWidth = 1;
        ctx.stroke();
        
        // Número de armadura
        ctx.font = '8px Arial';
        ctx.textAlign = 'center';
        ctx.fillStyle = '#000';
        ctx.fillText(this.armor.toString(), 0, 2);
        
        ctx.restore();
    }
    
    drawSpeedLines(ctx) {
        ctx.save();
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.6)';
        ctx.lineWidth = 2;
        ctx.lineCap = 'round';
        
        // Líneas de velocidad detrás del enemigo
        for (let i = 0; i < 3; i++) {
            const offset = (i + 1) * 8;
            ctx.beginPath();
            ctx.moveTo(this.x - offset, this.y - 2 + i * 2);
            ctx.lineTo(this.x - offset - 10, this.y - 2 + i * 2);
            ctx.stroke();
        }
        
        ctx.restore();
    }
    
    drawSlowEffect(ctx) {
        ctx.save();
        
        // Partículas de hielo
        const particleCount = 6;
        for (let i = 0; i < particleCount; i++) {
            const angle = (Math.PI * 2 / particleCount) * i + this.animationTime;
            const radius = this.size + 8;
            const x = this.x + Math.cos(angle) * radius;
            const y = this.y + Math.sin(angle) * radius;
            
            ctx.beginPath();
            ctx.arc(x, y, 2, 0, Math.PI * 2);
            ctx.fillStyle = 'rgba(135, 206, 235, 0.8)';
            ctx.fill();
        }
        
        ctx.restore();
    }
    
    interpolateColor(color1, color2, factor) {
        // Convertir colores hex a RGB
        const hex1 = color1.replace('#', '');
        const hex2 = color2.replace('#', '');
        
        const r1 = parseInt(hex1.substr(0, 2), 16);
        const g1 = parseInt(hex1.substr(2, 2), 16);
        const b1 = parseInt(hex1.substr(4, 2), 16);
        
        const r2 = parseInt(hex2.substr(0, 2), 16);
        const g2 = parseInt(hex2.substr(2, 2), 16);
        const b2 = parseInt(hex2.substr(4, 2), 16);
        
        // Interpolar
        const r = Math.round(r1 + factor * (r2 - r1));
        const g = Math.round(g1 + factor * (g2 - g1));
        const b = Math.round(b1 + factor * (b2 - b1));
        
        return `rgb(${r}, ${g}, ${b})`;
    }
}

class Effect {
    constructor(x, y, type, value = null) {
        this.x = x;
        this.y = y;
        this.type = type;
        this.value = value;
        this.createdAt = Date.now();
        this.lifetime = this.getLifetime();
        this.opacity = 1;
        this.scale = 1;
        this.offsetY = 0;
    }
    
    getLifetime() {
        const lifetimes = {
            damage: 1000,
            gold: 1500,
            explosion: 500,
            freeze: 800
        };
        return lifetimes[this.type] || 1000;
    }
    
    update(deltaTime) {
        const elapsed = Date.now() - this.createdAt;
        const progress = elapsed / this.lifetime;
        
        switch (this.type) {
            case 'damage':
            case 'gold':
                this.offsetY = -progress * 30;
                this.opacity = 1 - progress;
                break;
            case 'explosion':
                this.scale = 1 + progress * 2;
                this.opacity = 1 - progress;
                break;
            case 'freeze':
                this.scale = 1 + Math.sin(progress * Math.PI * 4) * 0.2;
                this.opacity = 1 - progress;
                break;
        }
    }
    
    isExpired() {
        return Date.now() - this.createdAt > this.lifetime;
    }
    
    draw(ctx) {
        ctx.save();
        ctx.globalAlpha = this.opacity;
        ctx.translate(this.x, this.y + this.offsetY);
        ctx.scale(this.scale, this.scale);
        
        switch (this.type) {
            case 'damage':
                this.drawDamage(ctx);
                break;
            case 'gold':
                this.drawGold(ctx);
                break;
            case 'explosion':
                this.drawExplosion(ctx);
                break;
            case 'freeze':
                this.drawFreeze(ctx);
                break;
        }
        
        ctx.restore();
    }
    
    drawDamage(ctx) {
        ctx.font = 'bold 16px Arial';
        ctx.textAlign = 'center';
        ctx.fillStyle = '#FF4444';
        ctx.strokeStyle = '#000';
        ctx.lineWidth = 2;
        ctx.strokeText(`-${this.value}`, 0, 0);
        ctx.fillText(`-${this.value}`, 0, 0);
    }
    
    drawGold(ctx) {
        ctx.font = 'bold 14px Arial';
        ctx.textAlign = 'center';
        ctx.fillStyle = '#FFD700';
        ctx.strokeStyle = '#B8860B';
        ctx.lineWidth = 2;
        ctx.strokeText(this.value, 0, 0);
        ctx.fillText(this.value, 0, 0);
    }
    
    drawExplosion(ctx) {
        // Círculo de explosión
        ctx.beginPath();
        ctx.arc(0, 0, 20, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(255, 165, 0, 0.8)';
        ctx.fill();
        
        // Círculo interior
        ctx.beginPath();
        ctx.arc(0, 0, 15, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(255, 255, 0, 0.6)';
        ctx.fill();
        
        // Partículas
        for (let i = 0; i < 8; i++) {
            const angle = (Math.PI * 2 / 8) * i;
            const distance = 25 + Math.random() * 10;
            const x = Math.cos(angle) * distance;
            const y = Math.sin(angle) * distance;
            
            ctx.beginPath();
            ctx.arc(x, y, 3, 0, Math.PI * 2);
            ctx.fillStyle = 'rgba(255, 69, 0, 0.7)';
            ctx.fill();
        }
    }
    
    drawFreeze(ctx) {
        // Cristales de hielo
        const crystalCount = 6;
        for (let i = 0; i < crystalCount; i++) {
            const angle = (Math.PI * 2 / crystalCount) * i;
            const distance = 15;
            const x = Math.cos(angle) * distance;
            const y = Math.sin(angle) * distance;
            
            ctx.save();
            ctx.translate(x, y);
            ctx.rotate(angle);
            
            // Cristal
            ctx.beginPath();
            ctx.moveTo(6, 0);
            ctx.lineTo(0, -3);
            ctx.lineTo(-6, 0);
            ctx.lineTo(0, 3);
            ctx.closePath();
            ctx.fillStyle = 'rgba(173, 216, 230, 0.8)';
            ctx.fill();
            ctx.strokeStyle = 'rgba(0, 191, 255, 0.9)';
            ctx.lineWidth = 1;
            ctx.stroke();
            
            ctx.restore();
        }
    }
}
