import { TOPE, type IndKey } from './catalogo'

/**
 * Arte por capas de «Crece conmigo» (V2), en src/assets/crece/<ser>/:
 * - dia.webp / noche.webp: fondo 16:9 con el mismo encuadre (la noche se deriva del día).
 * - Sprites y props: lienzo cuadrado transparente, todos con el apoyo (patas o base) en el 95,7 % de la altura
 *   (980 de 1024 px) y centrados. El crecimiento ya viene en el lienzo: etapa0 y etapa1 son más pequeños.
 * Origen de las ilustraciones: 04_Diseno/Exploracion/2026-11_Moodboard-Cartoon/Juegos-CreceConmigo (OneDrive).
 */
const archivos = import.meta.glob<string>('../../assets/crece/*/*.webp', { eager: true, query: '?url', import: 'default' })

export type Arte = Record<string, string>
const ARTES: Record<string, Arte> = {}
for (const [ruta, url] of Object.entries(archivos)) {
  const [, ser, nombre] = ruta.match(/crece\/([^/]+)\/([^/]+)\.webp$/) ?? []
  if (ser) (ARTES[ser] ??= {})[nombre] = url
}
export const arteDe = (slug?: string): Arte | undefined => (slug ? ARTES[slug] : undefined)

/** Centro del sol (y de la luna, que va en el mismo punto) en % del ancho y del alto del fondo. */
export const SOL: Record<string, [number, number]> = {
  perro: [63.1, 10.2], gato: [63.1, 10.2], pollito: [63.1, 10.2], // finca
  frailejon: [41.8, 9.8], cafe: [45.4, 9.8], girasol: [45.8, 9.8],
}

const BAJA: Record<IndKey, string> = { agua: 'agua-baja', luz: 'luz-baja', comida: 'comida-baja', carino: 'carino-bajo', descanso: 'descanso-bajo' }
const ALTA: Record<IndKey, string> = { agua: 'agua-alta', luz: 'luz-alta', comida: 'comida-alta', carino: 'carino-alto', descanso: 'descanso-alto' }
/** Dibujo que se usa mientras falta el propio: «carino-alto» (harto de cariño) aún no está ilustrado y toma la cara de hastío. */
const RESPALDO: Record<string, string> = { 'carino-alto': 'descanso-alto' }
/** Nombre del sprite de un estado con su prefijo de etapa, o el de su respaldo; '' si no hay ninguno. */
const sprite = (arte: Arte, pre: string, estado: string) =>
  arte[pre + estado] ? pre + estado : RESPALDO[estado] && arte[pre + RESPALDO[estado]] ? pre + RESPALDO[estado] : ''

/** Tamaño del dibujo «joven» respecto del adulto (sale de la normalización de los sprites en diseño). */
const JOVEN: Record<string, number> = { perro: 0.85, gato: 0.85, pollito: 0.8, frailejon: 0.76, cafe: 0.76, girasol: 0.76 }

/** `rechazo`: le dan cariño cuando ya tuvo demasiado y no quiere más. */
export type Reaccion = 'comida' | 'carino' | 'rechazo'
/** `propio`: el dibujo ya muestra el estado (si no, la escena lo marca con efectos: se apaga, Zzz). */
export interface Pose { nombre: string; escala: number; estado: string; propio: boolean }

/**
 * Sprite que corresponde al momento del juego, la escala a la que se dibuja y el estado (para la animación).
 * Cada etapa tiene su dibujo base (etapa0, etapa1, feliz) y sus dibujos de estado con prefijo
 * («etapa0-…», «joven-…», sin prefijo el adulto), hechos sobre el mismo dibujo base: solo cambia la cara.
 * - Si a una etapa le falta un estado: el joven usa el del adulto reducido; el bebé se queda con su dibujo y la escena lo marca.
 * El estado lo decide la necesidad más lejos del rango sano (40 a 90); de noche, después de «Dormir», duerme.
 * Una reacción (al dar comida o cariño) manda sobre el estado mientras dura, si la etapa tiene ese dibujo.
 * El rechazo (cariño de más) usa la cara de «carino-alto» y su propia animación.
 */
export function pose(arte: Arte, slug: string, stage: number, ind: Partial<Record<IndKey, number>>, duerme: boolean, reaccion?: Reaccion | null): Pose {
  const pre = stage <= 0 ? 'etapa0-' : stage === 1 ? 'joven-' : ''
  const base = stage <= 0 ? 'etapa0' : stage === 1 ? 'etapa1' : 'feliz'
  const estado = duerme ? 'durmiendo' : estadoDe(arte, ind)
  if (reaccion === 'rechazo' && !duerme) {
    const n = sprite(arte, pre, 'carino-alto') || (stage === 1 && sprite(arte, '', 'carino-alto'))
    return n ? { nombre: n, escala: n.startsWith(pre) ? 1 : JOVEN[slug] ?? 0.8, estado: 'reaccion-rechazo', propio: true }
      : { nombre: base, escala: 1, estado: 'reaccion-rechazo', propio: true }
  }
  if (reaccion && reaccion !== 'rechazo' && !duerme && arte[pre + 'reaccion-' + reaccion]) return { nombre: pre + 'reaccion-' + reaccion, escala: 1, estado: 'reaccion-' + reaccion, propio: true }
  if (estado === 'feliz') return { nombre: base, escala: 1, estado, propio: true }
  const propio = sprite(arte, pre, estado)
  if (propio) return { nombre: propio, escala: 1, estado, propio: true }
  if (stage === 1 && sprite(arte, '', estado)) return { nombre: sprite(arte, '', estado), escala: JOVEN[slug] ?? 0.8, estado, propio: true }
  return { nombre: base, escala: 1, estado, propio: false }
}

function estadoDe(arte: Arte, ind: Partial<Record<IndKey, number>>): string {
  let mejor = 'feliz', dist = 0
  for (const [k, x] of Object.entries(ind) as [IndKey, number][]) {
    const nombre = x < 40 ? BAJA[k] : x > TOPE[k] ? ALTA[k] : ''
    const d = x < 40 ? 40 - x : x - TOPE[k]
    if (nombre && sprite(arte, '', nombre) && d > dist) { mejor = nombre; dist = d }
  }
  return mejor
}

/** Animación del personaje según su estado (clase .ccp-anim--…). */
export function animDe(estado: string): string {
  if (estado === 'reaccion-rechazo') return 'rechazo'
  if (estado.startsWith('reaccion-')) return estado === 'reaccion-comida' ? 'nam' : 'timido'
  if (estado === 'durmiendo') return 'duerme'
  if (estado === 'comida-baja' || estado === 'agua-baja' || estado === 'luz-alta') return 'temblor'
  if (estado === 'descanso-bajo' || estado === 'descanso-alto') return 'cabeceo'
  if (estado === 'comida-alta' || estado === 'agua-alta') return 'pesado'
  if (estado === 'carino-bajo' || estado === 'luz-baja') return 'suspiro'
  return 'vivo'
}
