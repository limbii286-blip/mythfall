import fs from 'node:fs';
import path from 'node:path';
import { defineConfig, Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import { viteSingleFile } from 'vite-plugin-singlefile';

/**
 * Safari & some browsers block `<script type="module" crossorigin>` over `file://`.
 * Rewrites the final `dist/index.html` after vite-plugin-singlefile finishes so the
 * inlined IIFE script runs as a classic `<script>` right before `</body>`.
 */
function classicBodyScriptPlugin(): Plugin {
  return {
    name: 'mythfall-classic-body-script',
    apply: 'build',
    closeBundle() {
      const outPath = path.resolve(__dirname, 'dist/index.html');
      if (!fs.existsSync(outPath)) return;
      const html = fs.readFileSync(outPath, 'utf8');
      const scriptRegex = /<script\s+type="module"\s+crossorigin>([\s\S]*?)<\/script>/i;
      const match = html.match(scriptRegex);
      if (!match) return;
      const scriptCode = match[1].replace(/<\/script/gi, '<\\/script');
      const withoutHeadScript = html
        .replace(scriptRegex, '')
        .replace('<style rel="stylesheet" crossorigin>', '<style rel="stylesheet">');
      const updated = withoutHeadScript.replace(
        '</body>',
        () => `  <script>${scriptCode}</script>\n  </body>`
      );
      fs.writeFileSync(outPath, updated, 'utf8');
    },
  };
}

export default defineConfig({
  plugins: [react(), viteSingleFile(), classicBodyScriptPlugin()],
  base: './',
  build: {
    outDir: 'dist',
    assetsDir: 'assets',
    sourcemap: false,
    cssCodeSplit: false,
    assetsInlineLimit: 100_000_000,
    rollupOptions: {
      output: {
        format: 'iife',
        inlineDynamicImports: true,
      },
    },
  },
});
