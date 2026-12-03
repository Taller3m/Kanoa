export interface CuentoOpcion { t: string; ok: boolean }
/**
 * `img` es el nombre del archivo. En el prototipo, la imagen subida se guarda reducida en `imgSrc` junto con sus medidas
 * originales (`imgW` × `imgH`) y el encuadre en el marco 16:9: `imgAjuste` (llenar por defecto) y el punto visible `imgX`/`imgY` en %.
 */
export interface CuentoPagina {
  id: number; img: string; imgSrc?: string; imgW?: number; imgH?: number; imgAjuste?: 'llenar' | 'completa'; imgX?: number; imgY?: number
  audio?: string; texto: string; pregunta: string; opciones: CuentoOpcion[]; fbOk: string; fbNo: string
}
export interface CuentoData { paginas: CuentoPagina[] }
