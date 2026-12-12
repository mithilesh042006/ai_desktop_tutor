// IPC channel names. Kept in one place so main and preload can't drift apart.
export const IPC = {
  authGet: 'auth-storage:get',
  authSet: 'auth-storage:set',
  authRemove: 'auth-storage:remove',
  captureScreen: 'capture:screen',
  overlayUpdate: 'overlay:update',
  overlaySetVisible: 'overlay:set-visible',
  overlayState: 'overlay:state',
  overlayVisibility: 'overlay:visibility'
} as const
