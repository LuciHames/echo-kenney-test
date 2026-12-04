import { defineConfig } from 'vite';

// Chemins relatifs : le build fonctionne depuis n'importe quel sous-dossier.
export default defineConfig({
  base: './',
  build: { chunkSizeWarningLimit: 1600 },
});
