import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { Button, Checkbox, Icon } from '../../ui'
import { CIERRE_DEFECTO, PvDone, PvHeader, PvHelp, PvStart, useHelp, type PreviewProps } from '../preview/Shell'
import { DIFICULTADES, DURACIONES, INDICADORES, SERES, TOPE } from './catalogo'
import type { IndKey } from './catalogo'
import { animDe, arteDe, pose, SOL } from './arte'
import { PlacaSer } from './PlacaSer'
import { useSonidoFondo } from './sonido'
import './pv.css'

interface Cr {
  stage: number; day: number; good: number; t: number
  ind: Partial<Record<IndKey, number>>; zero: Partial<Record<IndKey, number>>
  slept: boolean; ov: null | 'stage' | 'help'; bubble: string; bubbleLeft: number
}
interface St { cr: Cr; started: boolean; done: boolean; fast: boolean; son: boolean }

/** Cuánto suma cada cuidado (dormir es una vez por noche y suma más). */
const SUMA: Record<IndKey, number> = { agua: 15, luz: 15, comida: 15, carino: 15, descanso: 40 }
/** Dormir suma 40 a Descanso hasta 100: el descanso no tiene máximo, solo el mínimo de 40 (ver TOPE en catalogo.ts). */
const dormir = (x: number) => Math.min(100, x + SUMA.descanso)
/** Desde aquí (fracción del día) es de noche. */
const NOCHE = 0.7
const LOWM: Record<IndKey, string> = { agua: 'Tengo sed', luz: 'Necesito luz', comida: 'Tengo hambre', carino: 'Quiero cariño', descanso: 'Tengo sueño' }
const HIM: Record<IndKey, string> = { agua: '¡Demasiada agua!', luz: '¡Demasiada luz!', comida: '¡Estoy lleno!', carino: '¡Ya fue mucho cariño!', descanso: '¡Ya descansé!' }

/** Pasado de cariño (más de 90) ya no quiere más: lo rechaza y la necesidad no sube. */
const harto = (cr: Cr) => (cr.ind.carino ?? 0) > 90
const RECHAZO = '¡Ya no quiero más cariño!'

function initCr(ser: string): Cr {
  const ind: Cr['ind'] = {}
  ;(Object.keys(SERES[ser].cons) as IndKey[]).forEach(k => { ind[k] = 60 })
  return { stage: 0, day: 1, good: 0, t: 0, ind, zero: {}, slept: false, ov: null, bubble: '', bubbleLeft: 0 }
}
// El acelerador ×4 es solo de la vista previa de administración: en el Portal WEB el día dura lo configurado.
const initSt = (ser: string, fast: boolean): St => ({ cr: initCr(ser), started: false, done: false, fast, son: true })

/** Un avance de 0,5 s de simulación (función pura). */
function tickCr(prev: Cr, ser: string, difName: string, dur: number, fast: boolean): Cr {
  const sv = SERES[ser], dif = DIFICULTADES[difName] ?? DIFICULTADES.Normal, need = DURACIONES[dur] ?? DURACIONES[8]
  const cr: Cr = { ...prev, ind: { ...prev.ind }, zero: { ...prev.zero } }
  if (cr.bubbleLeft > 0) { cr.bubbleLeft -= 1; if (cr.bubbleLeft === 0) cr.bubble = '' }
  const antes = cr.t
  cr.t += 0.5 * (fast ? 4 : 1) / dif[0]
  const duerme = cr.ind.descanso !== undefined
  // Al caer la noche, el animal avisa que es hora de dormir
  if (duerme && antes < NOCHE && cr.t >= NOCHE && cr.t < 1 && !cr.slept) { cr.bubble = '¡Ya es de noche! Es hora de dormir.'; cr.bubbleLeft = 6 }
  if (cr.t >= 1) {
    const ks = Object.keys(cr.ind) as IndKey[]
    // Fin del día (HU-PW-191): primero se evalúa con los valores antes del consumo y luego se aplica el consumo
    const ok = ks.every(k => cr.ind[k]! >= 40 && cr.ind[k]! <= TOPE[k])
    ks.forEach(k => { cr.ind[k] = Math.max(0, Math.round(cr.ind[k]! - sv.cons[k]! * dif[1])) })
    let help = false
    ks.forEach(k => { cr.zero[k] = cr.ind[k] === 0 ? (cr.zero[k] || 0) + 1 : 0; if (cr.zero[k]! >= 2) help = true })
    cr.day += 1; cr.t = 0; cr.slept = false
    if (ok) { cr.good += 1; if (cr.good >= need[cr.stage]) { cr.stage += 1; cr.good = 0; cr.ov = 'stage' } }
    if (help && cr.ov !== 'stage') cr.ov = 'help'
  }
  return cr
}

