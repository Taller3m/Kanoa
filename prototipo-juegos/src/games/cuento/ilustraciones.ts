/**
 * Ilustraciones de ejemplo del cuenta cuentos (solo prototipo).
 *
 * En el producto cada página guarda la imagen que sube el administrador (`CuentoPagina.img`). Aquí no hay
 * imágenes subidas, así que para el cuento de ejemplo del portal se compone cada página con el arte cartoon
 * de Crece conmigo: un fondo 16:9 y uno o más personajes con fondo transparente encima.
 * Si el nombre del archivo no está en este registro, la página muestra el marcador «Sin ilustración».
 */
const ARTE = import.meta.glob<string>('../../assets/crece/*/*.webp', { eager: true, query: '?url', import: 'default' })
const arte = (ruta: string) => ARTE[`../../assets/crece/${ruta}.webp`] ?? ''

/** Personaje sobre el fondo: `x` = borde izquierdo y `w` = ancho, en % del ancho de la escena; `y` = distancia al borde inferior en %. */
export interface Capa { src: string; x: number; w: number; y?: number; espejo?: boolean }
export interface Ilustracion { fondo: string; capas: Capa[]; alt: string }

const ILUSTRACIONES: Record<string, Ilustracion> = {
  'canela-sola.png': {
    fondo: arte('perro/dia'), alt: 'Canela, una perrita café, sentada sola en el pasto frente a la casa de la finca, con cara de tristeza.',
    capas: [{ src: arte('perro/carino-bajo'), x: 36, w: 34, y: 2 }],
  },
  'canela-pio-juegan.png': {
    fondo: arte('perro/dia'), alt: 'Canela salta contenta detrás de una pelota y Pío, un pollito amarillo, aplaude con las alas.',
    capas: [{ src: arte('perro/etapa1'), x: 14, w: 38, y: 2 }, { src: arte('perro/juguete'), x: 44, w: 22, y: 2 }, { src: arte('pollito/feliz'), x: 62, w: 25, y: 3 }],
  },
  'pio-perdido.png': {
    fondo: arte('perro/noche'), alt: 'De noche, Pío llora solo en el pasto bajo una nube de lluvia.',
    capas: [{ src: arte('pollito/joven-carino-bajo'), x: 32, w: 38, y: 1 }],
  },
  'canela-pio-juntos.png': {
    fondo: arte('perro/noche'), alt: 'De noche, Canela y Pío están juntos y felices, rodeados de corazones.',
    capas: [{ src: arte('perro/reaccion-carino'), x: 14, w: 40, y: 2 }, { src: arte('pollito/reaccion-carino'), x: 54, w: 27, y: 3 }],
  },
}

export const ilustracionDe = (img: string): Ilustracion | undefined => ILUSTRACIONES[img]
