import { app, BrowserWindow, ipcMain, dialog, Tray, Menu } from 'electron'
import path from 'node:path'
import FtpServer from 'ftp-srv'
import os from 'os'

let win: BrowserWindow | null
let ftpServer: any = null
let tray: Tray | null = null
let isQuitting = false

function getLocalIp() {
  const interfaces = os.networkInterfaces()
  for (const name of Object.keys(interfaces)) {
    for (const iface of interfaces[name]!) {
      if (iface.family === 'IPv4' && !iface.internal) {
        return iface.address
      }
    }
  }
  return '127.0.0.1'
}

// The built directory structure
//
// ├─┬─┬ dist
// │ │ └── index.html
// │ │
// │ ├─┬ dist-electron
// │ │ ├── main.js
// │ │ └── preload.js
// │
process.env.DIST = path.join(__dirname, '../dist')
process.env.VITE_PUBLIC = app.isPackaged ? process.env.DIST : path.join(process.env.DIST, '../public')

function createTray() {
  try {
    const iconPath = path.join(process.env.VITE_PUBLIC!, '9swdd-fm513-001.ico')
    // 检查图标是否存在，如果不存在则不创建托盘以防止程序崩溃
    const fs = require('fs')
    if (!fs.existsSync(iconPath)) {
      console.warn('Tray icon not found at:', iconPath)
      return
    }
    
    tray = new Tray(iconPath)
    
    const contextMenu = Menu.buildFromTemplate([
    { 
      label: '显示窗口', 
      click: () => win?.show() 
    },
    { type: 'separator' },
    { 
      label: '退出程序', 
      click: () => {
        isQuitting = true
        app.quit()
      } 
    }
  ])

  tray.setToolTip('Quick FTP')
  tray.setContextMenu(contextMenu)
  tray.on('double-click', () => win?.show())
  } catch (err) {
    console.error('Failed to create tray:', err)
  }
}

function createWindow() {
  win = new BrowserWindow({
    width: 380,
    height: 650,
    resizable: false,
    frame: false,
    transparent: true,
    backgroundColor: '#00000000',
    hasShadow: false,
    icon: path.join(process.env.VITE_PUBLIC!, '9swdd-fm513-001.ico'),
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
    },
  })

  if (!tray) createTray()

  win.on('close', (event) => {
    console.log('Window close event triggered, isQuitting:', isQuitting)
    if (!isQuitting) {
      event.preventDefault()
      win?.webContents.send('request-close')
    }
  })

  if (process.env.VITE_DEV_SERVER_URL) {
    win.loadURL(process.env.VITE_DEV_SERVER_URL)
  } else {
    // win.loadFile('dist/index.html')
    win.loadFile(path.join(process.env.DIST!, 'index.html'))
  }
}

// Quit when all windows are closed, except on macOS. There, it's common
// for applications and their menu bar to stay active until the user quits
// explicitly with Cmd + Q.
app.on('window-all-closed', () => {
  // 对于托盘应用，所有窗口关闭时不直接退出，除非 isQuitting 为 true
  if (process.platform === 'darwin') {
    // macOS 常用逻辑
  }
})

app.on('activate', () => {
  // On OS X it's common to re-create a window in the app when the
  // dock icon is clicked and there are no other windows open.
  if (BrowserWindow.getAllWindows().length === 0) {
    createWindow()
  }
})

app.on('before-quit', async (e) => {
  if (ftpServer && !isQuitting) {
    e.preventDefault()
    isQuitting = true
    try {
      await ftpServer.close()
      ftpServer = null
    } catch (err) {
      console.error('Error closing FTP server during quit:', err)
    }
    app.quit()
  }
})

app.whenReady().then(createWindow)

