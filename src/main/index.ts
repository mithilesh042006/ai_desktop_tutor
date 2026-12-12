import { app, BrowserWindow, globalShortcut, ipcMain, screen, type IpcMainEvent, type IpcMainInvokeEvent } from 'electron'
import { IPC } from '../shared/ipc'
import type { OverlayState } from '../shared/types'
import * as authStorage from './auth-storage'
import { captureActiveDisplay } from './capture'
import { createMainWindow, createOverlayWindow, isAppUrl, moveOverlayToDisplay } from './windows'

app.setAppUserModelId('com.app.desktoptutor')

const HIDE_OVERLAY_SHORTCUT = 'CommandOrControl+Shift+H'

let mainWindow: BrowserWindow | null = null
let overlayWindow: BrowserWindow | null = null
let overlayState: OverlayState | null = null
let overlayVisible = true

/** Reject IPC from anything that isn't one of our own pages. */
function trusted(e: IpcMainEvent | IpcMainInvokeEvent): boolean {
  const url = e.senderFrame?.url ?? ''
  const ok = isAppUrl(url)
  if (!ok) console.warn('Blocked IPC from untrusted frame:', url)
  return ok
}

function fromMainWindow(e: IpcMainEvent | IpcMainInvokeEvent): boolean {
  return trusted(e) && !!mainWindow && e.sender.id === mainWindow.webContents.id
}

function applyOverlay() {
  if (!overlayWindow || overlayWindow.isDestroyed()) return
  if (overlayState?.displayId !== undefined) {
    const d = screen.getAllDisplays().find((x) => x.id === overlayState!.displayId)
    if (d) moveOverlayToDisplay(overlayWindow, d)
  }
  overlayWindow.webContents.send(IPC.overlayState, overlayState)
  const shouldShow = overlayVisible && overlayState !== null
  if (shouldShow && !overlayWindow.isVisible()) overlayWindow.showInactive() // never steal focus
  if (!shouldShow && overlayWindow.isVisible()) overlayWindow.hide()
}

function setOverlayVisible(visible: boolean) {
  overlayVisible = visible
  applyOverlay()
  mainWindow?.webContents.send(IPC.overlayVisibility, overlayVisible)
}

function registerIpc() {
  ipcMain.handle(IPC.authGet, (e, key: string) => (fromMainWindow(e) ? authStorage.getItem(key) : null))
  ipcMain.handle(IPC.authSet, (e, key: string, value: string) => {
    if (fromMainWindow(e)) authStorage.setItem(key, value)
  })
  ipcMain.handle(IPC.authRemove, (e, key: string) => {
    if (fromMainWindow(e)) authStorage.removeItem(key)
  })

  ipcMain.handle(IPC.captureScreen, async (e) => {
    if (!fromMainWindow(e)) throw new Error('Not allowed')
    return captureActiveDisplay()
  })

  ipcMain.on(IPC.overlayUpdate, (e, state: OverlayState | null) => {
    if (!fromMainWindow(e)) return
    overlayState = state
    applyOverlay()
  })
  ipcMain.on(IPC.overlaySetVisible, (e, visible: boolean) => {
    if (fromMainWindow(e)) setOverlayVisible(Boolean(visible))
  })
}

app.whenReady().then(() => {
  registerIpc()
  mainWindow = createMainWindow()
  overlayWindow = createOverlayWindow()
  overlayWindow.webContents.on('did-finish-load', applyOverlay)

  // Emergency hide/show for the overlay, works from any app.
  globalShortcut.register(HIDE_OVERLAY_SHORTCUT, () => setOverlayVisible(!overlayVisible))

  // Displays added/removed/rescaled: re-place the overlay.
  for (const ev of ['display-added', 'display-removed', 'display-metrics-changed'] as const) {
    screen.on(ev as 'display-added', () => applyOverlay())
  }

  mainWindow.on('closed', () => {
    mainWindow = null
    app.quit()
  })
})

app.on('will-quit', () => globalShortcut.unregisterAll())
app.on('window-all-closed', () => app.quit())

// Single instance: a second launch focuses the existing window.
if (!app.requestSingleInstanceLock()) {
  app.quit()
} else {
  app.on('second-instance', () => {
    if (mainWindow) {
      if (mainWindow.isMinimized()) mainWindow.restore()
      mainWindow.focus()
    }
  })
}
