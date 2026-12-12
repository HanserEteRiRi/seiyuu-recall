import { defineConfig } from 'vite'
import { cpSync, mkdirSync, readFileSync, copyFileSync } from 'node:fs'

// Only the merged, referenced assets belong in the portable application.
export default defineConfig({
  base: './',
  build: { copyPublicDir: false, target: 'es2022' },
  plugins: [{
    name: 'offline-assets', apply: 'build',
    writeBundle() {
      mkdirSync('dist/data', { recursive: true })
      for (const file of ['studio.png','mark.svg','data/catalog.json','data/profiles.json'])
        copyFileSync('public/' + file,'dist/' + file)
      const people = JSON.parse(readFileSync('public/data/catalog.json', 'utf8'))
      for (const { photo } of people) if (photo) cpSync('public/' + photo, 'dist/' + photo)
    }
  }]
})
