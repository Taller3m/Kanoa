import type { IndKey } from './catalogo'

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
const ALTA: Record<IndKey, string> = { agua: 'agua-alta', luz: 'luz-alta', comida: 'comida-alta', carino: '', descanso: 'descanso-alto' }

/** Tamaño del dibujo «joven» respecto del adulto (sale de la normalización de los sprites en diseño). */
const JOVEN: Record<string, number> = { perro: 0.85, gato: 0.85, pollito: 0.8, frailejon: 0.76, cafe: 0.76, girasol: 0.76 }

/**
 * Sprite que corresponde al momento del juego y la escala a la que se dibuja.
 * - Etapa 1 (bebé/brote): siempre su propio dibujo; los estados se marcan con efectos (se apaga, Zzz).
 * - Etapa 2 (joven): su dibujo si todo está en equilibrio; si no, el sprite de estado del adulto reducido al tamaño joven.
 * - Etapa final: el sprite de estado del adulto a tamaño completo.
 * El estado lo decide la necesidad más lejos del rango sano (40 a 90); de noche, después de «Dormir», duerme.
 */
export function pose(arte: Arte, slug: string, stage: number, ind: Partial<Record<IndKey, number>>, duerme: boolean): { nombre: string; escala: number } {
  if (stage <= 0) return { nombre: 'etapa0', escala: 1 }
  const escala = stage === 1 ? JOVEN[slug] ?? 0.8 : 1
  const estado = duerme ? 'durmiendo' : estadoDe(arte, ind)
  if (stage === 1 && estado === 'feliz') return { nombre: 'etapa1', escala: 1 }
  return { nombre: estado, escala }
}

function estadoDe(arte: Arte, ind: Partial<Record<IndKey, number>>): string {
  let mejor = 'feliz', dist = 0
  for (const [k, x] of Object.entries(ind) as [IndKey, number][]) {
    const nombre = x < 40 ? BAJA[k] : x > 90 ? ALTA[k] : ''
    const d = x < 40 ? 40 - x : x - 90
    if (nombre && arte[nombre] && d > dist) { mejor = nombre; dist = d }
  }
  return mejor
}
