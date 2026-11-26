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
  build: {
    rolldownOptions: {
      output: {
        // Big libraries that rarely change get their own files, so the browser
        // can cache them. Pages are split separately (React.lazy in App.jsx).
        codeSplitting: {
          groups: [
            { name: 'ethers', test: /node_modules[\\/](ethers|@noble|@adraffy)[\\/]/ },
            { name: 'react', test: /node_modules[\\/](react|react-dom|scheduler)[\\/]/ },
          ],
        },
      },
    },
  },
})
