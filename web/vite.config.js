import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  // Tailwind CSS v4: the theme/tokens live in src/index.css (no tailwind.config file).
  plugins: [react(), tailwindcss()],
  server: {
    // Let the dev server read ../shared/ (deployment file + mock data, outside web/).
    fs: { allow: ['..'] },
  },
})
