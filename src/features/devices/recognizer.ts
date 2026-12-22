// Dieses Modul zieht die Laufzeit des Bildmodells mit. Es wird nur per import() geladen, wenn ein Foto verglichen wird.
import * as ort from 'onnxruntime-web/wasm'
import wasmUrl from 'onnxruntime-web/ort-wasm-simd-threaded.wasm?url'
import { EMBEDDING_SIZE, encodeEmbedding } from './match'

/** DINOv2 small (Meta, Apache 2.0), auf 8 Bit verkleinert. Die Datei bleibt dauerhaft im Zwischenspeicher: Ein anderes Modell braucht einen neuen Dateinamen. */
const MODEL_URL = `${import.meta.env.BASE_URL}modelle/dinov2-small-q8.onnx`
const TOTAL_BYTES = 24_446_700 + 14_848_852

const INPUT = 224
/** Das Modell erwartet den mittleren Ausschnitt eines auf 256 Punkte verkleinerten Bildes. */
const CROP = INPUT / 256
const MEAN = [0.485, 0.456, 0.406] as const
const STD = [0.229, 0.224, 0.225] as const
const THUMB = 200
const THUMB_QUALITY = 0.7

export interface Capture {
  readonly embedding: string
  /** Kleines quadratisches Vorschaubild als Daten-Adresse. */
  readonly thumb: string
}

async function download(url: string, onBytes: (count: number) => void): Promise<Uint8Array<ArrayBuffer>> {
  const response = await fetch(url)
  if (!response.ok || !response.body) throw new Error(`Laden fehlgeschlagen (${response.status})`)
  const parts: Uint8Array<ArrayBuffer>[] = []
  const reader = response.body.getReader()
  for (;;) {
    const { done, value } = await reader.read()
    if (done) break
    parts.push(value)
    onBytes(value.length)
  }
  return new Uint8Array(await new Blob(parts).arrayBuffer())
}

async function createSession(onProgress: (percent: number) => void): Promise<ort.InferenceSession> {
  let loaded = 0
  const onBytes = (count: number) => {
    loaded += count
    onProgress(Math.min(100, Math.round((loaded / TOTAL_BYTES) * 100)))
  }
  const [wasm, model] = await Promise.all([download(wasmUrl, onBytes), download(MODEL_URL, onBytes)])
  // GitHub Pages erlaubt keine gemeinsam genutzten Speicherbereiche, deshalb ein Thread.
  ort.env.wasm.numThreads = 1
  ort.env.wasm.wasmBinary = wasm.buffer
  return ort.InferenceSession.create(model, { executionProviders: ['wasm'] })
}

let session: Promise<ort.InferenceSession> | null = null

/** Lädt das Modell einmal; nach einem Fehler beginnt der nächste Aufruf neu. */
export function loadModel(onProgress: (percent: number) => void = () => undefined): Promise<ort.InferenceSession> {
  session ??= createSession(onProgress).catch((error: unknown) => {
    session = null
    throw error
  })
  return session
}

function drawSquare(image: ImageBitmap, size: number, part: number): CanvasRenderingContext2D {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = size
  const context = canvas.getContext('2d', { willReadFrequently: true })
  if (!context) throw new Error('Zeichenfläche nicht verfügbar')
  const side = Math.min(image.width, image.height) * part
  context.imageSmoothingQuality = 'high'
  context.drawImage(image, (image.width - side) / 2, (image.height - side) / 2, side, side, 0, 0, size, size)
  return context
}

function toTensor(context: CanvasRenderingContext2D): ort.Tensor {
  const { data } = context.getImageData(0, 0, INPUT, INPUT)
  const area = INPUT * INPUT
  const values = new Float32Array(3 * area)
  for (let i = 0; i < area; i++) {
    for (let c = 0; c < 3; c++) values[c * area + i] = ((data[i * 4 + c] ?? 0) / 255 - (MEAN[c] ?? 0)) / (STD[c] ?? 1)
  }
  return new ort.Tensor('float32', values, [1, 3, INPUT, INPUT])
}

/** Vergleichswerte und Vorschaubild eines Fotos. Das Foto selbst verlässt das Gerät nicht. */
export async function capturePhoto(file: Blob, onProgress?: (percent: number) => void): Promise<Capture> {
  const model = await loadModel(onProgress)
  const image = await createImageBitmap(file)
  try {
    const result = await model.run({ pixel_values: toTensor(drawSquare(image, INPUT, CROP)) })
    const output = result['last_hidden_state']?.data as Float32Array | undefined
    if (!output) throw new Error('Das Modell hat kein Ergebnis geliefert')
    const thumb = drawSquare(image, THUMB, 1).canvas.toDataURL('image/jpeg', THUMB_QUALITY)
    return { embedding: encodeEmbedding(output.slice(0, EMBEDDING_SIZE)), thumb }
  } finally {
    image.close()
  }
}