function careCr(prev: Cr, k: IndKey): Cr {
  if (prev.ov) return prev
  const cr: Cr = { ...prev, ind: { ...prev.ind }, zero: { ...prev.zero } }, night = cr.t >= NOCHE
  let bubble = ''
  if (k === 'luz' && night) bubble = 'De noche no hay sol. Espera a que amanezca.'
  else if (k === 'descanso') {
    if (!night) bubble = 'Solo puedo dormir de noche.'
    else if (cr.slept) bubble = 'Ya dormí esta noche.'
    else { cr.ind.descanso = dormir(cr.ind.descanso ?? 0); cr.slept = true }
  } else if (k === 'carino' && harto(cr)) bubble = RECHAZO
  else cr.ind[k] = Math.min(100, (cr.ind[k] ?? 0) + SUMA[k])
  cr.bubble = bubble; cr.bubbleLeft = bubble ? 5 : 0
  return cr
}

function estado(x: number, tope: number): { t: string; cls: string; icon: string } {
  if (x > tope) return { t: 'Demasiado', cls: 'ccp-ind--hi', icon: 'arrow_upward' }
  if (x >= 40) return { t: 'Equilibrado', cls: 'ccp-ind--ok', icon: 'check' }
  if (x >= 20) return { t: 'Bajo', cls: 'ccp-ind--lo', icon: 'arrow_downward' }
  return { t: 'Muy bajo', cls: 'ccp-ind--vlo', icon: 'warning' }
}

