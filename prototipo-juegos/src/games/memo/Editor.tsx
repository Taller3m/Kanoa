import { useEffect, useId, useRef, useState, type ChangeEvent, type ReactNode } from 'react'
import type { EditorProps } from '../types'
import { Button, ConfirmDialog, Icon, IconButton, Select, Switch, Tabs, TextField } from '../../ui'
import { EMOCIONES, repVisible } from './catalog'
import { CaraEmo, emoTone } from './Cara'
import { DorsoK } from './Dorso'
import {
  MEMO_MAX_NIVELES, MEMO_MODOS, MEMO_PAREJAS,
  blankItem, blankItemTipo, lvLoad, lvSync, memoNiveles, syncRep,
} from './defaults'
import { parOk } from './rules'
import type { MemoItem } from './types'
import './memo.css'

const cx = (...a: (string | false | null | undefined)[]) => a.filter(Boolean).join(' ')

/** Opción de grupo de radios nativos con aspecto de tarjeta o de píldora. */
function Opt({ name, checked, onChange, variant, children }: {
  name: string; checked: boolean; onChange: () => void; variant: 'card' | 'pill'; children: ReactNode
}) {
  return (
    <label className={cx('me-opt', `me-opt--${variant}`)}>
      <input type="radio" className="me-sr" name={name} checked={checked} onChange={onChange} />
      {children}
    </label>
  )
}

const Req = () => <span className="me-req" aria-hidden="true">*</span>

const MAX_IMG = 10 * 1024 * 1024
/** Largo máximo del mensaje al encontrar pareja: así cabe en la ventana del tablero sin desbordarse. */
const MAX_MSG = 80
const LADO_IMG = 480
/** Lee la imagen y la reduce a un lado máximo de 480 px: en la carta se ve pequeña y así el borrador sigue liviano. */
const leerImagen = (f: File) => new Promise<string>((res, rej) => {
  const url = URL.createObjectURL(f)
  const im = new Image()
  im.onload = () => {
    const k = Math.min(1, LADO_IMG / Math.max(im.naturalWidth, im.naturalHeight))
    const c = document.createElement('canvas')
    c.width = Math.max(1, Math.round(im.naturalWidth * k)); c.height = Math.max(1, Math.round(im.naturalHeight * k))
    c.getContext('2d')?.drawImage(im, 0, 0, c.width, c.height)
    URL.revokeObjectURL(url)
    res(c.toDataURL('image/webp', 0.85))
  }
  im.onerror = () => { URL.revokeObjectURL(url); rej(new Error('imagen ilegible')) }
  im.src = url
})

interface Confirmacion { title: string; msg: string; yes: () => void }

