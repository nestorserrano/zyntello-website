import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    // Solo en local (`npm run dev` o `vite preview` con `--mode development`): el chat de Alma pregunta a team.zyntello.com por aquí, porque su CORS
    // admite solo zyntello.com. En producción el navegador llama directo (ver WhatsAppChat.jsx).
    proxy: {
      '/team-api': { target: 'https://team.zyntello.com', changeOrigin: true, rewrite: (p) => p.replace(/^\/team-api/, '') },
    },
  },
})