// FTP Server Logic
ipcMain.handle('start-ftp', async (_event, config) => {
  try {
    if (ftpServer) {
      await ftpServer.close()
    }

    const { host, port, user, pass, root } = config
    const localIp = getLocalIp()
    const listenHost = '0.0.0.0'
    const pasvHost = host === '0.0.0.0' ? localIp : (host || '127.0.0.1')
    const serverUrl = `ftp://${listenHost}:${port || 2121}`

    console.log(`Starting FTP server on ${listenHost}:${port || 2121}, PASV IP: ${pasvHost}`)
    
    ftpServer = new FtpServer({
      url: serverUrl,
      anonymous: !user,
      greeting: 'Welcome to Quick FTP',
      pasv_url: pasvHost,
      pasv_min: 10000,
      pasv_max: 10100,
    })

    ftpServer.on('login', ({ username, password }: any, resolve: any, reject: any) => {
      // Use fs to check if path exists and we have access
      const fs = require('fs')
      const absoluteRoot = path.normalize(path.resolve(root))
      
      try {
        if (!fs.existsSync(absoluteRoot)) {
          return reject(new Error(`Path does not exist: ${absoluteRoot}`))
        }
        
        // Check read permissions
        fs.accessSync(absoluteRoot, fs.constants.R_OK)
        
        console.log(`Login attempt: ${username}, Root: ${absoluteRoot}`)
        
        if (!user) {
          resolve({ root: absoluteRoot, cwd: '/' })
        } else if (username === user && password === pass) {
          resolve({ root: absoluteRoot, cwd: '/' })
        } else {
          reject(new Error('Invalid username or password'))
        }
      } catch (err: any) {
        console.error(`Permission/Path error: ${err.message}`)
        reject(new Error(`Permission denied: ${err.message}`))
      }
    })

    ftpServer.on('client-error', ({ context, error }: any) => {
      console.error(`FTP Client Error: ${error.message}`, context)
      win?.webContents.send('ftp-log', `Client Error: ${error.message}`)
    })

    await ftpServer.listen()
    console.log('FTP Server is listening')
    return { success: true }
  } catch (error: any) {
    console.error('Failed to start FTP server:', error)
    return { success: false, error: error.message }
  }
})

ipcMain.handle('stop-ftp', async () => {
  if (ftpServer) {
    await ftpServer.close()
    ftpServer = null
    return { success: true }
  }
  return { success: false, error: 'Server not running' }
})

ipcMain.handle('get-local-ip', async () => {
  return getLocalIp()
})

ipcMain.handle('select-directory', async () => {
  const result = await dialog.showOpenDialog(win!, {
    properties: ['openDirectory']
  })
  if (result.canceled) {
    return null
  } else {
    return result.filePaths[0]
  }
})

// Window Controls
ipcMain.on('window-min', () => win?.minimize())
ipcMain.on('window-max', () => {
  if (win?.isMaximized()) {
    win.unmaximize()
  } else {
    win?.maximize()
  }
})
ipcMain.on('window-close', () => {
  console.log('IPC window-close received')
  win?.close()
})
ipcMain.on('window-hide', () => {
  console.log('IPC window-hide received')
  win?.hide()
})

ipcMain.on('window-quit', async () => {
  console.log('IPC window-quit received')
  isQuitting = true
  if (ftpServer) {
    try {
      await ftpServer.close()
      ftpServer = null
    } catch (err) {
      console.error('Error closing FTP server during quit:', err)
    }
  }
  app.quit()
})

ipcMain.on('resize-window', (_event, size) => {
  console.log('Main process received resize-window:', size)
  if (!win) return
  
  // 强制解除所有可能的尺寸限制
  win.setResizable(true)
  win.setMinimumSize(200, 200)
  win.setMaximumSize(5000, 5000)
  
  if (size === 'large') {
    win.setSize(420, 720, false)
  } else {
    win.setSize(380, 650, false)
  }
  
  win.setResizable(false)
  // 延迟一丁点时间再居中，确保尺寸已经应用
  setTimeout(() => {
    win?.center()
  }, 50)
})

ipcMain.on('resize-window-custom', (_event, { width, height }) => {
  console.log('Main process received resize-window-custom:', width, height)
  if (!win || !width || !height) return
  
  win.setResizable(true)
  win.setMinimumSize(200, 200)
  win.setMaximumSize(5000, 5000)
  
  win.setSize(width, height, false)
  win.setResizable(false)
  
  setTimeout(() => {
    win?.center()
  }, 50)
})
