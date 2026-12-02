import { useEffect, useRef, useState } from 'react'
import { Button, Icon } from '../../ui'
import { CIERRE_DEFECTO, PvDone, PvHeader, PvHelp, useHelp, type PreviewProps } from '../preview/Shell'
import { ilustracionDe } from './ilustraciones'
import './pv.css'

const INSTR_DEFECTO = 'Lee cada página y responde la pregunta para avanzar en la historia.'

/**
 * Narración de la página. En el producto se reproduce el MP3 que subió el administrador; en el prototipo no hay
 * archivos de audio, así que se simula leyendo el texto de la página con la voz del navegador (Web Speech API).
 * No se reproduce sola, se pausa y se reanuda, y se detiene al cambiar de página o al salir del juego (HU-PW-187).
 */
function useNarracion() {
  const [estado, setEstado] = useState<'parada' | 'sonando' | 'pausada'>('parada')
  const synth = typeof window !== 'undefined' ? window.speechSynthesis : undefined
  const detener = () => { synth?.cancel(); setEstado('parada') }
  useEffect(() => () => synth?.cancel(), [synth])
  const alternar = (texto: string) => {
    if (!synth) return
    if (estado === 'sonando') { synth.pause(); setEstado('pausada'); return }
    if (estado === 'pausada') { synth.resume(); setEstado('sonando'); return }
    synth.cancel()
    const u = new SpeechSynthesisUtterance(texto)
    u.lang = 'es-CO'
    const voz = synth.getVoices().find((v) => v.lang.startsWith('es'))
    if (voz) u.voice = voz
    u.onend = () => setEstado('parada')
    u.onerror = () => setEstado('parada')
    synth.speak(u)
    setEstado('sonando')
  }
  return { sonando: estado === 'sonando', alternar, detener }
}

/**
 * Cuenta cuentos jugable: el mismo componente en la vista previa (HU-PW-176) y en el Portal WEB (HU-PW-187).
 * No tiene pantalla INICIAR ni tiempo: la página 1 se muestra de inmediato.
 */
export function CuentoPreview({ game, onClose }: PreviewProps) {
  const help = useHelp()
  const narracion = useNarracion()
  const [done, setDone] = useState(false)
  const [idx, setIdx] = useState(0)
  const [pick, setPick] = useState<number | null>(null)
  const pagRef = useRef<HTMLDivElement>(null)

  // Como en el original, solo se juegan las páginas con al menos una opción escrita.
  const ps = game.cuento.paginas.filter((p) => p.opciones.some((o) => o.t.trim()))
  const instr = game.desc.trim() || INSTR_DEFECTO
  const header = <PvHeader game={game} onHelp={help.show} />
  const helpDlg = <PvHelp open={help.open} onClose={help.hide}><p className="cup-help">{instr}</p></PvHelp>

  const reset = () => { narracion.detener(); setDone(false); setIdx(0); setPick(null) }

  if (!ps.length) {
    return <div>{header}<p className="cup-empty t-body-md" role="status">Completa al menos una página para ver la vista previa.</p>{helpDlg}</div>
  }

  if (done) {
    return (
      <div>
        {header}
        <PvDone title="¡Terminaste el juego!" cierre={game.cierre.trim() || CIERRE_DEFECTO} onReplay={reset} onHome={onClose} />
        {helpDlg}
      </div>
    )
  }

  const i = Math.min(idx, ps.length - 1)
  const p = ps[i]
  const last = i >= ps.length - 1
  const ops = p.opciones.filter((o) => o.t.trim())
  const picked = pick != null ? ops[pick] : null
  const ilus = ilustracionDe(p.img)

  const next = () => {
    narracion.detener()
    if (last) { setDone(true); return }
    setIdx(i + 1); setPick(null)
    // La página nueva se anuncia desde su número, para que el lector de pantalla no se quede en el botón.
    requestAnimationFrame(() => pagRef.current?.focus())
  }

  return (
    <div>
      {header}
      <div className="cup">
        <div className="cup-art-col">
          {ilus ? (
            <div className="cup-scene" role="img" aria-label={ilus.alt} style={{ backgroundImage: `url(${ilus.fondo})` }}>
              {ilus.capas.map((c, k) => (
                <img key={k} src={c.src} alt="" className="cup-scene__capa"
                  style={{ left: `${c.x}%`, width: `${c.w}%`, bottom: `${c.y ?? 0}%`, transform: c.espejo ? 'scaleX(-1)' : undefined }} />
              ))}
            </div>
          ) : (
            <div className="cup-art">
              <Icon name="image" size={40} />
              <div className="t-body-md cup-art__name">{p.img || 'Sin ilustración'}</div>
            </div>
          )}
          {p.audio && (
            <Button variant="outline" icon={narracion.sonando ? 'pause' : 'volume_up'} aria-pressed={narracion.sonando}
              onClick={() => narracion.alternar(p.texto)}>
              {narracion.sonando ? 'Pausar narración' : 'Escuchar narración'}
            </Button>
          )}
        </div>

        <div className="cup-body">
          <div ref={pagRef} tabIndex={-1} className="t-label-lg cup-page">Página {i + 1} de {ps.length}</div>
          <p className="t-body-lg cup-text">{p.texto}</p>
          <h3 className="t-title-md cup-q" id="cup-q">{p.pregunta}</h3>

          <div className="cup-opts" role="group" aria-labelledby="cup-q">
            {ops.map((o, k) => {
              const me = pick === k
              const cls = me ? (o.ok ? ' is-ok' : ' is-bad') : ''
              return (
                <button key={k} type="button" className={`cup-opt${cls}`} aria-disabled={pick != null} aria-pressed={me}
                  onClick={() => { if (pick == null) setPick(k) }}>
                  <span className="cup-opt__t">{o.t}</span>
                  {me && <Icon name={o.ok ? 'check_circle' : 'cancel'} size={22} />}
                  {me && <span className="cup-sr">{o.ok ? ' (correcta)' : ' (incorrecta)'}</span>}
                </button>
              )
            })}
          </div>

          <div role="status">
            {picked && (
              <div className={`cup-fb t-label-lg ${picked.ok ? 'is-ok' : 'is-bad'}`}>
                <Icon name={picked.ok ? 'check_circle' : 'info'} size={20} />
                <span>{picked.ok ? p.fbOk : p.fbNo}</span>
              </div>
            )}
          </div>

          {picked && (
            <div className="cup-actions">
              {!picked.ok && <Button variant="outline" onClick={() => setPick(null)}>Reintentar</Button>}
              <Button onClick={next}>{last ? 'Terminar' : 'Siguiente'}</Button>
            </div>
          )}
        </div>
      </div>
      {helpDlg}
    </div>
  )
}
