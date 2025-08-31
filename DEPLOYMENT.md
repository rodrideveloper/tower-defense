# 🚀 Guía de Deployment en GitHub Pages

## Pasos rápidos para subir tu juego a GitHub Pages:

### 1. Subir a GitHub

```bash
# Inicializar repositorio Git
git init

# Agregar todos los archivos
git add .

# Hacer commit inicial
git commit -m "🎮 Initial commit: Tower Defense game"

# Agregar repositorio remoto (reemplaza con tu URL)
git remote add origin https://github.com/TU-USUARIO/td_web.git

# Subir a GitHub
git push -u origin main
```

### 2. Configurar GitHub Pages

1. Ve a tu repositorio en GitHub
2. Clic en **Settings** (⚙️)
3. Scroll hacia abajo hasta **Pages**
4. En **Source**, selecciona **"Deploy from a branch"**
5. En **Branch**, selecciona **"main"** y **"/ (root)"**
6. Clic en **Save**

### 3. ¡Listo! 🎉

Tu juego estará disponible en:
```
https://TU-USUARIO.github.io/td_web
```

El deployment puede tomar 5-10 minutos la primera vez.

---

## Personalización del URL

Si quieres un dominio personalizado:

1. En la configuración de Pages, agrega tu dominio en **Custom domain**
2. Crea un archivo `CNAME` en la raíz con tu dominio:
   ```
   echo "tugame.com" > CNAME
   git add CNAME
   git commit -m "Add custom domain"
   git push
   ```

---

## Actualizaciones

Para actualizar el juego:

```bash
# Hacer cambios en los archivos
# Luego:
git add .
git commit -m "🔄 Update: descripción de los cambios"
git push
```

Los cambios se reflejarán automáticamente en tu sitio web.

---

## Configuración del Multijugador (Opcional)

### Para habilitar multijugador real:

1. **Deploy del servidor WebSocket en Heroku:**
   
   ```bash
   # Crear nuevo directorio para el servidor
   mkdir td-server
   cd td-server
   
   # Copiar server.js
   cp ../server.js .
   
   # Crear package.json para el servidor
   cat > package.json << EOF
   {
     "name": "td-server",
     "version": "1.0.0",
     "description": "Tower Defense WebSocket Server",
     "main": "server.js",
     "scripts": {
       "start": "node server.js"
     },
     "dependencies": {
       "ws": "^8.0.0"
     },
     "engines": {
       "node": "18.x"
     }
   }
   EOF
   
   # Inicializar Git
   git init
   git add .
   git commit -m "Initial server commit"
   
   # Crear app en Heroku
   heroku create tu-td-server
   
   # Deploy
   git push heroku main
   ```

2. **Actualizar el cliente:**
   
   En `js/multiplayer.js`, cambia:
   ```javascript
   this.serverUrl = 'wss://tu-td-server.herokuapp.com';
   ```

3. **Actualizar y subir:**
   ```bash
   git add .
   git commit -m "🌐 Enable real multiplayer"
   git push
   ```

---

## Troubleshooting

### El juego no carga:
- Verifica que todos los archivos están en GitHub
- Revisa la consola del navegador (F12) para errores
- Asegúrate de que GitHub Pages esté habilitado

### Multijugador no funciona:
- El juego funciona en modo local por defecto
- Para multijugador real necesitas el servidor WebSocket
- Verifica la URL del servidor en `multiplayer.js`

### Problemas de performance:
- El juego está optimizado para navegadores modernos
- En móviles, el rendimiento puede variar según el dispositivo

---

## 🎮 ¡A Jugar!

Tu Tower Defense ya está listo para ser compartido con el mundo. 
¡Comparte el link con tus amigos y disfruten defendiendo juntos! 🏰✨
