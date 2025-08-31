# 🏰 Tower Defense Multijugador

Un juego Tower Defense desarrollado en HTML5 Canvas con capacidades multijugador, desplegable en GitHub Pages.

## 🎮 Características

### 🏗️ Torres Disponibles
- **🏹 Torre de Flecha** (25💰): Daño directo a enemigos individuales
- **💣 Torre de Bomba** (50💰): Daño de área con explosiones
- **❄️ Torre de Hielo** (40💰): Ralentiza enemigos y hace daño

### 👹 Enemigos
- **Básico**: Enemigo estándar con vida y velocidad normales
- **Rápido**: Menor vida pero mayor velocidad
- **Tanque**: Mucha vida pero velocidad lenta
- **Blindado**: Armadura que reduce el daño recibido

### 🌐 Multijugador
- Chat en tiempo real
- Sincronización de acciones entre jugadores
- Modo offline cuando no hay conexión
- Sistema de reconexión automática

### 🎯 Características del Juego
- Sistema de oleadas progresivas
- Mejora de torres (hasta nivel 5)
- Efectos visuales y animaciones
- Interfaz responsive para móviles
- Estadísticas y puntuaciones
- Atajos de teclado
- Sistema de pausado automático

## 🚀 Cómo Jugar

1. **Conectar**: Ingresa tu nombre y presiona "Conectar" para unirte al multijugador
2. **Construir Torres**: Selecciona una torre y haz clic en el mapa para colocarla
3. **Iniciar Oleada**: Presiona "Iniciar Oleada" para que aparezcan los enemigos
4. **Defender**: Las torres atacarán automáticamente a los enemigos
5. **Mejorar**: Haz clic en una torre para ver opciones de mejora
6. **Ganar Oro**: Elimina enemigos para obtener oro y comprar más torres

## ⌨️ Controles

- **Espacio**: Pausar/Continuar
- **Enter**: Iniciar nueva oleada
- **1/2/3**: Seleccionar tipo de torre
- **R**: Reiniciar juego
- **Escape**: Cancelar selección

## 🛠️ Instalación y Deployment

### Para GitHub Pages:

1. Haz fork de este repositorio
2. Ve a Settings → Pages
3. Selecciona "Deploy from a branch"
4. Selecciona "main" branch y "/ (root)"
5. Guarda y espera unos minutos
6. Tu juego estará disponible en: `https://tu-usuario.github.io/td_web`

### Para desarrollo local:

```bash
# Clona el repositorio
git clone https://github.com/tu-usuario/td_web.git
cd td_web

# Abre con un servidor web local
python -m http.server 8000
# o
npx serve .

# Visita http://localhost:8000
```

## 🏗️ Estructura del Proyecto

```
td_web/
├── index.html          # Página principal
├── css/
│   └── style.css      # Estilos del juego
├── js/
│   ├── main.js        # Inicialización y configuración
│   ├── game.js        # Lógica principal del juego
│   ├── towers.js      # Sistema de torres y proyectiles
│   ├── enemies.js     # Sistema de enemigos y efectos
│   └── multiplayer.js # Sistema multijugador
└── README.md          # Este archivo
```

## 🔧 Configuración Multijugador

Por defecto, el juego funciona en modo local/offline. Para habilitar el multijugador real:

1. Configura un servidor WebSocket (recomendado: Heroku, Railway, o similar)
2. Actualiza la variable `serverUrl` en `js/multiplayer.js`
3. El juego automáticamente intentará conectarse al servidor

### Servidor WebSocket Simple (Node.js):

```javascript
const WebSocket = require('ws');
const wss = new WebSocket.Server({ port: process.env.PORT || 8080 });

const players = new Map();

wss.on('connection', (ws) => {
    ws.on('message', (data) => {
        const message = JSON.parse(data);
        // Retransmitir a todos los jugadores conectados
        wss.clients.forEach(client => {
            if (client !== ws && client.readyState === WebSocket.OPEN) {
                client.send(data);
            }
        });
    });
});
```

## 🎨 Personalización

### Agregar Nuevos Tipos de Torres:

1. Define la configuración en `game.js` → `getTowerConfig()`
2. Agrega el botón en `index.html`
3. Implementa el comportamiento específico en `towers.js`

### Agregar Nuevos Enemigos:

1. Modifica `enemies.js` → `configureByWave()`
2. Agrega nuevos tipos en el array `enemyTypes`
3. Define la configuración específica

### Modificar Dificultad:

1. Ajusta `waveConfig` en `game.js`
2. Modifica la función `endWave()` para cambiar la progresión

## 🐛 Debugging

El juego incluye herramientas de debugging accesibles desde la consola:

```javascript
// Agregar oro
debugGame.addGold(1000);

// Activar modo dios
debugGame.godMode();

// Ver estado del juego
debugGame.showInfo();

// Ver FPS actual
getFPS();
```

## 📱 Compatibilidad

- ✅ Chrome/Chromium
- ✅ Firefox
- ✅ Safari
- ✅ Edge
- ✅ Móviles (iOS/Android)
- ✅ Tablets

## 🤝 Contribuir

1. Haz fork del proyecto
2. Crea una rama para tu feature (`git checkout -b feature/AmazingFeature`)
3. Haz commit de tus cambios (`git commit -m 'Add some AmazingFeature'`)
4. Push a la rama (`git push origin feature/AmazingFeature`)
5. Abre un Pull Request

## 📄 Licencia

Este proyecto está bajo la Licencia MIT - ver el archivo [LICENSE](LICENSE) para detalles.

## 🎉 Créditos

- Desarrollado con HTML5 Canvas y JavaScript vanilla
- Emojis para iconografía
- Diseño responsive con CSS Grid/Flexbox
- WebSocket para multijugador en tiempo real

---

¡Disfruta defendiendo tu base! 🏰✨
