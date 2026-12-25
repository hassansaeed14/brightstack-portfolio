import { readdirSync, readFileSync } from 'node:fs'
import { resolve, sep } from 'node:path'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import postcss from 'postcss'
import tailwindcss from 'tailwindcss'
import tailwindcssV4 from '@tailwindcss/vite'

const root = import.meta.dirname

// Wraps plugins so their transform hook only runs on files inside home/.
function homeOnly(plugins) {
  const dir = resolve(root, 'home')
  const inHome = id => resolve(id.split('?')[0]).startsWith(dir + sep)
  return plugins.map(p => {
    if (!p.transform) return p
    const t = typeof p.transform === 'function' ? { handler: p.transform } : p.transform
    return { ...p, transform: { ...t, handler(code, id, ...rest) { return inHome(id) ? t.handler.call(this, code, id, ...rest) : undefined } } }
  })
}

// Every top-level page plus project folders that have their own index.html.
const pages = [
  ...readdirSync(root).filter(f => f.endsWith('.html')),
  'chai-khana/index.html',
  'ledger-pro/index.html',
  'tably/index.html',
  'mirrora/index.html',
]

export default defineConfig({
  // Relative URLs so the build works under /brightstack-portfolio/ on GitHub Pages.
  base: './',
  plugins: [
    react(),
    {
      // The BrightStack guide with the site-wide search (site/mascot.js), goes on every page.
      name: 'stacky-on-every-page',
      transformIndexHtml: {
        order: 'pre',
        handler(html) {
          // Pages that opt out with <body data-no-guide> (Tably's customer menu and kitchen
          // screen, where the popup would cover the cart and tickets) don't get it.
          if (html.includes('site/mascot.js') || html.includes('data-no-guide')) return html
          return html.replace('</body>', '  <script type="module" src="/site/mascot.js"></script>\n</body>')
        },
      },
    },
    // Tailwind 4 for the home page only. Its transform is limited to CSS under home/, so Chai Khana's
    // Tailwind 3 CSS is left alone, and home/index.css limits class scanning to home/ with source("./").
    ...homeOnly(tailwindcssV4()),
    {
      // sitemap.xml isn't referenced by any page, so Vite wouldn't emit it on its own.
      name: 'copy-sitemap',
      generateBundle() {
        this.emitFile({ type: 'asset', fileName: 'sitemap.xml', source: readFileSync(resolve(root, 'sitemap.xml')) })
      },
    },
    {
      // Chai Khana's Tailwind CSS, compiled at build time. Only chai-khana/tailwind.css goes through
      // Tailwind, so no other page's CSS is affected.
      name: 'chai-khana-tailwind',
      enforce: 'pre',
      async transform(code, id) {
        if (!/[\\/]chai-khana[\\/]tailwind\.css$/.test(id.split('?')[0])) return
        this.addWatchFile(resolve(root, 'chai-khana/index.html'))
        const config = resolve(root, 'chai-khana/tailwind.config.js')
        const result = await postcss([tailwindcss({ config })]).process(code, { from: id, map: false })
        return { code: result.css, map: null }
      },
    },
  ],
  input: Object.fromEntries(pages.map(p => [p.replace(/\.html$/, ''), resolve(root, p)])),
  build: {
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            // Give three.js its own chunk. Without this, the bundler's small runtime helpers
            // land inside the three.js chunk and every page that needs them downloads three.js too.
            { name: 'three', test: /node_modules[\\/]three[\\/]/ },
          ],
        },
      },
    },
  },
})
