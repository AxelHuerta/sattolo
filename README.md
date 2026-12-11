# Intercambio navideño · Sattolo

Página para organizar un amigo invisible. Escribes los nombres del grupo, se sortea el
reparto con el **algoritmo de Sattolo** y cada persona revela en privado a quién le regala.

El algoritmo genera siempre un ciclo único: nadie se saca a sí mismo y no se forman
subgrupos cerrados. El sorteo ocurre en el navegador y los nombres solo se guardan en
`localStorage`.

## Desarrollo

```bash
pnpm install
pnpm dev
```

## Compilar

```bash
pnpm build
pnpm preview
```

## Desplegar en GitHub Pages

El repositorio incluye el flujo de trabajo `.github/workflows/deploy.yml`, que compila el
sitio con pnpm y lo publica con las acciones oficiales de GitHub Pages.

1. Crea el repositorio en GitHub y sube el proyecto:

   ```bash
   git init -b main
   git add .
   git commit -m "Página de intercambio navideño con Sattolo"
   git remote add origin https://github.com/TU_USUARIO/sattolo.git
   git push -u origin main
   ```

2. En GitHub, entra en **Settings → Pages → Build and deployment** y elige
   **Source: GitHub Actions**.

3. El flujo se ejecuta en cada push a `main` (o manualmente desde **Actions**). La página
   queda en `https://TU_USUARIO.github.io/sattolo/`.

### Ruta base

`vite.config.ts` calcula la base automáticamente:

- En GitHub Actions usa `GITHUB_REPOSITORY` para publicar bajo `/<repositorio>/`, así que
  funciona aunque el repositorio se llame distinto.
- En un repositorio de usuario (`usuario.github.io`) y en local usa `/`.
- Con un dominio propio, fuerza la raíz con `BASE_PATH=/` al compilar:

  ```bash
  BASE_PATH=/ pnpm build
  ```

  Si usas dominio propio, añade también el archivo `public/CNAME` con tu dominio y
  descomenta la variable `BASE_PATH` en el paso «Construir el sitio» del flujo.

### Si tu rama principal no es `main`

Cambia `branches: [main]` en `.github/workflows/deploy.yml` por el nombre de tu rama.

## Estructura

- `src/lib/sattolo.ts` — algoritmo de Sattolo con aleatoriedad criptográfica.
- `src/app.tsx` — formulario, sorteo y revelado de resultados.
- `src/app.css` / `src/index.css` — estilos y tema claro/oscuro.
- `public/` — favicon, `.nojekyll`.
