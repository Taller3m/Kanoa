// Arma la carpeta sitio/ que se publica en Azure Static Web Apps:
//   sitio/index.html        portada con todos los prototipos (se genera sola a partir de Prototipos/*.dc.html)
//   sitio/prototipos/...     los HTML de Prototipos/ con sus scripts, assets/ y diagramas/
//   sitio/juegos/...         el build de prototipo-juegos (correr antes `npm run build` en esa carpeta)
// Uso: node despliegue/armar-sitio.mjs   (desde la raíz del repo; funciona igual en Windows y en el pipeline)
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const origen = path.join(raiz, 'Prototipos')
const destino = path.join(raiz, 'sitio')
const juegosDist = path.join(raiz, 'prototipo-juegos', 'dist')

fs.rmSync(destino, { recursive: true, force: true })
fs.mkdirSync(path.join(destino, 'prototipos'), { recursive: true })

// Solo lo que los HTML necesitan: los .docx, .xlsx, uploads/ y scraps/ se quedan en el repo.
const archivos = fs.readdirSync(origen).filter(f => /\.(html|js)$/i.test(f))
for (const f of archivos) fs.copyFileSync(path.join(origen, f), path.join(destino, 'prototipos', f))
for (const carpeta of ['assets', 'diagramas'])
  fs.cpSync(path.join(origen, carpeta), path.join(destino, 'prototipos', carpeta), { recursive: true })

if (!fs.existsSync(path.join(juegosDist, 'index.html')))
  throw new Error('Falta prototipo-juegos/dist: corre `npm run build` en prototipo-juegos primero.')
fs.cpSync(juegosDist, path.join(destino, 'juegos'), { recursive: true })

for (const f of ['staticwebapp.config.json', 'robots.txt']) fs.copyFileSync(path.join(raiz, 'despliegue', f), path.join(destino, f))

// Agrupa las versiones de un mismo prototipo: "Admin Contenido Comunicador v8 Juegos" → familia
// "Admin Contenido Comunicador", versión 8. Sin "vN" cuenta como versión 1.
const familias = new Map()
for (const f of archivos.filter(f => f.endsWith('.dc.html'))) {
  const nombre = f.replace(/\.dc\.html$/, '')
  const m = nombre.match(/^(.*?)\s+v(\d+)\b\s*(.*)$/i)
  const familia = m ? m[1] : nombre
  const version = m ? Number(m[2]) : 1
  const detalle = m ? m[3] : ''
  const mtime = fs.statSync(path.join(origen, f)).mtimeMs
  if (!familias.has(familia)) familias.set(familia, [])
  familias.get(familia).push({ archivo: f, version, detalle, mtime })
}

const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;')
const url = f => 'prototipos/' + encodeURIComponent(f)
const fecha = ms => new Date(ms).toLocaleDateString('es-CO', { day: 'numeric', month: 'short', year: 'numeric' })

const grupos = [...familias.entries()]
  .map(([familia, vs]) => ({ familia, vs: vs.sort((a, b) => b.version - a.version || b.mtime - a.mtime) }))
  .sort((a, b) => b.vs[0].mtime - a.vs[0].mtime)

const tarjeta = ({ familia, vs }) => {
  const [ultima, ...anteriores] = vs
  const titulo = familia + (ultima.detalle ? ' · ' + ultima.detalle : '')
  const previas = anteriores.length
    ? `<details><summary>${anteriores.length} versión${anteriores.length > 1 ? 'es' : ''} anterior${anteriores.length > 1 ? 'es' : ''}</summary><ul>${anteriores
        .map(v => `<li><a href="${url(v.archivo)}">v${v.version}${v.detalle ? ' ' + esc(v.detalle) : ''}</a></li>`).join('')}</ul></details>`
    : ''
  return `<article class="card"><a class="main" href="${url(ultima.archivo)}"><span class="tag">v${ultima.version}</span><h3>${esc(titulo)}</h3><p>Actualizado ${fecha(ultima.mtime)}</p></a>${previas}</article>`
}

const plantilla = fs.readFileSync(path.join(raiz, 'despliegue', 'inicio.html'), 'utf8')
fs.writeFileSync(path.join(destino, 'index.html'), plantilla
  .replace('<!--TARJETAS-->', grupos.map(tarjeta).join('\n'))
  .replace('<!--FECHA-->', new Date().toLocaleString('es-CO', { dateStyle: 'long', timeStyle: 'short', timeZone: 'America/Bogota' })))

console.log(`sitio/ listo: ${archivos.length} archivos de Prototipos, ${grupos.length} prototipos en la portada, juegos incluido.`)
