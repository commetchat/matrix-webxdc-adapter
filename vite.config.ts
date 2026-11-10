import { defineConfig } from 'vite';
import solidPlugin from 'vite-plugin-solid';
import devtools from 'solid-devtools/vite';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  plugins: [devtools(), solidPlugin(),  VitePWA({
      srcDir: 'src',
      filename: 'worker.ts',
      strategies: 'injectManifest',
      injectRegister: 'auto',
      devOptions: {
        enabled: true,
        type: 'module',
      },
    }),],
  server: {
    port: 3000,
  },
  resolve: {
    dedupe: [
      "@material/web",
      "lit"
    ]
  },
  build: {
    target: 'esnext',
  },
});
