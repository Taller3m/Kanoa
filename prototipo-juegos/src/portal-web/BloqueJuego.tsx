import { useId, useState } from 'react'
import { Icon } from '../ui'
import { PreviewHost } from '../games/PreviewHost'
import type { BloquePublico } from './contrato'

/**
 * Bloque «Juego» de una sección del Portal WEB (HU-PW-185 y HU-PW-186).
 * Diseño: Figma «Página Web Kanoa lab» › bloque de contenido (título 36/44 + recuadro con borde, radio 20),
 * mismo molde del bloque Tablero BI (nodo 2374:34970) y su variante de error (2374:35005).
 *
 *  · Con varios juegos se elige uno al azar en cada visita (al montar el bloque).
 *  · El juego es el MISMO componente de la vista previa de la administración, en «modo portal»:
 *    IR AL INICIO lleva al Home del portal (`onIrAlInicio`) en vez de cerrar una ventana.
 */
export type FondoJuego = 'azul' | 'blanco'

export function BloqueJuego({ bloque, onIrAlInicio, fondo = 'azul' }: {
  bloque: Extract<BloquePublico, { tipo: 'juego' }>; onIrAlInicio: () => void
  /** Fondo del recuadro: azul (#D0EBF0) por defecto; blanco cuando el bloque anterior de la sección ya es azul. */
  fondo?: FondoJuego
}) {
  const [juego] = useState(() => bloque.juegos[Math.floor(Math.random() * bloque.juegos.length)])
  const tid = useId()
  return (
    <section className="pw-bloque" aria-labelledby={bloque.titulo ? tid : undefined} aria-label={bloque.titulo ? undefined : juego?.nombre ?? 'Juego'}>
      {juego ? (
        // El título del bloque va dentro del recuadro, como en la ventana de vista previa.
        <div className={`pw-juego${fondo === 'blanco' ? ' pw-juego--blanco' : ''}`}>
          {bloque.titulo && <h2 className="pw-bloque__titulo" id={tid}>{bloque.titulo}</h2>}
          <PreviewHost game={juego} onClose={onIrAlInicio} portal />
        </div>
      ) : (
        // Variante de error del bloque: no hay ningún juego que se pueda mostrar.
        <>
          {bloque.titulo && <h2 className="pw-bloque__titulo" id={tid}>{bloque.titulo}</h2>}
          <div className="pw-error" role="status">
            <Icon name="warning" size={147} className="pw-error__ico" />
            <p className="pw-error__titulo">No fue posible cargar el juego en este momento. Intenta nuevamente más tarde.</p>
          </div>
        </>
      )}
    </section>
  )
}
