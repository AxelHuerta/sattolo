import preact from '@preact/preset-vite'
import { defineConfig } from 'vite'

/**
 * GitHub Pages publica los repositorios de proyecto en
 * https://usuario.github.io/repositorio/, así que los archivos deben
 * resolverse bajo /repositorio/. En GitHub Actions la variable
 * GITHUB_REPOSITORY contiene "usuario/repositorio", de modo que la base
 * se calcula sola. Los repositorios de usuario (usuario.github.io) y el
 * desarrollo local usan "/".
 *
 * Para un dominio propio (CNAME) puedes forzar la base con BASE_PATH=/.
 */
function pagesBase(): string {
  if (process.env.BASE_PATH) return process.env.BASE_PATH

  const [owner, repo] = (process.env.GITHUB_REPOSITORY ?? '').split('/')
  if (!owner || !repo) return '/'

  const isUserSite = repo.toLowerCase() === `${owner.toLowerCase()}.github.io`
  return isUserSite ? '/' : `/${repo}/`
}

// https://vite.dev/config/
export default defineConfig({
  base: pagesBase(),
  plugins: [preact()],
})
