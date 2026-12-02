import { useEffect, useRef } from 'react'

/**
 * Sonido de fondo de Crece conmigo (HU-PW-190).
 *
 * En el producto se reproduce en bucle el MP3 que subió el administrador. En el prototipo no hay archivos de audio,
 * así que se simula con una melodía suave generada en el navegador (Web Audio): notas de una escala pentatónica,
 * a volumen bajo, que se repiten mientras `activo` sea true. Arranca después de INICIAR (un clic del visitante,
 * así que el navegador lo permite), se detiene al silenciar, al terminar el juego y al salir de la página.
 */
const NOTAS = [523.25, 587.33, 659.25, 783.99, 880, 1046.5] // Do, Re, Mi, Sol, La, Do (pentatónica)
const MELODIA = [0, 2, 4, 3, 1, 2, 5, 4, 2, 3, 1, 0] // 12 pasos que se repiten

export function useSonidoFondo(activo: boolean) {
  const ctxRef = useRef<AudioContext | null>(null)
  useEffect(() => {
    if (!activo) return
    const Ctx = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
    if (!Ctx) return
    const ctx = ctxRef.current ?? (ctxRef.current = new Ctx())
    void ctx.resume()
    const master = ctx.createGain()
    master.gain.value = 0.05
    master.connect(ctx.destination)
    let paso = 0
    const tocar = () => {
      const t = ctx.currentTime
      const osc = ctx.createOscillator(), env = ctx.createGain()
      osc.type = 'sine'
      osc.frequency.value = NOTAS[MELODIA[paso % MELODIA.length]!]!
      env.gain.setValueAtTime(0, t)
      env.gain.linearRampToValueAtTime(1, t + 0.04)
      env.gain.exponentialRampToValueAtTime(0.001, t + 1.1)
      osc.connect(env).connect(master)
      osc.start(t); osc.stop(t + 1.2)
      paso++
    }
    tocar()
    const id = window.setInterval(tocar, 650)
    return () => { window.clearInterval(id); master.disconnect(); void ctx.suspend() }
  }, [activo])
  useEffect(() => () => { void ctxRef.current?.close() }, [])
}
