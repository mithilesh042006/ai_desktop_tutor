import { contextBridge, ipcRenderer, type IpcRendererEvent } from 'electron'
import { IPC } from '../shared/ipc'
import type { OverlayState, TutorApi } from '../shared/types'

// Only these narrow functions reach the renderer. No raw ipcRenderer, no Node APIs.
const api: TutorApi = {
  authStorage: {
    getItem: (key) => ipcRenderer.invoke(IPC.authGet, String(key)),
    setItem: (key, value) => ipcRenderer.invoke(IPC.authSet, String(key), String(value)),
    removeItem: (key) => ipcRenderer.invoke(IPC.authRemove, String(key))
  },
  captureScreen: () => ipcRenderer.invoke(IPC.captureScreen),
  overlay: {
    update: (state) => ipcRenderer.send(IPC.overlayUpdate, state),
    setVisible: (visible) => ipcRenderer.send(IPC.overlaySetVisible, Boolean(visible)),
    onState: (cb) => {
      const listener = (_e: IpcRendererEvent, state: OverlayState | null) => cb(state)
      ipcRenderer.on(IPC.overlayState, listener)
      return () => ipcRenderer.removeListener(IPC.overlayState, listener)
    },
    onVisibility: (cb) => {
      const listener = (_e: IpcRendererEvent, visible: boolean) => cb(visible)
      ipcRenderer.on(IPC.overlayVisibility, listener)
      return () => ipcRenderer.removeListener(IPC.overlayVisibility, listener)
    }
  }
}

contextBridge.exposeInMainWorld('tutor', api)
