import { defineConfig } from 'vite';
import { fileURLToPath, URL } from 'node:url';

export default defineConfig({
    // For GitHub Pages: set base to '/repository-name/'
    // For local/other hosting: use './'
    base: process.env.NODE_ENV === 'production' ? '/Cronify/' : './',

    build: {
        outDir: 'dist',
        emptyOutDir: true,

        // Single entry point - no multi-page setup needed
        rollupOptions: {
            input: {
                main: fileURLToPath(new URL('./index.html', import.meta.url))
            },
        },

        // Optimize for production
        minify: 'esbuild', // Use esbuild (default, faster than terser)
        sourcemap: false,
    },

    // Dev server configuration
    server: {
        port: 5173,
        open: true,
    },

    // Preview server (for testing production builds)
    preview: {
        port: 4173,
    },
});