/** Paso 2 «Configuración» del juego «Memoria». */
export function MemoEditor({ game, update, toast }: EditorProps) {
  const uid = useId()
  const m = game.memo
  const lvI = m.lv || 0
  const lvs = memoNiveles(m)
  const lvLow = `nivel ${lvI + 1}`
  const rep = m.rep || 'Emoji'
  const msgModo = m.msgModo || 'cada'
  const cada = msgModo === 'cada'
  const contNow = m.modo === 'Idénticos' ? (m.items[0]?.a.tipo || 'Imagen') : null
  const [cf, setCf] = useState<Confirmacion | null>(null)
  const ask = (title: string, msg: string, yes: () => void) => setCf({ title, msg, yes })

  /* Carga de imagen de la carta A: un solo selector de archivos para toda la tabla; `imgK` es la pareja que lo abrió */
  const imgRef = useRef<HTMLInputElement>(null)
  const imgK = useRef(0)
  const pickImg = (k: number) => { imgK.current = k; imgRef.current?.click() }
  const onImg = async (e: ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0]
    e.target.value = ''
    if (!f) return
    if (!['jpg', 'jpeg', 'png'].includes((f.name.split('.').pop() ?? '').toLowerCase())) { toast('Formato no admitido. Usa .jpg, .jpeg o .png.', 'err'); return }
    if (f.size > MAX_IMG) { toast('La imagen supera los 10 MB.', 'err'); return }
    const k = imgK.current
    try {
      const src = await leerImagen(f)
      update((d) => { const o = d.memo.items[k]; if (o && o.a.tipo === 'Imagen') { o.a.v = f.name; o.a.img = src } })
    } catch { toast('No se pudo leer la imagen. Prueba con otro archivo.', 'err') }
  }

  /* Dorso de las cartas: solo .png; vacío = logo de Kanoa */
  const dorsoRef = useRef<HTMLInputElement>(null)
  const onDorso = async (e: ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0]
    e.target.value = ''
    if (!f) return
    if ((f.name.split('.').pop() ?? '').toLowerCase() !== 'png') { toast('Formato no admitido. El dorso debe ser una imagen .png.', 'err'); return }
    if (f.size > MAX_IMG) { toast('La imagen supera los 10 MB.', 'err'); return }
    try {
      const src = await leerImagen(f)
      update((d) => { d.memo.dorso = src; d.memo.dorsoNombre = f.name })
    } catch { toast('No se pudo leer la imagen. Prueba con otro archivo.', 'err') }
  }
  const quitarDorso = () => update((d) => { d.memo.dorso = ''; d.memo.dorsoNombre = '' })

  /* Límite de errores: texto local; se confirma al salir del campo o si es un número válido */
  const [nTxt, setNTxt] = useState(String(m.intentos.n))
  useEffect(() => { setNTxt(String(m.intentos.n)) }, [m.intentos.n])
  const setN = (n: number) => update((d) => { d.memo.intentos.n = n })
  const clampN = (v: string) => Math.max(1, Math.min(50, Number(v) || 1))

  /* Cambiar el tipo de emparejamiento vacía las parejas de todos los niveles (se conservan los mensajes);
     si ya hay alguna pareja diligenciada, se pide confirmación antes. */
  const setModo = (t: string) => {
    if (t === m.modo) return
    const go = () => update((d) => {
      const mm = d.memo
      mm.modo = t
      lvSync(mm)
      mm.lvs!.forEach((L) => { L.items = L.items.map((it) => ({ ...blankItem(t), msg: it.msg })) })
      lvLoad(mm, mm.lv!)
      if (!mm.rep) mm.rep = 'Emoji'
      syncRep(mm)
    })
    const conContenido = lvs.some((L) => L.items.some((it) => (it.a.v || '').trim() || it.a.img || (it.b.v || '').trim()))
    if (conContenido) {
      ask('Cambiar tipo de emparejamiento',
        `Ya configuraste parejas${lvs.length > 1 ? ' en tus niveles' : ''}. Si cambias a «${t}», se borrará el contenido de las parejas de todos los niveles; los mensajes se conservan. ¿Deseas continuar?`, go)
    } else go()
  }

  const setContenido = (t: string) => {
    if (t === contNow) return
    const go = () => update((d) => {
      const mm = d.memo
      lvSync(mm)
      mm.lvs!.forEach((L) => { L.items = L.items.map((it) => ({ a: { tipo: t, v: '' }, b: { tipo: 'Igual', v: '' }, msg: it.msg })) })
      lvLoad(mm, mm.lv!)
    })
    if (m.items.some((it) => (it.a.v || '').trim())) ask('Cambiar contenido', 'Se borrará el contenido de las parejas. ¿Deseas continuar?', go)
    else go()
  }

  const setRepImg = () => update((d) => { d.memo.rep = 'Imagen'; syncRep(d.memo) })
  const setRepEmoji = () => {
    if (rep === 'Emoji') return
    const go = () => update((d) => { d.memo.rep = 'Emoji'; d.memo.items.forEach((it) => { it.a.img = '' }); syncRep(d.memo) })
    if (m.items.some((it) => it.a.img)) ask('Cambiar representación', 'Se quitarán las imágenes cargadas. ¿Deseas continuar?', go)
    else go()
  }

  const setParejas = (n: number) => update((d) => {
    const mm = d.memo, it = mm.items
    const t0 = mm.modo === 'Idénticos' ? (it[0]?.a.tipo || 'Imagen') : null
    while (it.length < n) it.push(t0 ? blankItemTipo(t0) : blankItem(mm.modo))
    it.length = n
    mm.parejas = n
    syncRep(mm)
  })

  const pickLv = (i: number) => {
    if (i === lvI) return
    update((d) => { lvSync(d.memo); lvLoad(d.memo, i) })
  }
  const addLv = () => update((d) => {
    const mm = d.memo
    lvSync(mm)
    const prev = mm.lvs![mm.lvs!.length - 1]!
    const n = MEMO_PAREJAS.find((x) => x > prev.parejas) || 12
    const t0 = mm.modo === 'Idénticos' ? (prev.items[0]?.a.tipo || 'Imagen') : null
    mm.lvs!.push({
      parejas: n, items: Array.from({ length: n }, () => (t0 ? blankItemTipo(t0) : blankItem(mm.modo))),
      tiempo: JSON.parse(JSON.stringify(prev.tiempo)),
    })
    lvLoad(mm, mm.lvs!.length - 1)
    syncRep(mm)
  })
  const delLv = () => ask(`Quitar nivel ${lvI + 1}`, `¿Estás seguro de que deseas quitar el nivel ${lvI + 1}? Se borrarán sus parejas.`, () => update((d) => {
    const mm = d.memo
    lvSync(mm)
    mm.lvs!.splice(mm.lv!, 1)
    lvLoad(mm, Math.min(mm.lv!, mm.lvs!.length - 1))
  }))

  const totalCartas = `${m.parejas * 2} cartas`

  const paresHelp = ({
    'Idénticos': 'Configura la carta A de cada pareja; el sistema la duplica para formarla.' + (contNow === 'Imagen' ? ' Imágenes .jpg, .jpeg o .png de hasta 10 MB.' : ''),
    'Concepto – definición': 'Escribe el concepto en la carta A y su definición en la carta B.',
    'Imagen – texto': 'Sube la imagen en la carta A (.jpg, .jpeg o .png, hasta 10 MB) y escribe la palabra que la nombra en la carta B.',
  } as Record<string, string>)[m.modo]

  const IP = (k: number, fn: (it: MemoItem) => void) => update((d) => { fn(d.memo.items[k]!) })
  const contOpts: [string, string][] = [['Imagen', 'image'], ['Texto', 'text_fields'], ['Emoción', 'mood']]
  const tiempoOpts = [1, 2, 3, 5].map((n) => ({ value: String(n), label: n === 1 ? '1 minuto' : `${n} minutos` }))

  return (
    <div className="me">
      <h2 className="me-h2 t-section">Configuración del tablero</h2>

      <div role="radiogroup" aria-labelledby={`${uid}-modo`} className="me-group">
        <div className="me-label t-title-sm" id={`${uid}-modo`}>Tipo de emparejamiento <Req /></div>
        <div className="me-grid me-grid--modos">
          {MEMO_MODOS.map(([t, d]) => (
            <Opt key={t} name={`${uid}-modo`} variant="card" checked={t === m.modo} onChange={() => setModo(t)}>
              <span className="t-title-sm">{t}</span>
              <span className="me-muted t-body-sm">{d}</span>
            </Opt>
          ))}
        </div>
      </div>

      {m.modo === 'Idénticos' && (
        <div role="radiogroup" aria-labelledby={`${uid}-cont`} aria-describedby={`${uid}-cont-h`} className="me-group">
          <div className="me-label t-title-sm" id={`${uid}-cont`}>Contenido de las cartas <Req /></div>
          <div className="me-help t-body-sm" id={`${uid}-cont-h`}>Todas las parejas usan el mismo tipo de contenido.</div>
          <div className="me-row-wrap">
            {contOpts.map(([t, ic]) => (
              <Opt key={t} name={`${uid}-cont`} variant="pill" checked={t === contNow} onChange={() => setContenido(t)}>
                <Icon name={ic} size={18} />{t}
              </Opt>
            ))}
          </div>
        </div>
      )}

      {repVisible(m.modo) && (
        <div role="radiogroup" aria-labelledby={`${uid}-rep`} aria-describedby={`${uid}-rep-h`} className="me-group">
          <div className="me-label t-title-sm" id={`${uid}-rep`}>Representación de las emociones <Req /></div>
          <div className="me-grid me-grid--rep">
            <Opt name={`${uid}-rep`} variant="card" checked={rep === 'Emoji'} onChange={setRepEmoji}>
              <span className="t-title-sm"><span aria-hidden="true">😄</span> Emoji</span>
              <span className="me-muted t-body-sm">Usa el emoji del catálogo para cada emoción.</span>
            </Opt>
            <Opt name={`${uid}-rep`} variant="card" checked={rep === 'Imagen'} onChange={setRepImg}>
              <span className="t-title-sm"><Icon name="image" size={20} /> Imagen propia</span>
              <span className="me-muted t-body-sm">Carga una imagen de referencia por emoción.</span>
            </Opt>
          </div>
          <div className="me-help t-body-sm" id={`${uid}-rep-h`}>Se aplica a todo el juego. La emoción siempre se elige del catálogo.</div>
        </div>
      )}

      <div className="me-grid me-grid--lvdorso">
        <section className="me-panel" aria-labelledby={`${uid}-lv`}>
          <div>
            <h3 className="me-label t-title-sm" id={`${uid}-lv`}>Niveles de dificultad</h3>
            <p className="me-help t-body-sm">El nivel 1 es obligatorio; puedes agregar hasta 2 más. Cada nivel tiene sus parejas y su tiempo límite; el resto de la configuración es igual para todos.</p>
          </div>
          <div className="me-row-wrap">
            <Tabs pill label="Niveles de dificultad" value={String(lvI)} onChange={(id) => pickLv(Number(id))}
              tabs={lvs.map((_, i) => ({ id: String(i), label: `Nivel ${i + 1}${i === 0 ? ' *' : ''}` }))} />
            {lvs.length < MEMO_MAX_NIVELES && <Button variant="outline" icon="add" onClick={addLv}>AGREGAR NIVEL</Button>}
            {lvI > 0 && <Button variant="text" tone="error" icon="delete" onClick={delLv}>Quitar {lvLow}</Button>}
          </div>
        </section>

        <section className="me-panel" aria-labelledby={`${uid}-dorso`}>
          <div>
            <h3 className="me-label t-title-sm" id={`${uid}-dorso`}>Dorso de las cartas <span className="me-muted">(opcional)</span></h3>
            <p className="me-help t-body-sm" id={`${uid}-dorso-h`}>Se ve en las cartas boca abajo. Por defecto, el logo de Kanoa Lab; puedes usar una imagen .png de hasta 10 MB.</p>
          </div>
          <div className="me-dorso">
            <span className={cx('me-dorso__card', m.dorso && 'me-dorso__card--img')} aria-hidden="true">
              {m.dorso ? <img src={m.dorso} alt="" /> : <DorsoK className="me-dorso__k" />}
            </span>
            <div className="me-dorso__info">
              <span className="t-body-md me-file__t" title={m.dorsoNombre || undefined}>{m.dorso ? (m.dorsoNombre || 'Imagen propia') : 'Logo de Kanoa Lab'}</span>
              <div className="me-row-wrap">
                <Button variant="outline" icon="upload" aria-describedby={`${uid}-dorso-h`} onClick={() => dorsoRef.current?.click()}>
                  {m.dorso ? 'CAMBIAR IMAGEN' : 'CARGAR IMAGEN .PNG'}
                </Button>
                {m.dorso && <Button variant="text" icon="restart_alt" onClick={quitarDorso}>Usar el logo</Button>}
              </div>
            </div>
          </div>
        </section>
      </div>

      <div role="radiogroup" aria-labelledby={`${uid}-par`} aria-describedby={`${uid}-par-h`} className="me-group">
        <div className="me-label t-title-sm" id={`${uid}-par`}>Número de parejas <Req /> <span className="me-muted">· {lvLow}</span></div>
        <div className="me-row-wrap">
          {MEMO_PAREJAS.map((n) => (
            <Opt key={n} name={`${uid}-par`} variant="pill" checked={n === m.parejas} onChange={() => setParejas(n)}>{n}</Opt>
          ))}
        </div>
        <div className="me-help t-body-sm" id={`${uid}-par-h`}>{totalCartas}</div>
      </div>

      <div className="me-grid me-grid--cfg">
        <section className="me-panel">
          <Switch label={`Tiempo límite · ${lvLow}`} checked={m.tiempo.on} onChange={() => update((d) => { d.memo.tiempo.on = !d.memo.tiempo.on })} />
          {m.tiempo.on && (
            <div className="me-inline">
              <Select aria-label="Minutos de tiempo límite" className="me-w-select" options={tiempoOpts} value={String(m.tiempo.min)}
                onChange={(e) => { const x = Number(e.target.value); update((d) => { d.memo.tiempo.min = x }) }} />
              <span className="me-muted t-body-md">Cuenta regresiva visible para el jugador.</span>
            </div>
          )}
        </section>
        <section className="me-panel">
          <Switch label="Límite de errores" checked={m.intentos.on} onChange={() => update((d) => { d.memo.intentos.on = !d.memo.intentos.on })} />
          {m.intentos.on && (
            <div className="me-inline">
              <TextField aria-label="Errores permitidos" className="me-w-num" type="number" min={1} max={50} value={nTxt}
                onChange={(e) => {
                  setNTxt(e.target.value)
                  const n = Number(e.target.value)
                  if (Number.isInteger(n) && n >= 1 && n <= 50) setN(n)
                }}
                onBlur={() => { const n = clampN(nTxt); setNTxt(String(n)); setN(n) }} />
              <span className="me-muted t-body-md">errores permitidos antes de perder.</span>
            </div>
          )}
        </section>
      </div>

      <section className="me-panel" aria-labelledby={`${uid}-msg`}>
        <div className="me-split">
          <div>
            <h3 className="me-label t-title-sm" id={`${uid}-msg`}>Mensaje al encontrar una pareja <span className="me-muted">(opcional)</span></h3>
            <p className="me-help t-body-sm">Se muestra cada vez que el jugador encuentra una pareja.</p>
          </div>
          <div role="radiogroup" aria-labelledby={`${uid}-msg`} className="me-seg">
            <Opt name={`${uid}-msgm`} variant="pill" checked={msgModo === 'uno'} onChange={() => update((d) => { d.memo.msgModo = 'uno' })}>Mismo para todas</Opt>
            <Opt name={`${uid}-msgm`} variant="pill" checked={cada} onChange={() => update((d) => { d.memo.msgModo = 'cada' })}>Uno por pareja</Opt>
          </div>
        </div>
        {msgModo === 'uno' && (
          <div>
            <TextField aria-label="Mensaje al encontrar una pareja" aria-describedby={`${uid}-msg-h`} value={m.msgGlobal || ''} maxLength={MAX_MSG}
              placeholder="Ej. ¡Muy bien! Encontraste una pareja." size="medium"
              onChange={(e) => { const x = e.target.value; update((d) => { d.memo.msgGlobal = x }) }} />
            <div className="me-split me-help t-body-sm" id={`${uid}-msg-h`}>
              <span>Si lo dejas vacío, no se muestra ningún mensaje.</span><span>{(m.msgGlobal || '').length}/{MAX_MSG}</span>
            </div>
          </div>
        )}
        {cada && <p className="me-help t-body-sm">Escribe el mensaje de cada pareja en la tabla. Las parejas sin mensaje no muestran nada.</p>}
      </section>

      <div className="me-group">
        <h2 className="me-h2 t-section">Parejas del {lvLow}</h2>
        <p className="me-help t-body-md">{paresHelp}</p>
      </div>
      <div className={cx('me-table', cada && 'me-table--cada')} role="table" aria-label={`Parejas del ${lvLow}`}>
        <div className="me-tr me-tr--head" role="row">
          <div role="columnheader">Pareja</div><div role="columnheader">Carta A</div><div role="columnheader">Carta B</div>
          {cada && <div role="columnheader">Mensaje al encontrarla</div>}
        </div>
        {m.items.map((it, k) => {
          const ok = parOk(it)
          const n = k + 1
          return (
            <div className="me-tr" role="row" key={k}>
              <div className="me-td me-td--n" role="cell">
                <span className={cx('me-dot', ok ? 'me-dot--ok' : 'me-dot--no')} role="img" aria-label={ok ? 'Pareja completa' : 'Pareja incompleta'} />
                <span className="t-title-sm">{n}</span>
              </div>
              <div className="me-td" role="cell">
                <span className="me-lbl" aria-hidden="true">Carta A</span>
                <div className="me-carta">{cartaA(it, k)}</div>
              </div>
              <div className="me-td" role="cell">
                <span className="me-lbl" aria-hidden="true">Carta B</span>
                <div className="me-carta">{cartaB(it, k)}</div>
              </div>
              {cada && (
                <div className="me-td" role="cell">
                  <span className="me-lbl" aria-hidden="true">Mensaje al encontrarla</span>
                  <TextField aria-label={`Mensaje de la pareja ${n}`} aria-describedby={`${uid}-msg-${k}`} value={it.msg} maxLength={MAX_MSG} placeholder="Ej. ¡Bien! Encontraste la alegría."
                    onChange={(e) => { const x = e.target.value; IP(k, (o) => { o.msg = x }) }} />
                  <span className="me-help me-count t-body-sm" id={`${uid}-msg-${k}`}>{it.msg.length}/{MAX_MSG}</span>
                </div>
              )}
            </div>
          )
        })}
      </div>
      <p className="me-help t-body-sm">Al iniciar el juego, el sistema duplica y mezcla las cartas en el tablero de forma aleatoria.</p>

      <input ref={imgRef} type="file" hidden tabIndex={-1} aria-hidden="true" accept=".jpg,.jpeg,.png,image/jpeg,image/png" onChange={onImg} />
      <input ref={dorsoRef} type="file" hidden tabIndex={-1} aria-hidden="true" accept=".png,image/png" onChange={onDorso} />
      <ConfirmDialog open={!!cf} title={cf?.title ?? ''} message={cf?.msg ?? ''}
        onCancel={() => setCf(null)} onConfirm={() => { const y = cf?.yes; setCf(null); y?.() }} />
    </div>
  )

  function cartaA(it: MemoItem, k: number): ReactNode {
    const n = k + 1
    const t = it.a.tipo
    if (t === 'Texto') {
      return <TextField aria-label={`Texto de la carta A, pareja ${n}`} value={it.a.v} maxLength={60}
        placeholder={m.modo === 'Concepto – definición' ? 'Ej. Bogotá' : 'Texto de la carta'}
        onChange={(e) => { const x = e.target.value; IP(k, (o) => { o.a.v = x }) }} />
    }
    if (t === 'Imagen') {
      if (!it.a.v) {
        return (
          <button type="button" className="me-file" aria-label={`AÑADIR IMAGEN, pareja ${n}`} onClick={() => pickImg(k)}>
            <Icon name="add_photo_alternate" size={18} /><span className="me-file__t">AÑADIR IMAGEN</span>
          </button>
        )
      }
      return (
        <div className="me-img">
          {it.a.img
            ? <img className="me-img__thumb" src={it.a.img} alt={`Imagen de la pareja ${n}`} />
            : <span className="me-img__thumb me-img__thumb--none" aria-hidden="true"><Icon name="image" size={24} /></span>}
          <span className="me-file__t me-grow t-body-md" title={it.a.v}>{it.a.v}</span>
          <IconButton icon="upload" label={`Cambiar imagen, pareja ${n}`} onClick={() => pickImg(k)} />
          <IconButton icon="close" label={`Quitar imagen, pareja ${n}`} className="me-danger" onClick={() => IP(k, (o) => { o.a.v = ''; o.a.img = '' })} />
        </div>
      )
    }
    if (t === 'Audio') {
      const lbl = it.a.v ? it.a.v : (t === 'Audio' ? 'AÑADIR AUDIO' : 'AÑADIR IMAGEN')
      return (
        <button type="button" className={cx('me-file', it.a.v && 'me-file--set')} aria-label={it.a.v ? `Quitar ${it.a.v}, pareja ${n}` : `${lbl}, pareja ${n}`}
          onClick={() => IP(k, (o) => { o.a.v = o.a.v ? '' : (o.a.tipo === 'Audio' ? `audio-pareja-${n}.mp3` : `imagen-pareja-${n}.png`) })}>
          <Icon name={it.a.v ? 'close' : 'add'} size={18} /><span className="me-file__t">{lbl}</span>
        </button>
      )
    }
    if (t === 'Emoción') {
      return (
        <>
          <Select aria-label={`Emoción de la pareja ${n}`} className="me-grow" placeholder="Selecciona una emoción" value={it.a.v}
            options={EMOCIONES.map((e) => ({ value: e, label: e }))}
            onChange={(e) => { const x = e.target.value; IP(k, (o) => { o.a.v = x }) }} />
          {rep === 'Emoji' && !!it.a.v && (
            <span className={cx('me-emo', emoTone(it.a.v))} role="img" aria-label={it.a.v} title={it.a.v}><CaraEmo emo={it.a.v} /></span>
          )}
          {rep === 'Imagen' && (
            <button type="button" className={cx('me-file me-file--emo', it.a.img && 'me-file--set')}
              aria-label={it.a.img ? `Quitar ${it.a.img}, pareja ${n}` : `AÑADIR IMAGEN, pareja ${n}`}
              onClick={() => IP(k, (o) => { o.a.img = o.a.img ? '' : `emocion-${n}.png` })}>
              <Icon name={it.a.img ? 'close' : 'add'} size={18} /><span className="me-file__t">{it.a.img || 'AÑADIR IMAGEN'}</span>
            </button>
          )}
        </>
      )
    }
    return null
  }

  function cartaB(it: MemoItem, k: number): ReactNode {
    const t = it.b.tipo
    if (t === 'Igual') return <span className="me-muted t-body-sm">Igual a la carta A (se duplica automáticamente)</span>
    if (t === 'Nombre') return <span><strong className="t-title-sm">{it.a.v || '—'}</strong><span className="me-muted t-body-sm"> · nombre de la emoción (automático)</span></span>
    if (t === 'Texto') {
      return <TextField aria-label={`Texto de la carta B, pareja ${k + 1}`} className="me-grow" value={it.b.v} maxLength={80}
        placeholder={m.modo === 'Concepto – definición' ? 'Ej. Capital de Colombia' : 'Ej. Café'}
        onChange={(e) => { const x = e.target.value; IP(k, (o) => { o.b.v = x }) }} />
    }
    return null
  }
}
