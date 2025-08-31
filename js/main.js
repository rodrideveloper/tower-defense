// Inicialización del juego
let game;

// Función principal de inicialización
function initGame() {
    console.log('🎮 Inicializando Tower Defense...');
    
    // Crear instancia del juego
    game = new Game();
    
    // Hacer disponible globalmente para debugging
    window.game = game;
    window.multiplayer = multiplayer;
    
    // Inicializar chat con mensaje de bienvenida
    setTimeout(() => {
        multiplayer.addChatMessage('Sistema', '¡Bienvenido al Tower Defense Multijugador!', 'system-message');
        multiplayer.addChatMessage('Sistema', 'Usa las torres para defender tu base:', 'system-message');
        multiplayer.addChatMessage('Sistema', '🏹 Flecha - Daño directo', 'system-message');
        multiplayer.addChatMessage('Sistema', '💣 Bomba - Daño de área', 'system-message');
        multiplayer.addChatMessage('Sistema', '❄️ Hielo - Ralentiza enemigos', 'system-message');
    }, 500);
    
    // Iniciar el loop del juego
    game.start();
    
    console.log('✅ Juego iniciado correctamente');
}

// Funciones de utilidad para debugging (disponibles en consola)
window.debugGame = {
    addGold: (amount) => {
        if (game) {
            game.gold += amount;
            game.updateUI();
            console.log(`💰 Agregado ${amount} oro. Total: ${game.gold}`);
        }
    },
    
    setHealth: (health) => {
        if (game) {
            game.health = health;
            game.updateUI();
            console.log(`❤️ Vida establecida en: ${health}`);
        }
    },
    
    setWave: (wave) => {
        if (game) {
            game.wave = wave;
            game.updateUI();
            console.log(`🌊 Oleada establecida en: ${wave}`);
        }
    },
    
    spawnEnemy: () => {
        if (game) {
            game.spawnEnemy();
            console.log('👹 Enemigo generado');
        }
    },
    
    clearEnemies: () => {
        if (game) {
            game.enemies = [];
            console.log('🧹 Enemigos eliminados');
        }
    },
    
    godMode: () => {
        if (game) {
            game.gold = 9999;
            game.health = 9999;
            game.updateUI();
            console.log('🚀 Modo Dios activado');
        }
    },
    
    showInfo: () => {
        if (game) {
            console.log('📊 Estado del juego:', {
                oro: game.gold,
                vida: game.health,
                oleada: game.wave,
                torres: game.towers.length,
                enemigos: game.enemies.length,
                proyectiles: game.projectiles.length,
                pausado: game.isPaused,
                gameOver: game.isGameOver
            });
        }
    }
};

// Manejo de errores globales
window.addEventListener('error', (event) => {
    console.error('❌ Error en el juego:', event.error);
    
    // Mostrar mensaje de error al usuario
    if (multiplayer) {
        multiplayer.addChatMessage('Sistema', 'Se produjo un error. Revisa la consola.', 'system-message');
    }
});

// Manejo de visibilidad de la página (pausar cuando no esté visible)
document.addEventListener('visibilitychange', () => {
    if (game && !game.isGameOver) {
        if (document.hidden) {
            // Página oculta - pausar automáticamente
            if (!game.isPaused) {
                game.togglePause();
                console.log('⏸️ Juego pausado automáticamente (página oculta)');
            }
        }
        // No despausar automáticamente para evitar confusion
    }
});

// Funciones auxiliares para el UI
function updateTowerAffordability() {
    if (!game) return;
    
    document.querySelectorAll('.tower-btn').forEach(btn => {
        const cost = parseInt(btn.dataset.cost);
        const affordable = game.gold >= cost;
        
        btn.disabled = !affordable || game.isGameOver;
        btn.classList.toggle('affordable', affordable && !game.isGameOver);
    });
}

// Atajos de teclado
document.addEventListener('keydown', (e) => {
    if (!game) return;
    
    // Solo procesar si no estamos escribiendo en un input
    if (document.activeElement.tagName !== 'INPUT') {
        switch (e.key.toLowerCase()) {
            case ' ':
                e.preventDefault();
                game.togglePause();
                break;
            case 'r':
                e.preventDefault();
                if (confirm('¿Estás seguro de que quieres reiniciar el juego?')) {
                    game.resetGame();
                }
                break;
            case 'enter':
                e.preventDefault();
                if (!game.waveInProgress && !game.isGameOver) {
                    game.startWave();
                }
                break;
            case '1':
                e.preventDefault();
                document.getElementById('arrowTower').click();
                break;
            case '2':
                e.preventDefault();
                document.getElementById('bombTower').click();
                break;
            case '3':
                e.preventDefault();
                document.getElementById('iceTower').click();
                break;
            case 'escape':
                e.preventDefault();
                game.deselectTower();
                break;
        }
    }
});