/** Vista previa jugable: «así lo verá el visitante». */
export function CrecePreview({ game, onClose, portal }: PreviewProps) {
  const c = game.crece
  const sv = SERES[c.ser]
  const help = useHelp()
  const [s, setS] = useState<St>(() => initSt(c.ser, !portal))
  const ovBtn = useRef<HTMLDivElement>(null)
  const sceneRef = useRef<HTMLDivElement>(null)
  /* Reacción del personaje ilustrado al cuidarlo: su dibujo de reacción (comer, cariño) o un salto, y el efecto del cuidado
     (corazones, gotas, brillo del sol o el icono). `feliz` guarda qué cuidado recibió mientras dura la reacción. */
  const [fx, setFx] = useState<{ k: IndKey; id: number } | null>(null)
  const [feliz, setFeliz] = useState<IndKey | 'rechazo' | null>(null)
  /** Cuenta cada cuidado para reiniciar la animación aunque se repita el mismo. */
  const [toque, setToque] = useState(0)
  /** Necesidad cuyo botón está señalado: su barra muestra dónde quedaría. */
  const [previa, setPrevia] = useState<IndKey | null>(null)
  const felizT = useRef<number | undefined>(undefined)
  useEffect(() => () => window.clearTimeout(felizT.current), [])
  const arte = arteDe(sv?.arte)
  // Precarga los sprites del ser vivo para que el cambio de estado no parpadee
  useEffect(() => { if (arte) Object.values(arte).forEach(u => { new Image().src = u }) }, [arte])

  const running = s.started && !s.done && !s.cr.ov && !help.open
  // Un único temporizador; se recrea solo cuando cambia si la simulación corre o la velocidad.
  useEffect(() => {
    if (!running || !sv) return
    const id = window.setInterval(() => {
      if (document.hidden) return
      setS(p => (p.cr.ov || p.done ? p : { ...p, cr: tickCr(p.cr, c.ser, c.dif, c.dur, p.fast) }))
    }, 500)
    return () => window.clearInterval(id)
  }, [running, s.fast, c.ser, c.dif, c.dur, sv])

  const ov = s.cr.ov
  useEffect(() => { if (ov) ovBtn.current?.querySelector("button")?.focus() }, [ov])
  // Sonido de fondo en bucle desde INICIAR hasta el final, salvo que el visitante lo silencie (HU-PW-190, escenario 7)
  useSonidoFondo(!!c.sonido && s.started && !s.done && s.son)

  if (!sv) return <p className="pv-muted">Elige el ser vivo para ver la vista previa.</p>

  const cr = s.cr
  const need = DURACIONES[c.dur] ?? DURACIONES[8]
  const dif = DIFICULTADES[c.dif] ?? DIFICULTADES.Normal
  const night = cr.t >= NOCHE
  const pers = (c.pers || '').trim() || c.ser
  const ks = Object.keys(cr.ind) as IndKey[]
  const fin = cr.stage >= 2
  // En la etapa final se celebra: el adulto se ve feliz aunque el consumo del último día haya bajado alguna necesidad
  const bad = !fin && ks.some(k => cr.ind[k]! < 20 || cr.ind[k]! > TOPE[k])
  const low = ks.find(k => cr.ind[k]! < 40), high = ks.find(k => cr.ind[k]! > TOPE[k])
  const bubble = cr.bubble || (high ? HIM[high] : low ? LOWM[low] : '')
  const st = Math.min(cr.stage, 2)
  const instr = (game.desc || '').trim() || 'Cuida a tu ser vivo: mantén sus necesidades en equilibrio para que crezca.'
  const patch = (o: Partial<St>) => setS(p => ({ ...p, ...o }))
  // VOLVER A JUGAR vuelve a la pantalla INICIAR (HU-PW-196, escenario 5) y conserva la elección del acelerador.
  const reset = () => setS(p => ({ ...initSt(c.ser, p.fast), son: p.son }))
  const duerme = night && cr.slept
  const cuidar = (k: IndKey) => {
    const sirvio = !cr.ov && !careCr(cr, k).bubble
    const rechaza = !cr.ov && k === 'carino' && harto(cr)
    setS(p => ({ ...p, cr: careCr(p.cr, k) }))
    if (rechaza && arte) {
      setToque(n => n + 1)
      setFeliz('rechazo')
      window.clearTimeout(felizT.current)
      felizT.current = window.setTimeout(() => setFeliz(null), 1800)
      return
    }
    if (!sirvio || !arte) return
    setToque(n => n + 1)
    setFx(f => ({ k, id: (f?.id ?? 0) + 1 }))
    setFeliz(k)
    window.clearTimeout(felizT.current)
    felizT.current = window.setTimeout(() => setFeliz(null), k === 'comida' || k === 'carino' ? 1800 : 900)
  }

  // Rostro del ser vivo sobre la placa redonda de los mensajes (si el ser vivo no tiene rostro, se usa la placa genérica)
  const placa = (tono: 'turquesa' | 'ambar', label: string, chica?: boolean) =>
    sv.img ? <div className={chica ? 'ccp-placa--chica' : undefined}><PlacaSer img={sv.img} tono={tono} label={label} /></div> : undefined

  if (s.done) {
    return (
      <div className="pv-stage">
        <PvHeader game={game} />
        <PvDone title="¡Terminaste el juego!" cierre={game.cierre.trim() || CIERRE_DEFECTO}
          medal={placa('turquesa', pers + ' ya es ' + sv.et[2].toLowerCase())}
          onReplay={reset} onHome={onClose} />
      </div>
    )
  }

  if (!s.started) {
    return (
      <div className="pv-stage">
        <PvHeader game={game} />
        <PvStart instr={instr} info={'Cada día dura ' + dif[0] + ' segundos'} onStart={() => patch({ started: true })}
          fig={placa('turquesa', pers + ' te espera para empezar')} />
      </div>
    )
  }

  // Capas de la escena ilustrada
  const reaccion = feliz === 'comida' || feliz === 'carino' || feliz === 'rechazo' ? feliz : null
  const poseAct = arte ? pose(arte, sv.arte!, st, fin ? Object.fromEntries(ks.map(k => [k, 60])) : cr.ind, duerme, reaccion) : { nombre: '', escala: 1, estado: 'feliz', propio: true }
  // Animación: la de la reacción si hay dibujo de reacción; si no, un salto al cuidarlo; si no, la de su estado
  const anim = feliz && !duerme && !poseAct.estado.startsWith('reaccion-') ? 'salto' : animDe(poseAct.estado)
  const sol = SOL[sv.arte ?? ''] ?? [50, 10]
  // Props: el plato (o comedero) cuenta cómo va la comida: vacío (falta), lleno (bien) o rebosante (demasiado).
  // Con el bebé, los objetos se dibujan más pequeños para que no se vean enormes a su lado.
  const props: [string, number][] = []
  if (arte) {
    if (arte.regadera) props.push(['regadera', -0.5])
    if (arte.juguete && !duerme) props.push(['juguete', -0.55])
    const cm = cr.ind.comida
    if (cm !== undefined && arte['comida-llena'])
      props.push([cm < 40 ? 'comida-vacia' : cm > 90 && arte['comida-rebosante'] ? 'comida-rebosante' : 'comida-llena', 0.5])
  }
  const propEscala = st === 0 ? 0.8 : 1
  const fxImg = fx && arte ? arte[fx.k === 'carino' ? 'carino-fx' : fx.k === 'agua' ? 'agua-fx' : ''] : undefined

  const top = pers + ' · Día ' + cr.day + ' · ' + (fin ? 'Etapa final' : sv.et[cr.stage] + ' · ' + cr.good + ' de ' + need[cr.stage] + ' días bien cuidados')
  const ovTitle = ov === 'help' ? '¡' + pers + ' te necesita!' : fin ? '¡' + pers + ' ya es adulto!' : '¡' + pers + ' creció! Ahora es ' + sv.et[cr.stage].toLowerCase()
  const ovTxt = ov === 'help' ? 'Intenta mantener sus necesidades en equilibrio: ni muy poco ni demasiado.' : (c.msgs[cr.stage - 1] || '').trim() || sv.msg[cr.stage - 1] || ''
  const ovBtnTxt = ov === 'help' ? 'REINTENTAR ETAPA' : fin ? 'TERMINAR' : 'CONTINUAR'
  const onOv = () => {
    if (ov === 'help') {
      const ind: Cr['ind'] = {}
      ks.forEach(k => { ind[k] = 60 })
      setS(p => ({ ...p, cr: { ...p.cr, ov: null, ind, zero: {}, good: 0 } }))
    } else if (fin) patch({ done: true })
    else setS(p => ({ ...p, cr: { ...p.cr, ov: null } }))
  }

  return (
    <div className="pv-stage ccp">
      <PvHeader game={game} onHelp={help.show} />
      <div className="ccp-top">
        <div className="ccp-top__t">{top}</div>
        {c.sonido && (
          <Button variant="outline" size="small" icon={s.son ? 'volume_up' : 'volume_off'} aria-pressed={s.son} onClick={() => patch({ son: !s.son })}>
            {s.son ? 'Sonido activado' : 'Sonido silenciado'}
          </Button>
        )}
        {!portal && <Checkbox label="Acelerar vista previa ×4 (solo administración)" checked={s.fast} onChange={e => patch({ fast: e.target.checked })} />}
      </div>

      <div className="ccp-day" role="progressbar" aria-label={night ? 'Progreso del día (noche)' : 'Progreso del día'} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(cr.t * 100)}>
        <div className={'ccp-day__fill' + (night ? ' ccp-day__fill--night' : '')} style={{ width: Math.round(cr.t * 100) + '%' }} />
      </div>

      <div ref={sceneRef} className={'ccp-scene' + (night ? ' ccp-scene--night' : '') + (arte ? ' ccp-scene--arte' : '')}>
        {arte ? (
          // Escena por capas: fondo día/noche → props → ser vivo → efectos. Todo en % del fondo 16:9, como los montajes de diseño.
          <div className="ccp-mundo" aria-hidden="true" style={{ '--sol-x': sol[0] + '%', '--sol-y': sol[1] + '%' } as CSSProperties}>
            <img className="ccp-fondo" src={arte.dia} alt="" />
            <img className="ccp-fondo ccp-fondo--noche" src={arte.noche} alt="" />
            {fx?.k === 'luz' && <span key={fx.id} className="ccp-sol-brillo" />}
            {props.map(([n, dx]) => <img key={n} className="ccp-capa ccp-prop" src={arte[n]} alt="" style={{ '--dx': dx, scale: propEscala } as CSSProperties} />)}
            <div className={'ccp-capa ccp-ser ccp-anim--' + anim + (bad && !poseAct.propio ? ' ccp-ser--bad' : '')}>
              <img key={poseAct.nombre + (feliz ? '-' + toque : '')} src={arte[poseAct.nombre]} alt="" style={{ scale: poseAct.escala }} />
              {duerme && !poseAct.propio && <span className="ccp-ser__zz"><span>z</span><span>z</span><span>Z</span></span>}
              {fx && !duerme && (fxImg
                ? <img key={fx.id} className="ccp-ser__fx ccp-ser__fx--img" src={fxImg} alt="" />
                : <span key={fx.id} className="ccp-ser__fx">{INDICADORES[fx.k][0]}</span>)}
            </div>
          </div>
        ) : (
          <>
            <div className={'ccp-being ccp-being--' + st + (bad ? ' ccp-being--bad' : '')} aria-hidden="true">{sv.g[st]}</div>
          </>
        )}
        {/* Día o noche también en texto, no solo con el fondo (HU-PW-192, accesibilidad) */}
        <div className={'ccp-momento' + (night ? ' ccp-momento--noche' : '')}><span aria-hidden="true">{night ? '🌙' : '☀️'}</span> {night ? 'Noche' : 'Día'}</div>
        <div className="ccp-bubble-slot" role="status">
          {bubble && !ov && <div className="ccp-bubble">{bubble}</div>}
        </div>
        <div className="ccp-stage-name">{sv.et[st] + (bad ? ' · necesita atención' : '')}</div>
        {ov && !(fin && ov === 'stage') && (
          <div className="ccp-ov">
            <div className="ccp-ov__card" role="dialog" aria-labelledby="ccp-ov-t" aria-describedby="ccp-ov-d">
              {placa(ov === 'help' ? 'ambar' : 'turquesa', ov === 'help' ? pers + ' necesita ayuda' : pers + ' creció', true)}
              <h3 className="ccp-ov__t" id="ccp-ov-t">{ovTitle}</h3>
              <p className="ccp-ov__d" id="ccp-ov-d">{ovTxt}</p>
              <div ref={ovBtn}><Button onClick={onOv}>{ovBtnTxt}</Button></div>
            </div>
          </div>
        )}
      </div>

      {fin && ov === 'stage' && (
        <div className="ccp-final" role="status">
          <Icon name="celebration" size={28} />
          <div className="ccp-final__txt">
            <div className="ccp-final__t">{'¡' + pers + ' ya es ' + sv.et[2].toLowerCase() + '!'}</div>
            <div className="ccp-final__d">{(c.msgs[1] || '').trim() || sv.msg[1] || ''}</div>
          </div>
          {/* Recibe el foco como la ventana de cambio de etapa (el overlay no se muestra en la etapa final) */}
          <div ref={ovBtn}><Button onClick={() => patch({ done: true })}>VER RESULTADO</Button></div>
        </div>
      )}

      {/* Cada necesidad con su acción: la barra marca la zona sana (40 a 90), cuánto suma el botón y cuánto baja al día.
          Al pasar o enfocar el botón, la barra muestra dónde quedaría, para decidir sin pasarse. */}
      <div className="ccp-inds">
        {ks.map(k => {
          const x = cr.ind[k]!, e = estado(x, TOPE[k]), nom = INDICADORES[k][0] + ' ' + INDICADORES[k][1]
          const dis = (k === 'luz' && night) || (k === 'descanso' && (!night || cr.slept))
          const suma = SUMA[k], baja = Math.round(sv.cons[k]! * dif[1])
          const prev = previa === k && !dis && !(k === 'carino' && harto(cr)) ? (k === 'descanso' ? dormir(x) : Math.min(100, x + suma)) : null
          const ahora = k === 'descanso' && night && !cr.slept
          const prevOk = prev !== null && prev >= 40 && prev <= TOPE[k]
          const sinTope = TOPE[k] >= 100
          return (
            <div key={k} className={'ccp-ind ' + e.cls}>
              <div className="ccp-ind__h">
                <span>{nom}</span>
                <span className="ccp-ind__v">{x}{prev !== null && <span className={'ccp-ind__prev' + (prevOk ? '' : ' ccp-ind__prev--mal')}>{' → ' + prev}</span>}</span>
              </div>
              <div className="ccp-bar" role="progressbar" aria-label={INDICADORES[k][1]} aria-valuemin={0} aria-valuemax={100} aria-valuenow={x} aria-valuetext={x + ' de 100, ' + e.t.toLowerCase() + (sinTope ? '. Lo sano es desde 40' : '. Lo sano es entre 40 y 90')}>
                <div className="ccp-bar__zona" style={sinTope ? { width: '60%' } : undefined} />
                <div className="ccp-bar__fill" style={{ width: x + '%' }} />
                {prev !== null && prev > x && <div className={'ccp-bar__prev' + (prevOk ? '' : ' ccp-bar__prev--mal')} style={{ left: x + '%', width: prev - x + '%' }} />}
              </div>
              <div className="ccp-bar__marcas" aria-hidden="true"><span style={{ left: '40%' }}>40</span>{!sinTope && <span style={{ left: '90%' }}>90</span>}</div>
              <div className="ccp-ind__s"><Icon name={e.icon} size={16} />{e.t}
                <span className="ccp-ind__baja">{'Baja ' + baja + ' por día'}</span></div>
              <Button variant={ahora ? 'fill' : 'outline'} size="small" className={'ccp-ind__btn' + (dis ? ' ccp-btn--dis' : '') + (ahora ? ' ccp-ind__btn--ahora' : '')} aria-disabled={dis || undefined}
                title={k === 'descanso' ? 'Solo de noche, una vez por noche. El descanso nunca es demasiado.' : undefined}
                onMouseEnter={() => setPrevia(k)} onMouseLeave={() => setPrevia(p => (p === k ? null : p))}
                onFocus={() => setPrevia(k)} onBlur={() => setPrevia(p => (p === k ? null : p))}
                onClick={() => cuidar(k)}>
                {INDICADORES[k][2] + ' +' + suma}
              </Button>
            </div>
          )
        })}
      </div>

      <PvHelp open={help.open} onClose={help.hide}><p className="pv-text">{instr}</p></PvHelp>
    </div>
  )
}
