/// <reference types="vite/client" />

interface Window {
  ipcRenderer: {
    on: (channel: string, callback: (...args: any[]) => void) => (() => void)
    send: (channel: string, ...args: any[]) => void
    invoke: (channel: string, ...args: any[]) => Promise<any>
  }
}
