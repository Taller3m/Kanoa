import { useId } from 'react'

/** Tono de la placa: turquesa para invitar o celebrar, ámbar cuando el ser vivo necesita ayuda (igual que juego-intentos.svg). */
const TONOS = { turquesa: ['#3DAABC', '#2E8B9A'], ambar: ['#F5C842', '#D29E27'] } as const
export type TonoPlaca = keyof typeof TONOS

/**
 * Rostro del ser vivo sobre la placa redonda de los mensajes del juego (mismo lenguaje que juego-iniciar.svg:
 * sombra en el piso, aro con luz y sombra planas, anillo punteado y brillo). El disco interior es blanco para que
 * el rostro conserve sus colores. Usa la clase kl-ck-sello para la animación de entrada de .pv-fig.
 */
export function PlacaSer({ img, tono = 'turquesa', label }: { img: string; tono?: TonoPlaca; label: string }) {
  const id = useId().replace(/:/g, '')
  const [c1, c2] = TONOS[tono]
  return (
    <div className="pv-fig" role="img" aria-label={label}>
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="44 24 152 172" aria-hidden="true">
        <defs>
          <clipPath id={`${id}-aro`}><circle cx="120" cy="104" r="56" /></clipPath>
          <clipPath id={`${id}-busto`}><circle cx="120" cy="104" r="45" /><rect x="59" y="0" width="122" height="104" /></clipPath>
        </defs>
        <ellipse cx="120" cy="175" rx="48" ry="7" fill="#082830" opacity="0.14" />
        <g className="kl-ck-sello">
          <circle cx="120" cy="104" r="56" fill={c1} />
          <g clipPath={`url(#${id}-aro)`}>
            <path fill="#082830" opacity="0.16" fillRule="evenodd" d="M40,24H200V184H40ZM110,96m-70,0a70,70 0 1 0 140,0a70,70 0 1 0 -140,0Z" />
            <path fill="#FFFFFF" opacity="0.22" fillRule="evenodd" d="M40,24H200V184H40ZM127,112m-72,0a72,72 0 1 0 144,0a72,72 0 1 0 -144,0Z" />
          </g>
          <circle cx="120" cy="104" r="53" fill="none" stroke="#FFFFFF" strokeOpacity="0.7" strokeWidth="1.4" strokeDasharray="2.4 3" strokeLinecap="round" />
          {/* disco interior con el rostro */}
          <circle cx="120" cy="104" r="47" fill={c2} />
          <circle cx="120" cy="104" r="45" fill="#FFFFFF" />
          {/* borde del disco detrás del personaje: encima cruzaría la cara de la parte que sobresale */}
          <circle cx="120" cy="104" r="45" fill="none" stroke="#082830" strokeOpacity="0.12" strokeWidth="2" />
          {/* el busto se recorta con el disco por abajo y sobresale por arriba (la cabeza sale de la placa) */}
          <image href={img} x="59" y="27" width="122" height="122" clipPath={`url(#${id}-busto)`} preserveAspectRatio="xMidYMid meet" />
        </g>
      </svg>
    </div>
  )
}
