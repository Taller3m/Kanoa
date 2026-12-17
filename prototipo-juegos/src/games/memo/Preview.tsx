import { useEffect, useMemo, useRef, useState } from 'react'
import { Button, Icon, Message } from '../../ui'
import { CIERRE_DEFECTO, PvDone, PvHeader, PvHelp, PvStart, useHelp, type PreviewProps } from '../preview/Shell'
import { CaraEmo, emoTone } from './Cara'
import { DorsoK } from './Dorso'
import { MEMO_GRID, fixMemo, lvSync } from './defaults'
import { parOk } from './rules'
import type { MemoData, MemoItem } from './types'
import personaje from '../../assets/personaje-logro.svg?raw'
import figBronce from '../../assets/memoria/personaje-bronce.webp'
import figPlata from '../../assets/memoria/personaje-plata.webp'
import figOro from '../../assets/memoria/personaje-oro.webp'
import sinIntentos from '../../assets/juego-intentos.svg?raw'
import sinTiempo from '../../assets/juego-tiempo.svg?raw'
import './pv.css'

const cx = (...a: (string | false | null | undefined)[]) => a.filter(Boolean).join(' ')

interface Card { pid: number; side: 'a' | 'b' }
interface S {
  lv: number; deck: Card[]; started: boolean; openC: number[]; matched: number[]; errors: number; lock: boolean
  pairMsg: string; pairPause: boolean; allDone: boolean; done: boolean; lost: boolean; lostWhy: '' | 'tiempo' | 'errores'
  tLeft: number | null; say: string
}

const MEDAL = { Bronce: 'mep-medal--bronce', Plata: 'mep-medal--plata', Oro: 'mep-medal--oro' } as const
/** Personaje de cierre por medalla (misma línea gráfica que Crece conmigo); con oro sostiene la copa */
const MEDAL_FIG = { Bronce: figBronce, Plata: figPlata, Oro: figOro } as const

/** Mezcla Fisher-Yates de las cartas de las parejas completas del nivel (equivale a `deck`). */
function mkDeck(items: MemoItem[]): Card[] {
  const d: Card[] = []
  items.forEach((x, i) => { if (parOk(x)) { d.push({ pid: i, side: 'a' }); d.push({ pid: i, side: 'b' }) } })
  for (let i = d.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [d[i], d[j]] = [d[j]!, d[i]!] }
  return d
}

