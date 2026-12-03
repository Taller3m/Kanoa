import { ilustracionDe } from './ilustraciones'
import type { CuentoPagina } from './types'
import './pv.css'

/** Lado mayor con el que se guarda la imagen subida: alcanza para el marco 16:9 en pantallas grandes y mantiene liviano el borrador. */
const LADO_MAX = 1600
/** Por debajo de esto la imagen se puede ver borrosa en el marco (se avisa, no se bloquea). */
export const MIN_W = 960
export const MIN_H = 540

export interface ImagenLeida { src: string; w: number; h: number }

/** Lee la imagen y la reduce a un lado máximo de 1600 px. Devuelve también las medidas originales para el aviso de baja resolución. */
export const leerImagen = (f: File) => new Promise<ImagenLeida>((res, rej) => {
  const url = URL.createObjectURL(f)
  const im = new Image()
  im.onload = () => {
    const w = im.naturalWidth, h = im.naturalHeight
    const k = Math.min(1, LADO_MAX / Math.max(w, h))
    const c = document.createElement('canvas')
    c.width = Math.max(1, Math.round(w * k)); c.height = Math.max(1, Math.round(h * k))
    c.getContext('2d')?.drawImage(im, 0, 0, c.width, c.height)
    URL.revokeObjectURL(url)
    res({ src: c.toDataURL('image/webp', 0.85), w, h })
  }
  im.onerror = () => { URL.revokeObjectURL(url); rej(new Error('imagen ilegible')) }
  im.src = url
})

/** Estilo de la imagen subida dentro del marco 16:9: «llenar» recorta y respeta el encuadre elegido; «completa» la muestra entera. */
export const estiloImagen = (p: CuentoPagina) => ({
  objectFit: p.imgAjuste === 'completa' ? 'contain' as const : 'cover' as const,
  objectPosition: `${p.imgX ?? 50}% ${p.imgY ?? 50}%`,
})

/**
 * Ilustración de una página dentro del marco 16:9: la imagen subida, o la ilustración de ejemplo del prototipo.
 * La usan el editor (vista de cómo quedará) y el juego, así que ambos se ven igual. Devuelve null si no hay nada que mostrar.
 */
export function IlustracionPagina({ p, alt }: { p: CuentoPagina; alt: string }) {
  if (p.imgSrc) return <img className="cup-scene__img" src={p.imgSrc} alt={alt} style={estiloImagen(p)} draggable={false} />
  const ilus = ilustracionDe(p.img)
  if (!ilus) return null
  return (
    <div className="cup-scene__ejemplo" role="img" aria-label={ilus.alt} style={{ backgroundImage: `url(${ilus.fondo})` }}>
      {ilus.capas.map((c, k) => (
        <img key={k} src={c.src} alt="" className="cup-scene__capa"
          style={{ left: `${c.x}%`, width: `${c.w}%`, bottom: `${c.y ?? 0}%`, transform: c.espejo ? 'scaleX(-1)' : undefined }} />
      ))}
    </div>
  )
}

export const tieneIlustracion = (p: CuentoPagina) => !!p.imgSrc || !!ilustracionDe(p.img)
