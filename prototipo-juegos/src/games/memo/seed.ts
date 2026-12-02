import { baseGame } from '../base'
import type { Game } from '../types'
import type { MemoItem } from './types'
import { blankItem, blankMemo, fixMemo } from './defaults'

const E = (v: string, msg = ''): MemoItem => ({ a: { tipo: 'Emoción', v }, b: { tipo: 'Igual', v: '' }, msg })
const T = (a: string, b: string): MemoItem => ({ a: { tipo: 'Texto', v: a }, b: { tipo: 'Texto', v: b }, msg: '' })

/** Juegos de ejemplo de tipo «Memoria» para el listado inicial. */
export const memoSeed: Game[] = [
  baseGame({
    id: 3, tipo: 'Memoria', nombre: 'Memorama de emociones', desc: 'Encuentra las parejas de emociones.', fecha: '31 oct 2026', editada: '5 nov 2026',
    memo: { ...blankMemo(false), modo: 'Idénticos', rep: 'Emoji', parejas: 6, intentos: { on: true, n: 10 },
      items: [E('Alegría', '¡Bien! La alegría se siente cuando algo nos gusta.'), E('Tristeza'), E('Miedo'), E('Ira'), E('Sorpresa'), E('Serenidad', 'La serenidad nos ayuda a pensar mejor.')] },
  }),
  baseGame({
    id: 5, tipo: 'Memoria', nombre: 'Capitales de Colombia', fecha: '7 nov 2026', editada: '7 nov 2026',
    memo: { ...blankMemo(false), modo: 'Concepto – definición', parejas: 4, tiempo: { on: true, min: 2 },
      items: [T('Bogotá', 'Capital de Colombia'), T('Medellín', 'Capital de Antioquia'), blankItem('Concepto – definición'), blankItem('Concepto – definición')] },
  }),
  // Juego del portal con 3 niveles (HU-PW-189): bronce al superar el 1, plata al superar el 2 y oro al terminar el 3.
  // Los niveles 2 y 3 tienen tiempo límite, así que muestran la pantalla INICIAR (escenario 3).
  memoPorNiveles(),
].map(fixMemo)

function memoPorNiveles(): Game {
  const n1 = [E('Alegría', 'La alegría aparece cuando algo nos gusta o nos sale bien.'), E('Tristeza'), E('Miedo'), E('Ira')]
  const n2 = [E('Sorpresa', 'La sorpresa dura poco: después se convierte en otra emoción.'), E('Confianza'), E('Aversión'), E('Anticipación'),
    E('Serenidad'), E('Melancolía')]
  const n3 = [E('Éxtasis'), E('Admiración'), E('Asombro'), E('Aceptación'), E('Aburrimiento'), E('Interés', 'El interés nos impulsa a aprender cosas nuevas.'),
    E('Vigilancia'), E('Aprensión')]
  const lvs = [
    { parejas: 4, items: n1, tiempo: { on: false, min: 2 } },
    { parejas: 6, items: n2, tiempo: { on: true, min: 2 } },
    { parejas: 8, items: n3, tiempo: { on: true, min: 3 } },
  ]
  return baseGame({
    id: 12, tipo: 'Memoria', nombre: 'Emociones en tres niveles',
    desc: 'Voltea dos cartas a la vez y encuentra las parejas de emociones. Supera los tres niveles para ganar la medalla de oro.',
    cierre: '¡Superaste los tres niveles! Ya reconoces muchas emociones.',
    fecha: '15 nov 2026', editada: '15 nov 2026',
    // Los campos activos (parejas, items, tiempo) son los del nivel 1, como los deja el asistente al guardar.
    memo: { ...blankMemo(false), modo: 'Idénticos', rep: 'Emoji', intentos: { on: true, n: 12 }, ...lvs[0]!, lvs, lv: 0 },
  })
}
