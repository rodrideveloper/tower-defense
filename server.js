// Servidor WebSocket simple para multijugador
// Para deployar en Heroku, Railway, o similar

const WebSocket = require('ws');
const http = require('http');

const PORT = process.env.PORT || 8080;

// Crear servidor HTTP
const server = http.createServer((req, res) => {
    res.writeHead(200, { 'Content-Type': 'text/plain' });
    res.end('Tower Defense WebSocket Server Running\n');
});

// Crear servidor WebSocket
const wss = new WebSocket.Server({ server });

// Map para almacenar jugadores conectados
const players = new Map();
const gameRooms = new Map();

console.log(`🚀 Starting Tower Defense WebSocket Server on port ${PORT}`);

wss.on('connection', (ws, req) => {
    console.log('🔗 New connection from:', req.connection.remoteAddress);
    
    // Generar ID único para el jugador
    const playerId = generatePlayerId();
    ws.playerId = playerId;
    
    // Manejar mensajes del cliente
    ws.on('message', (data) => {
        try {
            const message = JSON.parse(data);
            handleMessage(ws, message);
        } catch (error) {
            console.error('❌ Error parsing message:', error);
        }
    });
    
    // Manejar desconexión
    ws.on('close', () => {
        console.log('📡 Player disconnected:', playerId);
        handlePlayerDisconnect(ws);
    });
    
    // Manejar errores
    ws.on('error', (error) => {
        console.error('❌ WebSocket error:', error);
    });
    
    // Enviar ID del jugador
    sendToClient(ws, {
        type: 'player_id',
        data: { playerId: playerId }
    });
});

function handleMessage(ws, message) {
    const { type, data } = message;
    
    switch (type) {
        case 'join':
            handlePlayerJoin(ws, data);
            break;
        case 'chat':
            handleChatMessage(ws, data);
            break;
        case 'tower_placed':
            handleTowerPlaced(ws, data);
            break;
        case 'wave_started':
            handleWaveStarted(ws, data);
            break;
        case 'game_state':
            handleGameState(ws, data);
            break;
        default:
            console.log('🤷 Unknown message type:', type);
    }
}

function handlePlayerJoin(ws, data) {
    const playerInfo = {
        playerId: ws.playerId,
        playerName: data.playerName,
        joinedAt: new Date(),
        ws: ws
    };
    
    players.set(ws.playerId, playerInfo);
    
    // Notificar a otros jugadores
    broadcast({
        type: 'player_joined',
        data: {
            playerId: ws.playerId,
            playerName: data.playerName
        }
    }, ws);
    
    // Enviar lista de jugadores al nuevo jugador
    const playersList = Array.from(players.values()).map(p => ({
        playerId: p.playerId,
        playerName: p.playerName
    }));
    
    sendToClient(ws, {
        type: 'players_list',
        data: { players: playersList }
    });
    
    console.log(`👤 ${data.playerName} joined (${ws.playerId})`);
}

function handlePlayerDisconnect(ws) {
    const player = players.get(ws.playerId);
    if (player) {
        players.delete(ws.playerId);
        
        // Notificar a otros jugadores
        broadcast({
            type: 'player_left',
            data: {
                playerId: ws.playerId,
                playerName: player.playerName
            }
        }, ws);
    }
}

function handleChatMessage(ws, data) {
    const player = players.get(ws.playerId);
    if (player) {
        // Retransmitir mensaje a todos los jugadores
        broadcast({
            type: 'chat',
            data: data
        });
        
        console.log(`💬 ${data.playerName}: ${data.message}`);
    }
}

function handleTowerPlaced(ws, data) {
    // Retransmitir a otros jugadores
    broadcast({
        type: 'tower_placed',
        data: data
    }, ws);
    
    console.log(`🏗️ ${data.playerName} placed ${data.type} tower`);
}

function handleWaveStarted(ws, data) {
    // Retransmitir a otros jugadores
    broadcast({
        type: 'wave_started',
        data: data
    }, ws);
    
    console.log(`🌊 ${data.playerName} started wave ${data.wave}`);
}

function handleGameState(ws, data) {
    // Retransmitir estado del juego a otros jugadores
    broadcast({
        type: 'game_state',
        data: data
    }, ws);
}

function broadcast(message, excludeWs = null) {
    const messageStr = JSON.stringify(message);
    
    wss.clients.forEach(client => {
        if (client !== excludeWs && 
            client.readyState === WebSocket.OPEN && 
            players.has(client.playerId)) {
            client.send(messageStr);
        }
    });
}

function sendToClient(ws, message) {
    if (ws.readyState === WebSocket.OPEN) {
        ws.send(JSON.stringify(message));
    }
}

function generatePlayerId() {
    return 'player_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
}

// Iniciar servidor
server.listen(PORT, () => {
    console.log(`✅ Tower Defense Server listening on port ${PORT}`);
    console.log(`🌐 WebSocket endpoint: ws://localhost:${PORT}`);
});

// Limpiar conexiones cerradas cada 30 segundos
setInterval(() => {
    const disconnectedPlayers = [];
    
    players.forEach((player, playerId) => {
        if (player.ws.readyState !== WebSocket.OPEN) {
            disconnectedPlayers.push(playerId);
        }
    });
    
    disconnectedPlayers.forEach(playerId => {
        console.log(`🧹 Cleaning up disconnected player: ${playerId}`);
        players.delete(playerId);
    });
    
    console.log(`👥 Active players: ${players.size}`);
}, 30000);

// Manejar señales de cierre
process.on('SIGTERM', () => {
    console.log('📴 Server shutting down...');
    wss.close(() => {
        process.exit(0);
    });
});

process.on('SIGINT', () => {
    console.log('📴 Server shutting down...');
    wss.close(() => {
        process.exit(0);
    });
});
