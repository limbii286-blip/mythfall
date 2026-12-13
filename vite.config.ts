import fs from 'node:fs';
import path from 'node:path';
import { defineConfig, Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import { viteSingleFile } from 'vite-plugin-singlefile';

/**
 * 1) In `vite dev`, serves `app.html` for `/`.
 * 2) In `vite build`, converts `dist/app.html` into a classic `file://`-safe IIFE bundle,
 *    writes `dist/index.html`, and copies it to root `index.html` for GitHub Pages.
 */
function mythfallPublishPlugin(): Plugin {
  return {
    name: 'mythfall-publish-plugin',
    configureServer(server) {
      server.middlewares.use((req, _res, next) => {
        if (req.url === '/' || req.url === '/index.html') {
          req.url = '/app.html';
        }
        next();
      });
    },
    closeBundle() {
      const builtAppPath = path.resolve(__dirname, 'dist/app.html');
      const distIndexPath = path.resolve(__dirname, 'dist/index.html');
      const rootIndexPath = path.resolve(__dirname, 'index.html');
      if (!fs.existsSync(builtAppPath)) return;

      const html = fs.readFileSync(builtAppPath, 'utf8');
      const scriptRegex = /<script\s+type="module"\s+crossorigin>([\s\S]*?)<\/script>/i;
      const match = html.match(scriptRegex);
      let finalHtml = html;
      if (match) {
        const scriptCode = match[1].replace(/<\/script/gi, '<\\/script');
        finalHtml = html
          .replace(scriptRegex, '')
          .replace('<style rel="stylesheet" crossorigin>', '<style rel="stylesheet">')
          .replace('</body>', () => `  <script>${scriptCode}</script>\n  </body>`);
      }

      fs.writeFileSync(distIndexPath, finalHtml, 'utf8');
      fs.writeFileSync(rootIndexPath, finalHtml, 'utf8');
      fs.unlinkSync(builtAppPath);
    },
  };
}

export default defineConfig({
  plugins: [react(), viteSingleFile(), mythfallPublishPlugin()],
  base: './',
  build: {
    outDir: 'dist',
    assetsDir: 'assets',
    sourcemap: false,
    cssCodeSplit: false,
    assetsInlineLimit: 100_000_000,
    rollupOptions: {
      input: path.resolve(__dirname, 'app.html'),
      output: {
        format: 'iife',
        inlineDynamicImports: true,
      },
    },
  },
});
