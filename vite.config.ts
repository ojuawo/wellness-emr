import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react-swc' // <-- Updated for SWC
import tailwindcss from '@tailwindcss/vite'

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
  ],
})