import imgCafe from '../../assets/crece/cafe/portada.webp'
import imgFrailejon from '../../assets/crece/frailejon/portada.webp'
import imgGato from '../../assets/crece/gato/portada.webp'
import imgGirasol from '../../assets/crece/girasol/portada.webp'
import imgPerro from '../../assets/crece/perro/portada.webp'
import imgPollito from '../../assets/crece/pollito/portada.webp'

/** Catálogo de «Crece conmigo» (equivale a J_IND, J_SV, J_DIF y J_DUR del prototipo original). */
export type IndKey = 'agua' | 'luz' | 'comida' | 'carino' | 'descanso'

/** Máximo sano de cada necesidad: pasarlo es «Demasiado». Descanso no tiene máximo: solo cuenta el mínimo (40). */
export const TOPE: Record<IndKey, number> = { agua: 90, luz: 90, comida: 90, carino: 90, descanso: 100 }

/** [emoji, nombre, acción] */
export const INDICADORES: Record<IndKey, [string, string, string]> = {
  agua: ['💧', 'Agua', 'Dar agua'],
  luz: ['☀️', 'Luz', 'Dar luz'],
  comida: ['🍖', 'Comida', 'Dar comida'],
  carino: ['💛', 'Cariño', 'Dar cariño'],
  descanso: ['🌙', 'Descanso', 'Dormir'],
}

export interface SerVivo {
  tipo: 'Planta' | 'Animal'
  /** Ilustración por etapa (emoji). */
  g: [string, string, string]
  /** Rostro para la portada (tarjeta del paso 2 y placas de los mensajes), recortado del dibujo adulto; si falta, se usa el emoji de la última etapa. */
  img?: string
  /** Carpeta del arte por capas en src/assets/crece/ (fondos día/noche, sprites por estado y props; ver arte.ts). Si falta, se usa el emoji de cada etapa. */
  arte?: string
  /** Variable de token del tono categórico. */
  c: string
  et: [string, string, string]
  cons: Partial<Record<IndKey, number>>
  msg: [string, string]
}

export const SERES: Record<string, SerVivo> = {
  'Café': { tipo: 'Planta', g: ['🌱', '🌿', '☕'], img: imgCafe, arte: 'cafe', c: '--green-soft', et: ['Brote', 'Cafeto joven', 'Cafeto con cerezas'], cons: { agua: 25, luz: 15 }, msg: ['Me gusta crecer bajo la sombra de otros árboles.', '¡Ya tengo cerezas! De ellas sale el grano de café.'] },
  'Girasol': { tipo: 'Planta', g: ['🌱', '🌿', '🌻'], img: imgGirasol, arte: 'girasol', c: '--secondary-container', et: ['Brote', 'Girasol joven', 'Girasol en flor'], cons: { agua: 20, luz: 30 }, msg: ['¿Sabías que giro buscando el sol?', '¡Florecí! Mis semillas alimentan a muchos pájaros.'] },
  'Frailejón': { tipo: 'Planta', g: ['🌱', '🪴', '🌼'], img: imgFrailejon, arte: 'frailejon', c: '--teal-soft', et: ['Brote', 'Frailejón joven', 'Frailejón en flor'], cons: { agua: 15, luz: 25 }, msg: ['Mis hojas peludas me protegen del frío del páramo.', '¡Florecí! Ayudo a guardar el agua del páramo.'] },
  'Perro': { tipo: 'Animal', g: ['🐶', '🐕', '🦮'], img: imgPerro, arte: 'perro', c: '--teal-soft', et: ['Cachorro', 'Perro joven', 'Perro adulto'], cons: { comida: 25, carino: 25, descanso: 25 }, msg: ['Me encanta correr y que me acaricies.', '¡Ya soy adulto! Gracias por cuidarme.'] },
  'Gato': { tipo: 'Animal', g: ['🐱', '🐈', '🐈‍⬛'], img: imgGato, arte: 'gato', c: '--indigo-soft', et: ['Gatito', 'Gato joven', 'Gato adulto'], cons: { comida: 25, carino: 20, descanso: 30 }, msg: ['Me encanta jugar con una bolita de lana.', '¡Ya soy un gato adulto! Gracias por cuidarme.'] },
  'Pollito': { tipo: 'Animal', g: ['🐥', '🐤', '🐤'], img: imgPollito, arte: 'pollito', c: '--blue-soft', et: ['Pollito', 'Pollito joven', 'Pollito grande'], cons: { comida: 30, carino: 15, descanso: 30 }, msg: ['Me gusta buscar granitos en la tierra.', '¡Ya soy un pollito grande! Gracias por cuidarme.'] },
}

/** Dificultad → [segundos por día, factor de bajada]. */
export const DIFICULTADES: Record<string, [number, number]> = { 'Fácil': [40, 0.7], 'Normal': [30, 1], 'Retador': [20, 1.3] }
/** Duración (días) → días bien cuidados por etapa. */
export const DURACIONES: Record<number, [number, number]> = { 6: [3, 3], 8: [4, 4], 12: [6, 6] }

export const GRUPOS_SERES: [string, SerVivo['tipo']][] = [['Plantas', 'Planta'], ['Animales', 'Animal']]

export const REGLAS_CRECE = [
  'Cada necesidad va de 0 a 100, empieza en 60 y cada toque suma 15.',
  'Los animales duermen de noche: «Dormir» suma 40 a Descanso (hasta 100) y se usa una vez por noche; el descanso nunca es demasiado.',
  'El día cuenta para crecer si al terminar todas las necesidades están entre 40 y 90 (Descanso, desde 40 sin máximo); la falta y el exceso no suman.',
  'El último 30 % del día es de noche: las plantas no reciben luz y los animales solo duermen de noche.',
  'El ser vivo no muere: si una necesidad queda en 0 dos días seguidos, aparece «¡[Personaje] te necesita!» y se reintenta la etapa.',
  'No se guarda el progreso: al recargar la página el juego vuelve a empezar.',
]
