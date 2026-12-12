// On-demand screen capture. Runs only in the main process (desktopCapturer is main-only).
import { desktopCapturer, screen } from 'electron'
import type { Screenshot } from '../shared/types'

const MAX_EDGE = 1600 // enough detail for UI text, keeps requests small
const JPEG_QUALITY = 70

/** Captures the display the mouse cursor is on. Our own windows are content-protected,
 *  so Windows leaves them out of the image. */
export async function captureActiveDisplay(): Promise<Screenshot> {
  const display = screen.getDisplayNearestPoint(screen.getCursorScreenPoint())
  const physW = Math.round(display.size.width * display.scaleFactor)
  const physH = Math.round(display.size.height * display.scaleFactor)
  const scale = Math.min(1, MAX_EDGE / Math.max(physW, physH))
  const thumbnailSize = { width: Math.round(physW * scale), height: Math.round(physH * scale) }

  const sources = await desktopCapturer.getSources({ types: ['screen'], thumbnailSize })
  const source =
    sources.find((s) => s.display_id === String(display.id)) ?? (sources.length === 1 ? sources[0] : undefined)
  if (!source || source.thumbnail.isEmpty()) {
    throw new Error('Could not capture the screen. Check Windows screen-capture permissions.')
  }

  const size = source.thumbnail.getSize()
  return {
    mime_type: 'image/jpeg',
    data: source.thumbnail.toJPEG(JPEG_QUALITY).toString('base64'),
    width: size.width,
    height: size.height,
    displayId: display.id
  }
}
