const fs = require('node:fs')
const path = require('node:path')

const root = path.resolve(__dirname, '..')
const outDir = path.join(root, 'dist', 'netlify-preview')

fs.rmSync(outDir, { recursive: true, force: true })
fs.mkdirSync(path.join(outDir, 'src', 'preview'), { recursive: true })

const rootFiles = [
  'index.html',
  'UI统一预览.html',
  'preview-shell.css',
  'mobile-preview.css',
  'admin.html',
  'admin.css',
  'admin.js',
  'admin-review.js',
  ...fs.readdirSync(root).filter(name => name.endsWith('视觉预览.html')),
]

for (const name of rootFiles) {
  const src = path.join(root, name)
  if (fs.existsSync(src) && fs.statSync(src).isFile()) {
    fs.copyFileSync(src, path.join(outDir, name))
  }
}

fs.copyFileSync(
  path.join(root, 'src', 'preview', 'review.css'),
  path.join(outDir, 'src', 'preview', 'review.css'),
)

fs.cpSync(path.join(root, 'dist', 'h5'), path.join(outDir, 'dist', 'h5'), { recursive: true })

fs.writeFileSync(
  path.join(outDir, '_headers'),
  [
    '/*.html',
    '  Cache-Control: public, max-age=0, must-revalidate',
    '/dist/h5/index.html',
    '  Cache-Control: public, max-age=0, must-revalidate',
    '/dist/h5/js/*',
    '  Cache-Control: public, max-age=0, must-revalidate',
    '/dist/h5/css/*',
    '  Cache-Control: public, max-age=0, must-revalidate',
    '',
  ].join('\n'),
)

console.log(`Prepared Netlify static preview at ${outDir}`)
