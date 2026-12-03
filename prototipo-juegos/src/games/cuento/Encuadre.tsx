import { useId, useRef, type KeyboardEvent, type PointerEvent } from 'react'
import { Button, Icon } from '../../ui'
import { IlustracionPagina, MIN_H, MIN_W, tieneIlustracion } from './Ilustracion'
import type { CuentoPagina } from './types'

const clamp = (n: number) => Math.min(100, Math.max(0, n))

/**
 * Ilustración ya cargada en el editor: muestra el marco 16:9 tal como se verá en el juego y deja elegir cómo entra
 * la imagen. «Llenar el marco» recorta lo que sobra y se puede arrastrar (o mover con las flechas) para elegir qué
 * parte se ve; «Mostrar completa» la deja entera sobre el fondo del marco. Avisa, sin bloquear, si es de baja resolución.
 */
export function Encuadre({ p, edit, onCambiar, onQuitar }: {
  p: CuentoPagina; edit: (fn: (pg: CuentoPagina) => void) => void; onCambiar: () => void; onQuitar: () => void
}) {
  const uid = useId()
  const marco = useRef<HTMLDivElement>(null)
  const arrastre = useRef<{ x0: number; y0: number; px: number; py: number; sx: number; sy: number } | null>(null)

  const subida = !!p.imgSrc
  const llenar = p.imgAjuste !== 'completa'
  const x = p.imgX ?? 50, y = p.imgY ?? 50

  // Cuánto sobra de la imagen (en px) a cada lado del marco cuando lo llena: eso es lo que se puede desplazar.
  const sobrante = () => {
    const r = marco.current?.getBoundingClientRect()
    if (!r || !p.imgW || !p.imgH) return { sx: 0, sy: 0 }
    const k = Math.max(r.width / p.imgW, r.height / p.imgH)
    return { sx: p.imgW * k - r.width, sy: p.imgH * k - r.height }
  }
  const s = subida && llenar ? sobrante() : { sx: 0, sy: 0 }
  const movible = subida && llenar && (s.sx > 1 || s.sy > 1)
  const eje = s.sx > 1 ? 'los lados' : 'arriba y abajo'

  const mover = (nx: number, ny: number) => edit((pg) => { pg.imgX = Math.round(clamp(nx)); pg.imgY = Math.round(clamp(ny)) })

  const onDown = (e: PointerEvent<HTMLDivElement>) => {
    if (!movible) return
    e.currentTarget.setPointerCapture(e.pointerId)
    arrastre.current = { x0: e.clientX, y0: e.clientY, px: x, py: y, ...sobrante() }
  }
  const onMove = (e: PointerEvent<HTMLDivElement>) => {
    const a = arrastre.current
    if (!a) return
    // Arrastrar a la derecha descubre la parte izquierda de la imagen: el punto visible baja.
    mover(a.sx > 1 ? a.px - ((e.clientX - a.x0) / a.sx) * 100 : a.px, a.sy > 1 ? a.py - ((e.clientY - a.y0) / a.sy) * 100 : a.py)
  }
  const onUp = () => { arrastre.current = null }

  const onKey = (e: KeyboardEvent<HTMLDivElement>) => {
    if (!movible) return
    const paso = e.shiftKey ? 20 : 5
    const d: Record<string, [number, number]> = { ArrowLeft: [paso, 0], ArrowRight: [-paso, 0], ArrowUp: [0, paso], ArrowDown: [0, -paso] }
    if (!d[e.key]) return
    e.preventDefault()
    mover(x + d[e.key]![0], y + d[e.key]![1])
  }

  const baja = subida && !!p.imgW && !!p.imgH && (p.imgW < MIN_W || p.imgH < MIN_H)

  return (
    <div className="cu-enc">
      <div ref={marco} className={`cup-scene cu-enc__marco${movible ? ' is-movible' : ''}`}
        tabIndex={movible ? 0 : undefined} role={movible ? 'group' : undefined}
        aria-label={movible ? 'Encuadre de la imagen' : undefined} aria-describedby={movible ? `${uid}-ayuda` : undefined}
        onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp} onKeyDown={onKey}>
        {tieneIlustracion(p)
          ? <IlustracionPagina p={p} alt="Vista de cómo se verá la ilustración en el juego" />
          : <div className="cu-enc__vacio"><Icon name="image" size={32} /></div>}
        {movible && <span className="cu-enc__pista t-label-md" aria-hidden="true"><Icon name="drag_pan" size={16} />Arrastra para encuadrar</span>}
      </div>

      <div className="cu-enc__info">
        <Icon name="image" size={20} className="cu__muted" />
        <span className="cu-file__name t-body-md">{p.img}</span>
        {subida && p.imgW && p.imgH && <span className="t-body-sm cu__muted cu-enc__px">{p.imgW} × {p.imgH} px</span>}
      </div>

      {subida && (
        <>
          <div className="cu-enc__seg" role="group" aria-label="Cómo entra la imagen en el marco">
            <button type="button" className="cu-enc__opt" aria-pressed={llenar} onClick={() => edit((pg) => { pg.imgAjuste = 'llenar' })}>
              <Icon name="crop" size={18} />Llenar el marco
            </button>
            <button type="button" className="cu-enc__opt" aria-pressed={!llenar} onClick={() => edit((pg) => { pg.imgAjuste = 'completa' })}>
              <Icon name="fit_screen" size={18} />Mostrar completa
            </button>
          </div>
          <p className="t-body-sm cu__muted" id={`${uid}-ayuda`}>
            {!llenar ? 'La imagen se ve entera; el espacio que sobre en el marco queda con color de fondo.'
              : movible ? `Lo que no cabe en el marco se recorta. Arrastra la imagen, o usa las flechas del teclado, para elegir qué parte se ve de ${eje}.`
                : 'La imagen tiene la proporción del marco: se ve completa, sin recortes.'}
          </p>
        </>
      )}

      {baja && (
        <p className="cu-enc__aviso t-body-sm" role="status">
          <Icon name="warning" size={18} />
          La imagen mide menos de {MIN_W} × {MIN_H} px y puede verse borrosa en pantallas grandes.
        </p>
      )}

      <div className="cu-enc__acciones">
        {movible && (x !== 50 || y !== 50) && <Button variant="text" icon="center_focus_strong" onClick={() => mover(50, 50)}>Centrar</Button>}
        <Button variant="text" icon="swap_horiz" onClick={onCambiar}>Cambiar imagen</Button>
        <Button variant="text" tone="error" icon="delete" onClick={onQuitar}>Quitar</Button>
      </div>
    </div>
  )
}
