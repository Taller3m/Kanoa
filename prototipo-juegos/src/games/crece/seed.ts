import { baseGame } from '../base'
import type { Game } from '../types'

/** Juegos de ejemplo de tipo «Crece conmigo» para el listado inicial. */
export const creceSeed: Game[] = [
  baseGame({
    id: 7, tipo: 'Crece conmigo', nombre: 'Mi cafetal',
    desc: 'Cuida tu planta de café con agua y luz hasta que dé sus cerezas.',
    fecha: '10 nov 2026', editada: '10 nov 2026',
    crece: { ser: 'Café', pers: 'Cafecito', dif: 'Normal', dur: 6, msgs: ['', '', ''] },
  }),
  // Juegos del portal para las HU-PW-190 a 193 (Ser+STEM › Ciencia en casa): una planta con sonido de fondo y un animal.
  baseGame({
    id: 13, tipo: 'Crece conmigo', nombre: 'Cuida tu girasol',
    desc: 'Dale agua y luz a tu girasol. Mantén sus necesidades entre 40 y 90 para que crezca y florezca.',
    cierre: '¡Tu girasol floreció! Las plantas necesitan agua y luz en su justa medida.',
    fecha: '16 nov 2026', editada: '16 nov 2026',
    crece: { ser: 'Girasol', pers: 'Sol', dif: 'Normal', dur: 6, msgs: ['', '', ''], sonido: 'sonido-fondo-girasol.mp3' },
  }),
  baseGame({
    id: 14, tipo: 'Crece conmigo', nombre: 'Cuida a tu perro',
    desc: 'Dale comida y cariño a tu perro, y hazlo dormir cada noche. Mantén sus necesidades entre 40 y 90 para que crezca.',
    cierre: '¡Tu perro ya es adulto! Cuidar a un animal es atender lo que necesita cada día.',
    fecha: '16 nov 2026', editada: '16 nov 2026',
    crece: { ser: 'Perro', pers: 'Toby', dif: 'Fácil', dur: 6, msgs: ['', '', ''] },
  }),
]
