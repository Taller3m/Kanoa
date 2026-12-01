import { EMOCIONES, EMO_CAT } from './catalog'
import './emo.css'

/* Ilustraciones de las emociones (línea gráfica de Crece conmigo), recortadas sin fondo: el color lo pone el contenedor.
   Hay una versión de la chica y otra del chico por emoción; el juego reparte 12 y 12 (ver personajeDe).
   Fuente: 04_Diseno/Exploracion/2026-11_Moodboard-Cartoon/Juegos-Memoria/Emociones (Script-Exportacion_Prototipo.mjs). */
const ARCHIVOS = import.meta.glob<string>('../../assets/memoria/emociones/*.webp', { eager: true, query: '?url', import: 'default' })
const slug = (emo: string) => emo.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()

/** Emociones que actúa la chica; el resto, el chico. Reparto a mano: 12 y 12, las 8 básicas 4 y 4 (Alegría, Confianza,
 *  Sorpresa, Ira · Miedo, Tristeza, Aversión, Anticipación), en cada categoría la suave va con el otro personaje, y sin
 *  estereotipos (la tristeza no es solo de ella ni la ira solo de él). */
const DE_CHICA = new Set(['Alegría', 'Éxtasis', 'Confianza', 'Admiración', 'Aprensión', 'Sorpresa', 'Asombro',
  'Melancolía', 'Aburrimiento', 'Ira', 'Rabia', 'Interés'])
export const personajeDe = (emo: string): 'chica' | 'chico' => DE_CHICA.has(emo) ? 'chica' : 'chico'

/** Ruta de la ilustración de una emoción. */
export function caraUrl(emo: string): string | undefined {
  if (!EMOCIONES.includes(emo)) return undefined
  return ARCHIVOS[`../../assets/memoria/emociones/${personajeDe(emo)}-${slug(emo)}.webp`]
}

/** Ilustración de una emoción, sin fondo: lo pone el contenedor. Es decorativa: el nombre lo lleva la carta. */
export function CaraEmo({ emo, className }: { emo: string; className?: string }) {
  const src = caraUrl(emo)
  if (!src) return null
  return <img className={className} src={src} alt="" draggable={false} />
}

/** Clase de color de la emoción: fondo y trazo según su categoría (tokens de Kanoa). */
export const emoTone = (emo: string) => `kl-emo kl-emo--${EMO_CAT[emo] ?? 'none'}`