// Función para ajustar el tamaño del canvas responsivamente
function resizeCanvas() {
    if (!game) return;
    
    const container = document.getElementById('gameArea');
    const canvas = document.getElementById('gameCanvas');
    
    if (window.innerWidth <= 900) {
        // Móvil/tablet
        const maxWidth = container.clientWidth - 40;
        const maxHeight = container.clientHeight - 40;
        const aspectRatio = 800 / 600;
        
        let newWidth = maxWidth;
        let newHeight = newWidth / aspectRatio;
        
        if (newHeight > maxHeight) {
            newHeight = maxHeight;
            newWidth = newHeight * aspectRatio;
        }
        
        canvas.style.width = newWidth + 'px';
        canvas.style.height = newHeight + 'px';
    } else {
        // Desktop
        canvas.style.width = '800px';
        canvas.style.height = '600px';
    }
}

// Listener para cambios de tamaño de ventana
window.addEventListener('resize', resizeCanvas);

// Performance monitoring
let lastFrameTime = 0;
let frameCount = 0;
let fps = 60;

function measurePerformance() {
    frameCount++;
    const now = performance.now();
    
    if (now - lastFrameTime >= 1000) {
        fps = Math.round((frameCount * 1000) / (now - lastFrameTime));
        frameCount = 0;
        lastFrameTime = now;
        
        // Mostrar warning si FPS es muy bajo
        if (fps < 30 && frameCount > 60) {
            console.warn(`⚠️ FPS bajo detectado: ${fps}`);
        }
    }
    
    requestAnimationFrame(measurePerformance);
}

// Obtener FPS actual (para debugging)
window.getFPS = () => fps;

// Función para compartir puntuación (para redes sociales)
function shareScore() {
    if (!game) return;
    
    const score = game.wave;
    const text = `¡Llegué a la oleada ${score} en Tower Defense! 🏰🎮`;
    
    if (navigator.share) {
        navigator.share({
            title: 'Tower Defense Score',
            text: text,
            url: window.location.href
        });
    } else {
        // Fallback para navegadores sin Web Share API
        navigator.clipboard.writeText(text + ' ' + window.location.href).then(() => {
            multiplayer.addChatMessage('Sistema', 'Puntuación copiada al portapapeles', 'system-message');
        });
    }
}

// Función para guardar configuraciones locales
function saveGameSettings() {
    const settings = {
        playerName: document.getElementById('playerName').value,
        lastPlayed: Date.now()
    };
    
    localStorage.setItem('tdGameSettings', JSON.stringify(settings));
}

// Función para cargar configuraciones locales
function loadGameSettings() {
    try {
        const settings = JSON.parse(localStorage.getItem('tdGameSettings'));
        if (settings && settings.playerName) {
            document.getElementById('playerName').value = settings.playerName;
        }
    } catch (error) {
        console.log('No hay configuraciones guardadas');
    }
}

// Estadísticas del juego
class GameStats {
    constructor() {
        this.reset();
    }
    
    reset() {
        this.startTime = Date.now();
        this.towersBuilt = 0;
        this.enemiesKilled = 0;
        this.goldSpent = 0;
        this.maxWave = 1;
        this.bestScore = this.getBestScore();
    }
    
    getBestScore() {
        return parseInt(localStorage.getItem('tdBestScore') || '0');
    }
    
    setBestScore(score) {
        if (score > this.bestScore) {
            this.bestScore = score;
            localStorage.setItem('tdBestScore', score.toString());
            return true; // New record
        }
        return false;
    }
    
    getPlayTime() {
        return Math.floor((Date.now() - this.startTime) / 1000);
    }
    
    getStatsDisplay() {
        return {
            'Tiempo de juego': this.getPlayTime() + 's',
            'Torres construidas': this.towersBuilt,
            'Enemigos eliminados': this.enemiesKilled,
            'Oro gastado': this.goldSpent,
            'Mejor oleada': this.bestScore
        };
    }
}

// Instancia global de estadísticas
const gameStats = new GameStats();
window.gameStats = gameStats;

// Inicializar cuando la página esté cargada
document.addEventListener('DOMContentLoaded', () => {
    console.log('📄 DOM cargado, inicializando juego...');
    
    // Cargar configuraciones
    loadGameSettings();
    
    // Ajustar canvas inicial
    setTimeout(resizeCanvas, 100);
    
    // Iniciar monitoring de performance
    measurePerformance();
    
    // Guardar configuraciones al cambiar el nombre
    document.getElementById('playerName').addEventListener('change', saveGameSettings);
    
    // Inicializar el juego
    initGame();
    
    // Mostrar controles en el chat
    setTimeout(() => {
        multiplayer.addChatMessage('Sistema', '⌨️ Atajos: Espacio=Pausar, Enter=Oleada, 1/2/3=Torres, R=Reiniciar', 'system-message');
    }, 2000);
});

console.log('🚀 Torre Defense - Carga completada');
