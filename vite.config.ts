import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import {defineConfig, type Plugin} from 'vite';

/**
 * Ensures Tailwind CSS v4 gradient interpolation (`in oklab` / `in oklch`)
 * is compatible with Windows 7 browsers (Chrome 109, Edge 109, Firefox 115 ESR).
 */
function stripUnsupportedGradientColorSpace(css: string): string {
  return css.replace(
    /--tw-gradient-position\s*:\s*([^;}]+?)\s+in\s+(?:oklab|oklch|lab|lch)\b/gi,
    '--tw-gradient-position:$1',
  );
}

function win7CssCompatPlugin(): Plugin {
  return {
    name: 'win7-css-compat',
    enforce: 'post',
    transform(code, id) {
      if (!id.includes('.css') || id.includes('node_modules')) {
        return null;
      }
      const next = stripUnsupportedGradientColorSpace(code);
      if (next === code) return null;
      return {code: next, map: null};
    },
    generateBundle(_options, bundle) {
      for (const asset of Object.values(bundle)) {
        if (asset.type === 'asset' && asset.fileName.endsWith('.css') && typeof asset.source === 'string') {
          asset.source = stripUnsupportedGradientColorSpace(asset.source);
        }
      }
    },
  };
}

export default defineConfig(() => {
  return {
    plugins: [
      react(),
      tailwindcss(),
      win7CssCompatPlugin(),
      // Copies src/assets into dist/ so root-relative URLs like
      // "/src/assets/images/..." (e.g. generate_image output) still resolve
      // in production builds. Do not remove.
      {
        name: 'copy-unbundled-src-assets',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(__dirname, 'dist');
          const srcAssets = path.resolve(__dirname, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, {recursive: true, force: true});
          }
        },
      },
    ],
    css: {
      transformer: 'lightningcss' as const,
      lightningcss: {
        targets: {
          chrome: 87 << 16,
          edge: 88 << 16,
          firefox: 90 << 16,
          safari: 14 << 16,
        },
      },
    },
    build: {
      target: ['chrome90', 'edge90', 'firefox90', 'safari14'],
      cssTarget: ['chrome87', 'edge88', 'firefox90', 'safari14'],
    },
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
