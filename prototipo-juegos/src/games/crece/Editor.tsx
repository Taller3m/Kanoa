import { useId } from 'react'
import type { EditorProps, Game } from '../types'
import { Accordion, Button, Chip, Icon, TextField } from '../../ui'
import { DIFICULTADES, DURACIONES, GRUPOS_SERES, INDICADORES, REGLAS_CRECE, SERES } from './catalogo'
import type { IndKey } from './catalogo'
import './crece.css'

/**
 * Paso 2 «Configuración» del juego «Crece conmigo».
 * Orden: primero la decisión principal (el ser vivo); después los ajustes agrupados por lo que cambian
 * (el personaje, el ritmo de la partida y el sonido); al final, plegadas, las reglas que no se configuran.
 */
export function CreceEditor({ game, update }: EditorProps) {
  const c = game.crece
  const sv = SERES[c.ser]
  const uid = useId()
  const set = (fn: (cc: Game['crece']) => void) => update(d => { fn(d.crece) })
  const dif = DIFICULTADES[c.dif] ?? DIFICULTADES.Normal
  const dur = DURACIONES[c.dur] ?? DURACIONES[8]
  const min = Math.max(1, Math.round(dur.reduce((a, b) => a + b, 0) * dif[0] / 60))
  const persPh = sv ? 'Ej. ' + (c.ser === 'Gato' ? 'Michi' : 'Lucas') : 'Ej. Simón'
  const difTxt = c.dif === 'Fácil' ? 'Las necesidades bajan más despacio.' : c.dif === 'Retador' ? 'Las necesidades bajan más rápido.' : 'Ritmo recomendado.'

  return (
    <div className="cc">
      <section className="cc-sec" aria-labelledby={`${uid}-ser`}>
        <div className="cc-sec__head">
          <h2 className="cc-h2 t-section" id={`${uid}-ser`}>Ser vivo <span className="cc-req" aria-hidden="true">*</span></h2>
          <p className="cc-help t-body-md">Elige la planta o el animal que el jugador va a cuidar. Sus etapas, necesidades e ilustraciones vienen definidas.</p>
        </div>
        {GRUPOS_SERES.map(([titulo, tp]) => (
          <div key={tp} className="cc-group" role="group" aria-labelledby={`${uid}-g-${tp}`}>
            <h3 className="cc-h3 t-title-sm" id={`${uid}-g-${tp}`}>{titulo}</h3>
            <div className="cc-grid">
              {Object.keys(SERES).filter(n => SERES[n].tipo === tp).map(n => {
                const x = SERES[n]
                const on = c.ser === n
                return (
                  <button key={n} type="button" aria-pressed={on} className={'cc-ser' + (on ? ' cc-ser--on' : '')} onClick={() => set(cc => { cc.ser = n })}>
                    <span className="cc-ico" style={{ background: `var(${x.c})` }} aria-hidden="true">{x.img ? <img src={x.img} alt="" /> : x.g[2]}</span>
                    <span className="cc-ser__txt">
                      <span className="cc-ser__n">{n}</span>
                      <span className="cc-ser__et">{x.et.join(' › ')}</span>
                      <span className="cc-ser__ind">{(Object.keys(x.cons) as IndKey[]).map(k => INDICADORES[k][0] + ' ' + INDICADORES[k][1]).join(' · ')}</span>
                    </span>
                    <Icon name={on ? 'check_circle' : 'radio_button_unchecked'} size={20} className="cc-ser__ok" />
                  </button>
                )
              })}
            </div>
          </div>
        ))}
      </section>

      <section className="cc-sec" aria-labelledby={`${uid}-aj`}>
        <div className="cc-sec__head">
          <h2 className="cc-h2 t-section" id={`${uid}-aj`}>Ajustes de la partida</h2>
          <p className="cc-help t-body-md">Todo es opcional: si no cambias nada, el juego usa los valores recomendados.</p>
        </div>

        <section className="cc-panel" aria-labelledby={`${uid}-pers`}>
          <div className="cc-panel__head">
            <h3 className="cc-h3 t-title-sm" id={`${uid}-pers`}><Icon name="badge" size={20} />Personaje</h3>
            <p className="cc-help t-body-md">Cómo se llama y qué dice el ser vivo al crecer.</p>
          </div>
          <TextField className="cc-w-name" label="Nombre" value={c.pers} maxLength={20} placeholder={persPh}
            help="Si lo dejas vacío, se usa el nombre del ser vivo." counter={`${c.pers.length}/20`}
            onChange={e => { const v = e.target.value; set(cc => { cc.pers = v }) }} />
          {sv ? (
            <div className="cc-msgs" role="group" aria-labelledby={`${uid}-msgs`}>
              <div className="cc-sub" id={`${uid}-msgs`}>Mensajes al crecer</div>
              <div className="cc-msgs__grid">
                {[1, 2].map(i => (
                  <TextField key={i} label={`Al pasar a ${sv.et[i]}`} value={c.msgs[i - 1] || ''} maxLength={150} placeholder={sv.msg[i - 1]}
                    help={c.msgs[i - 1] ? undefined : 'Vacío: se usa el mensaje sugerido.'} counter={`${(c.msgs[i - 1] || '').length}/150`}
                    onChange={e => { const v = e.target.value; set(cc => { cc.msgs[i - 1] = v }) }} />
                ))}
              </div>
            </div>
          ) : (
            <p className="cc-help t-body-sm">Elige un ser vivo para escribir sus mensajes al crecer.</p>
          )}
        </section>

        <section className="cc-panel" aria-labelledby={`${uid}-ritmo`}>
          <div className="cc-panel__head">
            <h3 className="cc-h3 t-title-sm" id={`${uid}-ritmo`}><Icon name="schedule" size={20} />Ritmo de la partida</h3>
            <p className="cc-help t-body-md">Qué tan rápido pasa el tiempo y cuántos días dura el juego.</p>
          </div>
          <div className="cc-ritmo">
            <div role="group" aria-labelledby={`${uid}-dif`} className="cc-opcion">
              <div className="cc-sub" id={`${uid}-dif`}>Dificultad</div>
              <div className="cc-chips">
                {Object.keys(DIFICULTADES).map(t => <Chip key={t} active={t === c.dif} onClick={() => set(cc => { cc.dif = t })}>{t}</Chip>)}
              </div>
              <p className="cc-help t-body-sm" aria-live="polite">{difTxt}</p>
            </div>
            <div role="group" aria-labelledby={`${uid}-dur`} className="cc-opcion">
              <div className="cc-sub" id={`${uid}-dur`}>Duración</div>
              <div className="cc-chips">
                {[6, 8, 12].map(n => <Chip key={n} active={n === c.dur} onClick={() => set(cc => { cc.dur = n })}>{n + ' días'}</Chip>)}
              </div>
              <p className="cc-help t-body-sm">Días bien cuidados para pasar de etapa: {dur.join(' y ')}.</p>
            </div>
          </div>
          <p className="cc-resumen t-body-sm" aria-live="polite">
            <Icon name="timer" size={18} />
            <span>Partida de unos <strong>{min} minutos</strong>: cada día dura {dif[0]} segundos.</span>
          </p>
        </section>

        <section className="cc-panel" aria-labelledby={`${uid}-son`}>
          <div className="cc-panel__head">
            <h3 className="cc-h3 t-title-sm" id={`${uid}-son`}><Icon name="music_note" size={20} />Sonido de fondo</h3>
            <p className="cc-help t-body-md">Música o ambiente propio de KANOA LAB (por ejemplo, creado con IA) para no depender de derechos de autor. Se repite durante el juego y el jugador puede silenciarlo. MP3, máximo 5 MB.</p>
          </div>
          {!c.sonido ? (
            <div><Button variant="outline" icon="add" onClick={() => set(cc => {
              cc.sonido = 'sonido-fondo-' + (cc.ser || 'juego').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '') + '.mp3'
            })}>AÑADIR AUDIO</Button></div>
          ) : (
            <div className="cc-audio">
              <span className="cc-audio__ico" aria-hidden="true"><Icon name="music_note" size={20} /></span>
              <span className="cc-audio__n">{c.sonido}</span>
              <button type="button" className="cc-audio__rm" aria-label="Quitar audio" title="Quitar audio" onClick={() => set(cc => { cc.sonido = '' })}>
                <Icon name="close" size={20} />
              </button>
            </div>
          )}
        </section>
      </section>

      <div className="cc-rules">
        <Accordion title="Reglas del juego (no se configuran)">
          <ul>{REGLAS_CRECE.map(r => <li key={r}>{r}</li>)}</ul>
        </Accordion>
      </div>
    </div>
  )
}
