import { BrowserWindow, screen, shell, type Display } from 'electron'
import { join } from 'node:path'

const preload = join(__dirname, '../preload/index.js')
const devUrl = process.env['ELECTRON_RENDERER_URL']

function load(win: BrowserWindow, page: 'index' | 'overlay') {
  if (devUrl) win.loadURL(`${devUrl}/${page}.html`)
  else win.loadFile(join(__dirname, `../renderer/${page}.html`))
}

/** Blocks navigation away from the app and opens external links in the browser. */
function harden(win: BrowserWindow) {
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith('https://')) shell.openExternal(url)
    return { action: 'deny' }
  })
  win.webContents.on('will-navigate', (e, url) => {
    if (!isAppUrl(url)) e.preventDefault()
  })
}

export function isAppUrl(url: string): boolean {
  if (devUrl) return url.startsWith(devUrl)
  return url.startsWith('file://')
}

const secureWebPrefs = {
  preload,
  contextIsolation: true,
  nodeIntegration: false,
  sandbox: true,
  webSecurity: true
} as const

export function createMainWindow(): BrowserWindow {
  const win = new BrowserWindow({
    width: 460,
    height: 760,
    minWidth: 380,
    minHeight: 520,
    title: 'Desktop Tutor',
    show: false,
    autoHideMenuBar: true,
    webPreferences: secureWebPrefs
  })
  // Keep the tutor window out of screenshots sent to the AI.
  win.setContentProtection(true)
  harden(win)
  win.once('ready-to-show', () => win.show())
  load(win, 'index')
  return win
}

export function createOverlayWindow(): BrowserWindow {
  const d = screen.getPrimaryDisplay()
  const win = new BrowserWindow({
    ...d.bounds,
    show: false,
    frame: false,
    transparent: true,
    resizable: false,
    movable: false,
    focusable: false,
    skipTaskbar: true,
    hasShadow: false,
    fullscreenable: false,
    alwaysOnTop: true,
    webPreferences: secureWebPrefs
  })
  win.setAlwaysOnTop(true, 'screen-saver')
  win.setIgnoreMouseEvents(true) // fully click-through: never blocks the app underneath
  win.setContentProtection(true) // don't let the overlay appear in AI screenshots
  win.setVisibleOnAllWorkspaces(true)
  harden(win)
  load(win, 'overlay')
  return win
}

export function moveOverlayToDisplay(win: BrowserWindow, display: Display) {
  const b = win.getBounds()
  const t = display.bounds
  if (b.x !== t.x || b.y !== t.y || b.width !== t.width || b.height !== t.height) {
    win.setBounds(t)
  }
}
