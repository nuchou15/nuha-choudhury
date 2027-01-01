import { defineConfig } from 'vite';
import { svelte } from '@sveltejs/vite-plugin-svelte';

// base './' makes the built site work on GitHub Pages under any repo name
export default defineConfig({ base: './', plugins: [svelte()] });