/** Vista previa jugable del juego «Memoria». */
export function MemoPreview({ game, onClose }: PreviewProps) {
  const base = useMemo<MemoData>(() => {
    const g = fixMemo(JSON.parse(JSON.stringify(game)))
    return lvSync(g.memo)
  }, [game])
  const lvs = base.lvs!
  const lvN = lvs.length
  const mkState = (lv: number): S => {
    const L = lvs[lv]!
    return {
      lv, deck: mkDeck(L.items), started: !L.tiempo.on, openC: [], matched: [], errors: 0, lock: false, pairMsg: '', pairPause: false,
      allDone: false, done: false, lost: false, lostWhy: '', tLeft: L.tiempo.on ? L.tiempo.min * 60 : null, say: '',
    }
  }
  const [s, setS] = useState<S>(() => mkState(0))
  const help = useHelp()
  const lvAt = s.lv
  const L = lvs[lvAt]!
  const items = L.items
  const lvMid = s.done && !s.lost && lvAt < lvN - 1
  const total = new Set(s.deck.map((x) => x.pid)).size
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)
  useEffect(() => () => { if (timer.current) clearTimeout(timer.current) }, [])

  /* Cuenta regresiva: en pausa con la ayuda abierta, el mensaje de pareja, el tablero resuelto o la pestaña oculta */
  const running = s.started && !s.done && !s.allDone && !s.pairPause && !help.open && s.tLeft != null
  useEffect(() => {
    if (!running) return
    const id = setInterval(() => {
      if (document.hidden) return
      setS((p) => {
        if (p.done || p.tLeft == null) return p
        const t = p.tLeft - 1
        return t <= 0
          ? { ...p, tLeft: 0, lost: true, lostWhy: 'tiempo', done: true, lock: false, openC: [], say: 'Se acabó el tiempo' }
          : { ...p, tLeft: t }
      })
    }, 1000)
    return () => clearInterval(id)
  }, [running])

  /* El foco pasa a CONTINUAR cuando aparece el mensaje de pareja */
  const goRef = useRef<HTMLDivElement>(null)
  useEffect(() => { if (s.pairPause) goRef.current?.querySelector("button")?.focus() }, [s.pairPause])

  const flip = (i: number) => {
    const p = s
    if (!p.started || help.open || p.pairPause || p.allDone || p.lock || p.done || p.openC.includes(i) || p.matched.includes(p.deck[i]!.pid)) return
    const o = [...p.openC, i]
    if (o.length < 2) { setS({ ...p, openC: o, pairMsg: '' }); return }
    const [a, b] = o as [number, number]
    if (p.deck[a]!.pid === p.deck[b]!.pid) {
      const pid = p.deck[a]!.pid
      const m = [...p.matched, pid]
      const fin = m.length === total
      const msg = ((base.msgModo === 'uno' ? base.msgGlobal : items[pid]!.msg) || '').trim().slice(0, 80) /* borradores viejos admitían 120 */
      setS({ ...p, openC: [], matched: m, pairMsg: msg, pairPause: !fin && !!msg, allDone: fin, say: fin ? 'Encontraste todas las parejas' : 'Pareja encontrada' })
    } else {
      const e = p.errors + 1
      setS({ ...p, openC: o, errors: e, lock: true, say: 'No es una pareja' })
      timer.current = setTimeout(() => {
        const lost = base.intentos.on && e >= base.intentos.n
        setS((q) => q.done ? q : { ...q, openC: [], lock: false, lost, lostWhy: lost ? 'errores' : '', done: lost, say: lost ? 'Se acabaron los intentos' : '' })
      }, 1000)
    }
  }

  const nextLv = () => setS(mkState(lvAt + 1))
  const replay = () => { if (timer.current) clearTimeout(timer.current); setS(mkState(0)) }

  /* Medalla: Bronce/Plata en niveles intermedios, Oro al terminar */
  const medalName = lvMid ? (lvN === 3 ? (['Bronce', 'Plata'] as const)[lvAt]! : 'Plata') : 'Oro'
  /* El nombre de la medalla va en la cinta del personaje; con nivel el texto es más largo y baja de tamaño */
  const cinta = `MEDALLA DE ${medalName.toUpperCase()}${lvN > 1 ? ` · NIVEL ${lvAt + 1}` : ''}`
  const figura = personaje.replace('{{IMG}}', MEDAL_FIG[medalName]).replace('{{T}}', cinta)
    .replace('{{FS}}', lvN > 1 ? '10' : '13').replace('{{DY}}', lvN > 1 ? '-0.9' : '0')
  const instr = (game.desc || '').trim() || 'Voltea dos cartas a la vez y encuentra todas las parejas.'
  const mmin = L.tiempo.on ? L.tiempo.min : 0

  const lvLine = (lvN > 1 ? `Nivel ${lvAt + 1} de ${lvN} · ` : '') + `Parejas: ${s.matched.length} de ${total} · Errores: ${s.errors}${base.intentos.on ? ` de ${base.intentos.n}` : ''}`
  const cols = MEMO_GRID[L.parejas]?.[1] ?? 4
  /* Columnas por ancho (--c1 amplio … --c4 celular) y las filas que salen con cada una (--r1 … --r4): con las filas el CSS
     achica las cartas para que el tablero quepa en el alto de la pantalla. En celular, desde 6 parejas van 4 columnas:
     con 3, 8 parejas serían 6 filas y obligaban a desplazarse. */
  const nCards = s.deck.length
  const colsAt = [cols, Math.min(cols, 6), Math.min(cols, 4), nCards >= 12 ? Math.min(cols, 4) : Math.min(cols, 3)]
  const wrapVars: Record<string, number> = {}
  colsAt.forEach((k, i) => { wrapVars[`--c${i + 1}`] = k; wrapVars[`--r${i + 1}`] = Math.ceil(nCards / k) })
  /* Alto disponible para el tablero (--mep-alto): lo que queda del marco (ventana de vista previa, que crece hasta su
     max-height, o la pantalla en el Portal WEB) debajo del borde superior del tablero. Se mide porque lo de arriba
     (títulos, contador) cambia de alto según el ancho y el nombre del juego. */
  const wrapRef = useRef<HTMLDivElement>(null)
  const inGame = s.started && !s.done && nCards > 0
  useEffect(() => {
    const w = wrapRef.current
    if (!inGame || !w) return
    const medir = () => {
      const dlg = w.closest('dialog')
      const marco = dlg ?? w.closest<HTMLElement>('.pw-juego')
      let alto: number
      if (dlg) {
        const body = w.closest<HTMLElement>('.ds-modal__body')
        const maxH = parseFloat(getComputedStyle(dlg).maxHeight) || window.innerHeight * 0.9
        const padB = body ? parseFloat(getComputedStyle(body).paddingBottom) : 0
        alto = maxH - (w.getBoundingClientRect().top - dlg.getBoundingClientRect().top + (body?.scrollTop ?? 0)) - padB
      } else {
        const top = marco ? w.getBoundingClientRect().top - marco.getBoundingClientRect().top : 0
        alto = window.innerHeight - top - 32
      }
      w.style.setProperty('--mep-alto', `${Math.floor(alto)}px`)
    }
    medir()
    const ro = new ResizeObserver(medir)
    const prev = w.previousElementSibling
    ro.observe(w.parentElement!)
    if (prev) ro.observe(prev)
    window.addEventListener('resize', medir)
    return () => { ro.disconnect(); window.removeEventListener('resize', medir) }
  }, [inGame, s.lv])
  const tl = s.tLeft
  const warn = tl != null && tl <= 15
  const tot = L.tiempo.min * 60

  const faceOf = (c: Card) => {
    const it = items[c.pid]!
    const f = (c.side === 'a' || it.b.tipo === 'Igual') ? it.a : it.b
    const isNom = f.tipo === 'Nombre'
    const emo = f.tipo === 'Emoción'
    const useImg = emo && base.rep === 'Imagen'
    const txt = isNom ? it.a.v : emo ? (useImg ? `Imagen · ${f.img || ''}` : f.v) : f.tipo === 'Imagen' ? `Imagen · ${f.v}` : f.tipo === 'Audio' ? 'Audio' : f.v
    const cara = emo && !useImg ? f.v : ''
    return { txt, cara, audio: f.tipo === 'Audio', img: f.tipo === 'Imagen' ? (f.img || '') : '' }
  }

  const gameBody = () => {
    if (!s.deck.length) return <Message type="prevent">Completa al menos una pareja para ver la vista previa.</Message>
    return (
      <div className="mep-play">
        <div className="mep-stats">
          <span className="t-body-md">{lvLine}</span>
          {tl != null && (
            <span role="timer" aria-label="Tiempo restante" className={cx('mep-timer', warn && 'mep-timer--warn')}>
              <Icon name={warn ? 'warning' : 'timer'} size={20} />{Math.floor(tl / 60)}:{String(tl % 60).padStart(2, '0')}
            </span>
          )}
        </div>
        {tl != null && <div className={cx('mep-bar', warn && 'mep-bar--warn')} aria-hidden="true"><div style={{ width: `${tot ? Math.round(tl / tot * 100) : 0}%` }} /></div>}
        <div className="mep-wrap" ref={wrapRef} style={wrapVars}>
          <div className="mep-grid" role="group" aria-label="Tablero de cartas" inert={s.pairPause}>
            {s.deck.map((c, i) => {
              const mt = s.matched.includes(c.pid)
              const up = s.openC.includes(i) || mt
              const f = faceOf(c)
              const label = f.audio ? 'Audio' : f.txt
              const name = mt ? `Carta ${i + 1}, emparejada: ${label}` : up ? `Carta ${i + 1}, mostrando ${label}` : `Carta ${i + 1}, boca abajo`
              return (
                <button key={i} type="button" className={cx('mep-card', up && 'mep-card--up', mt && 'mep-card--ok')} aria-label={name}
                  aria-disabled={mt || up || s.lock || undefined} onClick={() => flip(i)}>
                  <span className="mep-card__in" aria-hidden="true">
                    <span className={cx('mep-face mep-face--back', base.dorso && 'mep-face--back-img')}>
                      {base.dorso ? <img className="mep-dorso-img" src={base.dorso} alt="" /> : <DorsoK />}
                    </span>
                    <span className={cx('mep-face mep-face--front', f.cara ? cx('mep-face--emo', emoTone(f.cara)) : `mep-hue--${c.pid % 7}`, f.img && 'mep-face--img')}>
                      {f.img && <img className="mep-face__img" src={f.img} alt="" />}
                                            {f.audio && <Icon name="music_note" size={28} />}
                      {f.cara && <CaraEmo emo={f.cara} className="mep-emo__cara" />}
                      {!f.img && <span className={f.cara ? 'mep-emo__nombre' : undefined}>{f.txt}</span>}
                      {mt && <span className="mep-face__ok"><Icon name="check" size={18} /></span>}
                    </span>
                  </span>
                </button>
              )
            })}
          </div>
          {s.pairPause && (
            <div className="mep-pause">
              <div className="mep-pause__box" role="status" ref={goRef}>
                <h3 className="t-title-lg mep-h">¡Lo lograste!</h3>
                {s.pairMsg && <p className="t-body-md mep-p">{s.pairMsg}</p>}
                {tl != null && <p className="t-body-sm mep-muted">El tiempo está en pausa mientras lees.</p>}
                <Button onClick={() => setS({ ...s, pairPause: false, pairMsg: '' })}>CONTINUAR</Button>
              </div>
            </div>
          )}
        </div>
        {s.allDone && (
          <div className="mep-banner" role="status">
            <div className="mep-banner__txt">
              <Icon name="check_circle" size={28} />
              <div>
                <div className="t-title-md">{lvN > 1 && lvAt < lvN - 1 ? `¡Superaste el nivel ${lvAt + 1}!` : '¡Encontraste todas las parejas!'}</div>
                {s.pairMsg && <div className="t-body-md mep-p">{s.pairMsg}</div>}
              </div>
            </div>
            <Button onClick={() => setS({ ...s, allDone: false, done: true })}>VER RESULTADO</Button>
          </div>
        )}
      </div>
    )
  }

  const doneTitle = s.lost ? (s.lostWhy === 'tiempo' ? 'Se acabó el tiempo' : 'Se acabaron los intentos') : lvMid ? `¡Superaste el nivel ${lvAt + 1}!` : '¡Terminaste el juego!'
  const doneCierre = s.lost ? 'Puedes volver a intentarlo cuando quieras.'
    : lvMid ? `En el nivel ${lvAt + 2} tendrás ${lvs[lvAt + 1]!.parejas} parejas por encontrar.` : ((game.cierre || '').trim() || CIERRE_DEFECTO)

  return (
    <div className="pv-stage" data-memo-cols={cols}>
      <PvHeader game={game} onHelp={help.show} />
      <div className="mep-sr" role="status" aria-live="polite">{s.say}</div>

      {!s.done && !s.started && (
        <PvStart instr={instr} info={`${lvN > 1 ? `Nivel ${lvAt + 1} · ` : ''}${L.parejas} parejas · ${mmin} ${mmin > 1 ? 'minutos' : 'minuto'}`}
          onStart={() => setS({ ...s, started: true })} />
      )}
      {!s.done && s.started && gameBody()}
      {s.done && (
        <PvDone title={doneTitle} cierre={doneCierre}
          medal={!s.lost ? (
            <div className="mep-medalbox">
              <div className={cx('mep-medal', MEDAL[medalName])}>
                <div className="mep-medal__fig" role="img"
                  aria-label={`Medalla de ${medalName.toLowerCase()}${lvN > 1 ? `, nivel ${lvAt + 1}` : ''}: personaje de KANOA LAB celebrando${medalName === 'Oro' ? ' con la copa' : ''}`}
                  dangerouslySetInnerHTML={{ __html: figura }} />
              </div>
            </div>
          ) : (
            <div className="mep-lost__fig" role="img"
              aria-label={s.lostWhy === 'tiempo' ? 'Sello con un reloj de arena: se acabó el tiempo' : 'Sello con una flecha circular: puedes volver a intentarlo'}
              dangerouslySetInnerHTML={{ __html: s.lostWhy === 'tiempo' ? sinTiempo : sinIntentos }} />
          )}
          onNext={lvMid ? nextLv : undefined} nextLabel={`IR AL NIVEL ${lvAt + 2}`}
          onReplay={lvMid ? undefined : replay} onHome={lvMid ? undefined : onClose} />
      )}

      <PvHelp open={help.open} onClose={help.hide}><p className="t-body-md mep-p">{instr}</p></PvHelp>
    </div>
  )
}

