import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'

// Exposición explícita y limitada: solo estas dos variables públicas
// llegan al código cliente. Origen (en orden): entorno del proceso
// (inyectado por `aws amplifygen3 local run` al dev server) y archivos
// .env*. No se usa `envPrefix` ni se expone `process.env` completo.
const PUBLIC_BACKEND_ENV_KEYS = [
  'AMPLIFY_BACKEND_URL',
  'AMPLIFY_BACKEND_PUBLISHABLE_KEY',
] as const

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const fileEnv = loadEnv(mode, process.cwd(), '')
  const definedEnv = Object.fromEntries(
    PUBLIC_BACKEND_ENV_KEYS.map((key) => [
      `import.meta.env.${key}`,
      JSON.stringify(fileEnv[key] ?? process.env[key] ?? ''),
    ]),
  )
  return {
    plugins: [react(), tailwindcss()],
    define: definedEnv,
  }
})
