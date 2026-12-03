# Mythfall — Web Platform

Mythfall is built browser-first using standard WebGL (Three.js) and React.

## Characteristics
- **Zero special server headers required**: No `SharedArrayBuffer`, `COOP`, or `COEP` headers are needed.
- **Static hosting ready**: `npm run build` outputs a self-contained static bundle in `dist/` with relative asset paths (`base: './'`).
- **Any static host works**: GitHub Pages, Cloudflare Pages, Netlify, itch.io HTML5, or any Nginx/S3 bucket.

## Commands
```bash
npm install
npm run dev      # Local development server
npm run build    # Production bundle into dist/
npm run preview  # Preview dist/ locally
```
