class MultiplayerManager {
    constructor() {
        this.socket = null;
        this.isConnected = false;
        this.playerId = null;
        this.playerName = '';
        this.connectedPlayers = new Map();
        this.serverUrl = 'wss://your-websocket-server.herokuapp.com'; // Para producción
        this.reconnectAttempts = 0;
        this.maxReconnectAttempts = 5;
        this.reconnectDelay = 3000;
        
        this.setupEventListeners();
    }
    
    setupEventListeners() {
        const connectBtn = document.getElementById('connectBtn');
        const playerNameInput = document.getElementById('playerName');
        const chatInput = document.getElementById('chatInput');
        
        connectBtn.addEventListener('click', () => {
            if (this.isConnected) {
                this.disconnect();
            } else {
                const name = playerNameInput.value.trim();
                if (name) {
                    this.connect(name);
                } else {
                    this.addChatMessage('Sistema', 'Por favor ingresa un nombre', 'system-message');
                }
            }
        });
        
        chatInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter' && this.isConnected) {
                this.sendChatMessage(chatInput.value.trim());
                chatInput.value = '';
            }
        });
        
        playerNameInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                connectBtn.click();
            }
        });
    }
    
    connect(playerName) {
        this.playerName = playerName;
        
        try {
            // Para desarrollo local, usar WebSocket simple o modo offline
            if (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1') {
                this.simulateConnection();
                return;
            }
            
            // Para GitHub Pages, usar WebSocket público o modo offline
            this.socket = new WebSocket(this.serverUrl);
            
            this.socket.onopen = () => {
                this.onConnect();
                this.sendMessage({
                    type: 'join',
                    data: {
                        playerName: this.playerName
                    }
                });
            };
            
            this.socket.onmessage = (event) => {
                this.handleMessage(JSON.parse(event.data));
            };
            
            this.socket.onclose = () => {
                this.onDisconnect();
                this.attemptReconnect();
            };
            
            this.socket.onerror = (error) => {
                console.error('WebSocket error:', error);
                this.addChatMessage('Sistema', 'Error de conexión. Modo local activado.', 'system-message');
                this.simulateConnection();
            };
            
        } catch (error) {
            console.error('Connection error:', error);
            this.simulateConnection();
        }
    }
    
    simulateConnection() {
        // Modo offline/local para cuando no hay servidor disponible
        this.isConnected = true;
        this.playerId = 'local_' + Date.now();
        this.onConnect();
        this.addChatMessage('Sistema', 'Modo local activado. Jugando sin conexión.', 'system-message');
        
        // Simular otros jugadores ocasionalmente para testing
        if (Math.random() > 0.7) {
            setTimeout(() => {
                this.simulatePlayer('Bot_1');
            }, 2000);
        }
    }
    
    simulatePlayer(name) {
        const botId = 'bot_' + Date.now();
        this.connectedPlayers.set(botId, { name: name, isBot: true });
        this.updatePlayerCount();
        this.addChatMessage(name, '¡Hola! Soy un bot de prueba 🤖', '');
        
        // El bot hace acciones ocasionales
        setInterval(() => {
            if (Math.random() > 0.95 && this.isConnected) {
                const messages = [
                    '¡Buena estrategia!',
                    'Esta oleada está difícil',
                    '¿Alguien tiene oro extra?',
                    'Torre de hielo aquí funciona bien',
                    '¡Vamos equipo!'
                ];
                const randomMessage = messages[Math.floor(Math.random() * messages.length)];
                this.addChatMessage(name, randomMessage, '');
            }
        }, 15000);
    }
    
    disconnect() {
        if (this.socket) {
            this.socket.close();
        }
        this.onDisconnect();
    }
    
    onConnect() {
        this.isConnected = true;
        this.reconnectAttempts = 0;
        this.updateConnectionStatus(true);
        this.updateConnectButton();
        this.addChatMessage('Sistema', `Conectado como ${this.playerName}`, 'system-message');
    }
    
    onDisconnect() {
        this.isConnected = false;
        this.socket = null;
        this.connectedPlayers.clear();
        this.updateConnectionStatus(false);
        this.updateConnectButton();
        this.updatePlayerCount();
        this.addChatMessage('Sistema', 'Desconectado del servidor', 'system-message');
    }
    
    attemptReconnect() {
        if (this.reconnectAttempts < this.maxReconnectAttempts) {
            this.reconnectAttempts++;
            this.addChatMessage('Sistema', `Reintentando conexión... (${this.reconnectAttempts}/${this.maxReconnectAttempts})`, 'system-message');
            
            setTimeout(() => {
                this.connect(this.playerName);
            }, this.reconnectDelay);
        } else {
            this.addChatMessage('Sistema', 'No se pudo conectar. Modo local activado.', 'system-message');
            this.simulateConnection();
        }
    }
    
    sendMessage(message) {
        if (this.socket && this.socket.readyState === WebSocket.OPEN) {
            this.socket.send(JSON.stringify(message));
        }
    }
    
    sendChatMessage(text) {
        if (!text) return;
        
        if (this.isConnected) {
            this.sendMessage({
                type: 'chat',
                data: {
                    playerId: this.playerId,
                    playerName: this.playerName,
                    message: text
                }
            });
            
            // En modo local, mostrar el mensaje inmediatamente
            if (this.playerId.startsWith('local_')) {
                this.addChatMessage(this.playerName, text, '');
            }
        }
    }
    
    handleMessage(message) {
        switch (message.type) {
            case 'player_joined':
                this.handlePlayerJoined(message.data);
                break;
            case 'player_left':
                this.handlePlayerLeft(message.data);
                break;
            case 'chat':
                this.handleChatMessage(message.data);
                break;
            case 'tower_placed':
                this.handleTowerPlaced(message.data);
                break;
            case 'game_state':
                this.handleGameState(message.data);
                break;
            case 'wave_started':
                this.handleWaveStarted(message.data);
                break;
            case 'player_id':
                this.playerId = message.data.playerId;
                break;
            case 'players_list':
                this.updatePlayersList(message.data.players);
                break;
        }
    }
    
    handlePlayerJoined(data) {
        this.connectedPlayers.set(data.playerId, data);
        this.updatePlayerCount();
        this.addChatMessage('Sistema', `${data.playerName} se unió al juego`, 'system-message');
    }
    
    handlePlayerLeft(data) {
        const player = this.connectedPlayers.get(data.playerId);
        if (player) {
            this.connectedPlayers.delete(data.playerId);
            this.updatePlayerCount();
            this.addChatMessage('Sistema', `${player.playerName} dejó el juego`, 'system-message');
        }
    }
    
    handleChatMessage(data) {
        if (data.playerId !== this.playerId) {
            this.addChatMessage(data.playerName, data.message, '');
        }
    }
    
    handleTowerPlaced(data) {
        if (data.playerId !== this.playerId && window.game) {
            // Mostrar torre colocada por otro jugador con efecto visual
            this.showOtherPlayerAction(data.x, data.y, `${data.type} colocada por otro jugador`);
        }
    }
    
    handleGameState(data) {
        // Sincronizar estado del juego si es necesario
        if (window.game && data.playerId !== this.playerId) {
            // Aquí podrías sincronizar oleadas, etc.
        }
    }
    
    handleWaveStarted(data) {
        if (data.playerId !== this.playerId) {
            this.addChatMessage('Sistema', `${data.playerName} inició una oleada`, 'system-message');
        }
    }
    
    updatePlayersList(players) {
        this.connectedPlayers.clear();
        players.forEach(player => {
            this.connectedPlayers.set(player.playerId, player);
        });
        this.updatePlayerCount();
    }
    
    addChatMessage(playerName, message, className = '') {
        const chatMessages = document.getElementById('chatMessages');
        const messageElement = document.createElement('div');
        messageElement.className = `chat-message ${className}`;
        
        const timestamp = new Date().toLocaleTimeString('es-ES', { 
            hour: '2-digit', 
            minute: '2-digit' 
        });
        
        if (className === 'system-message') {
            messageElement.innerHTML = `<strong>[${timestamp}] ${message}</strong>`;
        } else {
            messageElement.innerHTML = `<strong>[${timestamp}] ${playerName}:</strong> ${message}`;
        }
        
        chatMessages.appendChild(messageElement);
        chatMessages.scrollTop = chatMessages.scrollHeight;
        
        // Limitar número de mensajes
        if (chatMessages.children.length > 50) {
            chatMessages.removeChild(chatMessages.firstChild);
        }
    }
    
    updateConnectionStatus(connected) {
        const status = document.getElementById('connectionStatus');
        if (connected) {
            status.textContent = '🟢 Conectado';
            status.className = 'connected';
        } else {
            status.textContent = '🔴 Desconectado';
            status.className = 'disconnected';
        }
    }
    
    updateConnectButton() {
        const connectBtn = document.getElementById('connectBtn');
        if (this.isConnected) {
            connectBtn.textContent = '🔌 Desconectar';
            connectBtn.style.background = '#f44336';
        } else {
            connectBtn.textContent = '🔗 Conectar';
            connectBtn.style.background = '#4CAF50';
        }
    }
    
    updatePlayerCount() {
        const count = this.connectedPlayers.size + (this.isConnected ? 1 : 0);
        document.getElementById('playerCount').textContent = count;
    }
    
    showOtherPlayerAction(x, y, text) {
        if (!window.game) return;
        
        // Crear efecto visual para acciones de otros jugadores
        const effect = document.createElement('div');
        effect.style.position = 'absolute';
        effect.style.left = x + 'px';
        effect.style.top = y + 'px';
        effect.style.color = '#00ff00';
        effect.style.fontWeight = 'bold';
        effect.style.pointerEvents = 'none';
        effect.style.zIndex = '1000';
        effect.textContent = text;
        effect.style.animation = 'fadeIn 0.5s ease, damageFloat 2s ease forwards';
        
        document.body.appendChild(effect);
        
        setTimeout(() => {
            document.body.removeChild(effect);
        }, 2000);
    }
    
    // Métodos públicos para el juego
    notifyTowerPlaced(x, y, type) {
        if (this.isConnected) {
            this.sendMessage({
                type: 'tower_placed',
                data: {
                    x: x,
                    y: y,
                    type: type,
                    playerId: this.playerId,
                    playerName: this.playerName
                }
            });
        }
    }
    
    notifyWaveStarted() {
        if (this.isConnected) {
            this.sendMessage({
                type: 'wave_started',
                data: {
                    playerId: this.playerId,
                    playerName: this.playerName,
                    wave: window.game ? window.game.wave : 1
                }
            });
        }
    }
    
    notifyGameState(gameData) {
        if (this.isConnected) {
            this.sendMessage({
                type: 'game_state',
                data: {
                    ...gameData,
                    playerId: this.playerId,
                    playerName: this.playerName
                }
            });
        }
    }
    
    // Getters
    isConnected() {
        return this.isConnected;
    }
    
    getPlayerId() {
        return this.playerId;
    }
    
    getPlayerName() {
        return this.playerName;
    }
    
    getConnectedPlayers() {
        return Array.from(this.connectedPlayers.values());
    }
}

// Instancia global del multiplayer
const multiplayer = new MultiplayerManager();
