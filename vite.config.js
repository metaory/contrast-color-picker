import { defineConfig } from 'vite'

export default defineConfig({
  base: '/contrast-color-picker/',
  build: {
    lib: {
      entry: 'lib/index.js',
      name: 'ContrastColorPicker',
      fileName: 'contrast-color-picker',
      formats: ['es']
    },
    rollupOptions: {
      input: {
        main: 'index.html'
      },
      output: {
        preserveModules: false
      }
    }
  }
})
