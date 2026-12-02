import { baseGame } from '../base'
import type { Game } from '../types'
import type { CuentoPagina } from './types'

const P = (id: number, img: string, texto: string, pregunta: string, ops: string[], ok: number, fbOk: string, fbNo: string): CuentoPagina =>
  ({ id, img, texto, pregunta, opciones: ops.map((t, i) => ({ t, ok: i === ok })), fbOk, fbNo })

/** Juegos de ejemplo de tipo «Cuenta cuentos» para el listado inicial. */
export const cuentoSeed: Game[] = [
  baseGame({
    id: 2, tipo: 'Cuenta cuentos', nombre: 'Simón, el cóndor de los Andes',
    desc: 'Lee la historia de Simón y responde cómo se siente en cada momento.', fecha: '30 oct 2026', editada: '5 nov 2026',
    cuento: { paginas: [
      P(21, 'condor-montana.png', 'Había una vez un cóndor llamado Simón que vivía en lo alto de los Andes colombianos. Cada mañana volaba solo sobre las montañas.', '¿Cómo crees que se siente Simón al volar solo?', ['Feliz', 'Solo y un poco triste', 'Enojado'], 1, 'Así es. Volar sin compañía a veces nos hace sentir solos.', 'Piensa de nuevo: Simón vuela sin compañía todos los días.'),
      P(22, 'condor-colibri.png', 'Un día, Simón conoció a Paco, un pequeño colibrí que le enseñó las flores del páramo.', '¿Cómo se siente Simón ahora?', ['Feliz', 'Asustado', 'Aburrido'], 0, '¡Correcto! Tener un amigo le dio alegría.', 'Mira la imagen: Simón encontró un amigo.'),
      P(23, 'condor-tormenta.png', 'Una tarde llegó una tormenta y Paco no aparecía. Simón lo buscó por todo el valle.', '¿Qué emoción siente Simón?', ['Calma', 'Preocupación', 'Alegría'], 1, 'Sí. Cuando no sabemos dónde está un amigo, nos preocupamos.', 'Piensa en cómo te sentirías si no encuentras a un amigo.'),
    ] },
  }),
  // Cuento del portal (HU-PW-187): 4 páginas con ilustración (ilustraciones.ts); la página 3 no tiene audio (escenario 6).
  baseGame({
    id: 11, tipo: 'Cuenta cuentos', nombre: 'Canela y Pío, una noche en la finca',
    cierre: '¡Gracias por jugar! Acompañar a alguien cuando tiene miedo también es una forma de cuidar.',
    fecha: '14 nov 2026', editada: '14 nov 2026',
    cuento: { paginas: [
      { ...P(111, 'canela-sola.png', 'En una finca cafetera vivía Canela, una perrita muy cariñosa. Esa mañana su familia salió temprano al pueblo y la casa quedó en silencio. Canela se sentó en el pasto a mirar el camino.',
        '¿Cómo crees que se siente Canela?', ['Feliz', 'Sola y triste', 'Enojada'], 1,
        'Así es. Cuando las personas que queremos no están, a veces nos sentimos solos.', 'Piensa de nuevo: Canela se quedó sin compañía mirando el camino.'), audio: 'canela-pagina-1.mp3' },
      { ...P(112, 'canela-pio-juegan.png', 'De pronto apareció Pío, un pollito curioso, empujando una pelota con el pico. —¿Jugamos? —preguntó. Canela movió la cola y salió corriendo detrás de la pelota.',
        '¿Qué siente Canela ahora?', ['Alegría', 'Miedo', 'Aburrimiento'], 0,
        '¡Correcto! Jugar con un amigo le devolvió la alegría.', 'Mira la ilustración: Canela mueve la cola y corre a jugar.'), audio: 'canela-pagina-2.mp3' },
      P(113, 'pio-perdido.png', 'Al anochecer, Pío no encontraba el camino a su corral. Se quedó quieto en medio del pasto, con los ojos llenos de lágrimas, mientras todo se ponía oscuro.',
        '¿Cómo se siente Pío?', ['Calma', 'Miedo', 'Orgullo'], 1,
        'Sí. Estar perdido y a oscuras nos puede dar mucho miedo.', 'Piensa en cómo te sentirías si te pierdes de noche.'),
      { ...P(114, 'canela-pio-juntos.png', 'Canela siguió el piar de Pío hasta encontrarlo. Lo acompañó al corral y se quedó a su lado hasta que se durmió. —Gracias por no dejarme solo —le dijo Pío.',
        '¿Qué siente Pío por Canela?', ['Envidia', 'Vergüenza', 'Gratitud'], 2,
        '¡Muy bien! La gratitud aparece cuando reconocemos lo que otros hacen por nosotros.', 'Fíjate en lo que Pío le dice a Canela al final.'), audio: 'canela-pagina-4.mp3' },
    ] },
  }),
]
