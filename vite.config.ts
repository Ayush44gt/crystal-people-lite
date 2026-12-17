/// <reference types="vitest/config" />
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'
import { devApi } from './tooling/vite-dev-api.ts'

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  // Expose server-only variables (GEMINI_API_KEY, …) to the local /api functions.
  // Only VITE_-prefixed variables ever reach the browser bundle.
  for (const [key, value] of Object.entries(loadEnv(mode, process.cwd(), ''))) {
    process.env[key] ??= value
  }

  return {
    plugins: [react(), tailwindcss(), devApi()],
    build: {
      rolldownOptions: {
        output: {
          // Long-lived vendor chunks cache independently of app code.
          codeSplitting: {
            groups: [
              { name: 'vendor-react', test: /node_modules[\\/](react|react-dom|scheduler|react-router)[\\/]/ },
              { name: 'vendor-supabase', test: /node_modules[\\/]@supabase[\\/]/ },
              { name: 'vendor-charts', test: /node_modules[\\/](recharts|d3-[a-z]+|victory-vendor|@reduxjs|react-redux|redux|reselect|immer|es-toolkit|decimal\.js-light)[\\/]/ },
            ],
          },
        },
      },
    },
    test: {
      include: ['tests/**/*.test.ts'],
    },
  }
})
