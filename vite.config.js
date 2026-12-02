import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Configuración de Vite.
// - base: './' permite publicar el build en GitHub Pages (rutas relativas).
// - proxy: todo lo que empiece por /api se envía a json-server (puerto 3001),
//   así el frontend no necesita saber en qué puerto corre la "base de datos".
// - watch.ignored: json-server ESCRIBE en db.json cada vez que se crea o paga
//   un pedido. Si Vite vigilara ese archivo, recargaría la página en medio
//   de la compra. Por eso lo ignoramos.
export default defineConfig({
  plugins: [react()],
  base: './',
  server: {
    port: 5173,
    proxy: {
      '/api': {
        target: 'http://localhost:3001',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api/, ''),
      },
    },
    watch: {
      ignored: ['**/db.json'],
    },
  },
});
