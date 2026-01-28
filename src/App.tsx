import { useState, useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import { 
  Play, 
  Square, 
  FolderOpen, 
  Globe, 
  Terminal,
  X,
  Minus,
  Languages,
  Copy,
  Check,
  Settings,
  Zap,
  RotateCcw
} from 'lucide-react'
import { motion, AnimatePresence } from 'framer-motion'
import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

interface FtpConfig {
  host: string
  port: number
  user: string
  pass: string
  root: string
}

function App() {
  const { t, i18n } = useTranslation()
  const [config, setConfig] = useState<FtpConfig>({
    host: '127.0.0.1',
    port: 2121,
    user: '',
    pass: '',
    root: ''
  })
  const [isRunning, setIsRunning] = useState(false)
  const [logs, setLogs] = useState<string[]>([])
  const [error, setError] = useState<string | null>(null)
  const [copied, setCopied] = useState(false)
  const [showSettings, setShowSettings] = useState(false)
  const [opacity, setOpacity] = useState(85)
  const [perfMode, setPerfMode] = useState(false)
  const [customWidth, setCustomWidth] = useState(400)
  const [customHeight, setCustomHeight] = useState(600)
  const [showExitModal, setShowExitModal] = useState(false)
  const [mousePos, setMousePos] = useState({ x: 0, y: 0 })
  const [reflectionOpacity, setReflectionOpacity] = useState(0)
  const [exitPreference, setExitPreference] = useState<'hide' | 'quit' | null>(() => {
    return (localStorage.getItem('exitPreference') as 'hide' | 'quit') || null
  })
  const [dontRemind, setDontRemind] = useState(() => {
    return localStorage.getItem('dontRemind') === 'true'
  })

  // Persistence for config
  useEffect(() => {
    const initApp = async () => {
      // Get local IP for default host if no saved config
      let localIp = '127.0.0.1'
      if (window.ipcRenderer) {
        try {
          localIp = await window.ipcRenderer.invoke('get-local-ip')
        } catch (e) {
          console.error('Failed to get local IP', e)
        }
      }

      const saved = localStorage.getItem('ftpConfig')
      if (saved) {
        try {
          const parsed = JSON.parse(saved)
          // If the saved host is 127.0.0.1 or empty, try to use the fresh local IP
          if (!parsed.host || parsed.host === '127.0.0.1' || parsed.host === '0.0.0.0') {
            parsed.host = localIp
          }
          setConfig(parsed)
        } catch (e) {
          console.error('Failed to parse saved config', e)
          setConfig(prev => ({ ...prev, host: localIp }))
        }
      } else {
        setConfig(prev => ({ ...prev, host: localIp }))
      }
    }

    initApp()
  }, [])

  useEffect(() => {
    localStorage.setItem('ftpConfig', JSON.stringify(config))
  }, [config])

  useEffect(() => {
    localStorage.setItem('exitPreference', exitPreference || '')
    localStorage.setItem('dontRemind', dontRemind.toString())
  }, [exitPreference, dontRemind])

  useEffect(() => {
    if (error) {
      const timer = setTimeout(() => setError(null), 4000)
      return () => clearTimeout(timer)
    }
  }, [error])

  useEffect(() => {
    if (!window.ipcRenderer) return
    const unsubscribe = window.ipcRenderer.on('ftp-log', (message: string) => {
      addLog(message)
    })
    
    const unsubscribeClose = window.ipcRenderer.on('request-close', () => {
      handleClose()
    })

    return () => {
      unsubscribe()
      unsubscribeClose()
    }
  }, [exitPreference, dontRemind])

  const handleClose = () => {
    if (dontRemind && exitPreference) {
      if (exitPreference === 'hide') {
        window.ipcRenderer?.send('window-hide')
      } else {
        window.ipcRenderer?.send('window-quit')
      }
    } else {
      setShowExitModal(true)
    }
  }

  const confirmExit = (action: 'hide' | 'quit') => {
    if (dontRemind) {
      setExitPreference(action)
    }
    setShowExitModal(false)
    if (action === 'hide') {
      window.ipcRenderer?.send('window-hide')
    } else {
      window.ipcRenderer?.send('window-quit')
    }
  }

  const handleOpacityChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setOpacity(parseInt(e.target.value))
  }

  const togglePerfMode = () => {
    setPerfMode(!perfMode)
  }

  const handleCustomResize = () => {
    console.log('Renderer sending resize-window-custom:', customWidth, customHeight)
    if (window.ipcRenderer) {
      window.ipcRenderer.send('resize-window-custom', { width: customWidth, height: customHeight })
    }
  }

  const handleResetSize = () => {
    console.log('Renderer sending resize-window: default')
    setCustomWidth(380)
    setCustomHeight(650)
    if (window.ipcRenderer) {
      window.ipcRenderer.send('resize-window', 'default')
    }
  }

  const copyToClipboard = () => {
    const addr = `ftp://${config.host === '0.0.0.0' ? '127.0.0.1' : config.host}:${config.port}`
    navigator.clipboard.writeText(addr)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  const addLog = (msg: string) => {
    setLogs(prev => [`[${new Date().toLocaleTimeString()}] ${msg}`, ...prev].slice(0, 50))
  }

  const handleStart = async () => {
    if (!config.root) {
      setError(t('select_path'))
      return
    }
    setError(null)
    if (!window.ipcRenderer) return
    try {
      const result = await window.ipcRenderer.invoke('start-ftp', config)
      if (result.success) {
        setIsRunning(true)
        addLog(t('server_started', { host: config.host === '0.0.0.0' ? '127.0.0.1' : config.host, port: config.port }))
      } else {
        setError(t('start_failed', { error: result.error }))
      }
    } catch (e: any) {
      setError(t('start_failed', { error: e.message }))
    }
  }

  const handleStop = async () => {
    if (!window.ipcRenderer) return
    try {
      const result = await window.ipcRenderer.invoke('stop-ftp')
      if (result.success) {
        setIsRunning(false)
        addLog(t('server_stopped'))
      } else {
        setError(t('stop_failed', { error: result.error }))
      }
    } catch (e: any) {
      setError(t('stop_failed', { error: e.message }))
    }
  }

  const handleSelectDir = async () => {
    if (!window.ipcRenderer) return
    try {
      const path = await window.ipcRenderer.invoke('select-directory')
      if (path) {
        setConfig(prev => ({ ...prev, root: path }))
      }
    } catch (e) {
      console.error('Failed to select directory', e)
    }
  }

  const toggleLanguage = () => {
    i18n.changeLanguage(i18n.language === 'zh' ? 'en' : 'zh')
  }

  const handleMouseMove = (e: React.MouseEvent) => {
    if (perfMode) return
    const rect = e.currentTarget.getBoundingClientRect()
    const x = e.clientX - rect.left
    const y = e.clientY - rect.top
    setMousePos({ x, y })

    // Increase opacity when mouse is near edges
    const edgeThreshold = 100
    const isNearEdge = 
      x < edgeThreshold || 
      x > rect.width - edgeThreshold || 
      y < edgeThreshold || 
      y > rect.height - edgeThreshold
    
    setReflectionOpacity(isNearEdge ? 1 : 0)
  }

  return (
    <div 
      onMouseMove={handleMouseMove}
      onMouseLeave={() => setReflectionOpacity(0)}
      className="relative w-full h-screen text-white select-none overflow-hidden font-sans"
      style={{ 
        background: `rgba(8, 8, 8, ${opacity / 100})`,
        transition: perfMode ? 'none' : 'background 0.3s ease'
      }}
    >
      {/* iOS 26 Liquid Glass Background */}
      <div className="absolute inset-0 z-0 overflow-hidden pointer-events-none">
        {!perfMode && (
          <>
            {/* Fine Edge Reflection - Follows mouse exactly on the border */}
            <div 
              className="glass-border-reflection"
              style={{ 
                '--x': `${mousePos.x}px`,
                '--y': `${mousePos.y}px`,
                opacity: reflectionOpacity 
              } as any}
            />

            {/* Colorful Parallax Depth Orbs */}
            <div className="absolute inset-0 overflow-hidden opacity-30">
              <motion.div 
                animate={{ 
                  x: (mousePos.x / 1000 - 0.5) * -60,
                  y: (mousePos.y / 1000 - 0.5) * -60,
                }}
                transition={{ type: "spring", damping: 40, stiffness: 120 }}
                className="absolute top-[5%] left-[5%] w-[500px] h-[500px] rounded-full bg-purple-600/10 liquid-orb" 
              />
              <motion.div 
                animate={{ 
                  x: (mousePos.x / 1000 - 0.5) * 80,
                  y: (mousePos.y / 1000 - 0.5) * 80,
                }}
                transition={{ type: "spring", damping: 50, stiffness: 100 }}
                className="absolute bottom-[10%] right-[5%] w-[450px] h-[450px] rounded-full bg-orange-500/10 liquid-orb" 
              />
              <motion.div 
                animate={{ 
                  x: (mousePos.x / 1000 - 0.5) * -30,
                  y: (mousePos.y / 1000 - 0.5) * -30,
                }}
                transition={{ type: "spring", damping: 30, stiffness: 150 }}
                className="absolute top-[30%] left-[30%] w-[400px] h-[400px] rounded-full bg-indigo-900/20 liquid-orb" 
              />
              <motion.div 
                animate={{ 
                  x: (mousePos.x / 1000 - 0.5) * 40,
                  y: (mousePos.y / 1000 - 0.5) * 40,
                }}
                transition={{ type: "spring", damping: 45, stiffness: 130 }}
                className="absolute bottom-[20%] left-[10%] w-[350px] h-[350px] rounded-full bg-purple-900/15 liquid-orb" 
              />
            </div>
          </>
        )}
        {/* Film Grain/Noise Overlay */}
        <div className="absolute inset-0 opacity-[0.03] pointer-events-none" style={{ backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noiseFilter'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.65' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noiseFilter)'/%3E%3C/svg%3E")` }}></div>
      </div>

      <div className="relative z-10 w-full h-full flex flex-col px-6 pt-4 pb-8 backdrop-blur-[1px]">
        {/* Toast Notification */}
        <AnimatePresence>
          {error && (
            <motion.div 
              initial={{ opacity: 0, y: -20, x: '-50%' }}
              animate={{ opacity: 1, y: 0, x: '-50%' }}
              exit={{ opacity: 0, scale: 0.9, x: '-50%' }}
              className="toast-container"
            >
              <div className="toast-content flex items-center gap-3">
                <div className="w-1.5 h-1.5 rounded-full bg-red-500 animate-pulse" />
                <p className="text-red-400 text-[10px] font-black uppercase tracking-wider">{error}</p>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Title Bar */}
        <div className="h-16 flex items-center justify-between px-2 drag-region">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-xl bg-white/10 flex items-center justify-center backdrop-blur-xl border border-white/20 shadow-lg">
              <Globe className="w-4.5 h-4.5 text-white" />
            </div>
            <div className="flex flex-col">
              <span className="text-[11px] font-black tracking-[0.25em] opacity-90 uppercase leading-none">Quick FTP</span>
              <span className="text-[8px] font-black tracking-widest opacity-20 uppercase mt-1">DESIGN BY CHENJ</span>
            </div>
          </div>
          <div className="flex items-center gap-4 no-drag">
            <motion.button 
              whileHover={perfMode ? {} : { scale: 1.1, rotate: 90 }}
              whileTap={perfMode ? {} : { scale: 0.9 }}
              onClick={() => setShowSettings(true)}
              className="w-10 h-10 rounded-xl bg-white/5 flex items-center justify-center backdrop-blur-xl border border-white/10 hover:bg-white/10 transition-colors"
            >
              <Settings className="w-5 h-5 text-white/60" />
            </motion.button>
            <div className="flex items-center gap-1">
              <motion.button 
                whileHover={perfMode ? {} : { scale: 1.1 }}
                whileTap={perfMode ? {} : { scale: 0.9 }}
                onClick={() => window.ipcRenderer?.send('window-min')}
                className="w-10 h-10 rounded-xl bg-white/5 flex items-center justify-center backdrop-blur-xl border border-white/10 hover:bg-white/10 transition-colors"
              >
                <Minus className="w-4 h-4 text-white/60" />
              </motion.button>
              <motion.button 
                whileHover={perfMode ? {} : { scale: 1.1 }}
                whileTap={perfMode ? {} : { scale: 0.9 }}
                onClick={() => window.ipcRenderer?.send('window-close')}
                className="w-10 h-10 rounded-xl bg-red-500/10 flex items-center justify-center backdrop-blur-xl border border-red-500/20 hover:bg-red-500/20 transition-colors"
              >
                <X className="w-4 h-4 text-red-400" />
              </motion.button>
            </div>
          </div>
        </div>

        {/* Exit Modal */}
        <AnimatePresence>
          {showExitModal && (
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 z-[100] flex items-center justify-center p-6 bg-black/60 backdrop-blur-xl"
            >
              <motion.div 
                initial={{ scale: 0.9, y: 20 }}
                animate={{ scale: 1, y: 0 }}
                exit={{ scale: 0.9, y: 20 }}
                className="w-full max-w-[320px] liquid-glass rounded-[40px] p-8 flex flex-col gap-8 shadow-2xl border border-white/20 relative"
              >
                {/* Modal Header */}
                <div className="flex items-center justify-between w-full">
                  <h3 className="text-sm font-black tracking-[0.2em] uppercase opacity-40">{t('close_title')}</h3>
                  <motion.button 
                    whileHover={perfMode ? {} : { scale: 1.1, rotate: 90 }}
                    whileTap={perfMode ? {} : { scale: 0.9 }}
                    onClick={() => setShowExitModal(false)}
                    className="w-10 h-10 rounded-full bg-white/5 border border-white/10 flex items-center justify-center hover:bg-white/10 transition-colors"
                  >
                    <X className="w-5 h-5 text-white/60" />
                  </motion.button>
                </div>

                <div className="flex flex-col gap-4">
                  <p className="text-sm font-black leading-relaxed opacity-90 pr-4">
                    {t('close_message')}
                  </p>
                </div>

                <div className="flex flex-col gap-3">
                  <motion.button 
                    whileHover={perfMode ? {} : { scale: 1.02 }}
                    whileTap={perfMode ? {} : { scale: 0.98 }}
                    onClick={() => confirmExit('hide')}
                    className="w-full py-5 rounded-2xl bg-white text-black font-black text-[12px] uppercase tracking-[0.2em] shadow-lg"
                  >
                    {t('run_background')}
                  </motion.button>
                  <motion.button 
                    whileHover={perfMode ? {} : { scale: 1.02 }}
                    whileTap={perfMode ? {} : { scale: 0.98 }}
                    onClick={() => confirmExit('quit')}
                    className="w-full py-5 rounded-2xl bg-white/5 border border-white/10 hover:bg-white/10 text-white font-black text-[12px] uppercase tracking-[0.2em] transition-colors"
                  >
                    {t('exit_app')}
                  </motion.button>
                </div>

                <div 
                  onClick={() => setDontRemind(!dontRemind)}
                  className="flex items-center justify-center gap-3 cursor-pointer group pt-2"
                >
                  <div className={cn(
                    "w-5 h-5 rounded-lg border-2 flex items-center justify-center transition-all",
                    dontRemind ? "bg-white border-white" : "border-white/10 group-hover:border-white/30"
                  )}>
                    {dontRemind && <Check className="w-3.5 h-3.5 text-black stroke-[4px]" />}
                  </div>
                  <span className="text-[10px] font-black uppercase tracking-widest opacity-40 group-hover:opacity-60 transition-opacity">{t('dont_remind')}</span>
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Settings Modal */}
        <AnimatePresence>
          {showSettings && (
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 z-50 flex items-center justify-center p-6 bg-black/80 backdrop-blur-xl"
            >
              <motion.div 
                initial={{ scale: 0.9, y: 20 }}
                animate={{ scale: 1, y: 0 }}
                exit={{ scale: 0.9, y: 20 }}
                className="w-full max-w-[320px] liquid-glass rounded-[32px] p-6 flex flex-col gap-6 bg-zinc-900/90 border border-white/10 shadow-2xl"
              >
                <div className="flex items-center justify-between">
                  <h3 className="text-lg font-black tracking-tight uppercase">{t('settings')}</h3>
                  <button 
                    onClick={() => setShowSettings(false)}
                    className="w-8 h-8 rounded-full bg-white/5 flex items-center justify-center hover:bg-white/10 transition-colors"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                {/* Opacity */}
                <div className={cn("flex flex-col gap-3 transition-opacity", perfMode && "opacity-40 pointer-events-none")}>
                  <div className="flex items-center justify-between px-1">
                    <span className="text-[10px] font-black uppercase tracking-widest opacity-40">{t('opacity')}</span>
                    <span className="text-[10px] font-black opacity-80">{perfMode ? 100 : opacity}%</span>
                  </div>
                  <input 
                    type="range" 
                    min="20" 
                    max="100" 
                    value={perfMode ? 100 : opacity} 
                    onChange={handleOpacityChange}
                    disabled={perfMode}
                    className="w-full h-1.5 bg-white/10 rounded-full appearance-none cursor-pointer accent-white"
                  />
                </div>

                {/* Performance Mode */}
                <div 
                  onClick={togglePerfMode}
                  className="flex items-center justify-between p-4 rounded-2xl bg-white/5 border border-white/5 hover:bg-white/10 transition-colors cursor-pointer"
                >
                  <div className="flex items-center gap-3">
                    <Zap className={cn("w-4 h-4", perfMode ? "text-yellow-400" : "opacity-40")} />
                    <span className="text-[11px] font-black uppercase tracking-wider">{t('performance_mode')}</span>
                  </div>
                  <div className={cn(
                    "w-10 h-5 rounded-full p-1 transition-colors",
                    perfMode ? "bg-yellow-400" : "bg-white/10"
                  )}>
                    <motion.div 
                      animate={{ x: perfMode ? 20 : 0 }}
                      transition={perfMode ? { duration: 0 } : {}}
                      className="w-3 h-3 rounded-full bg-white shadow-sm"
                    />
                  </div>
                </div>

                {/* Window Size */}
                <div className="flex flex-col gap-3">
                  <div className="flex items-center justify-between px-1">
                    <span className="text-[10px] font-black uppercase tracking-widest opacity-40">{t('resolution')}</span>
                    <button 
                      onClick={handleResetSize}
                      className="flex items-center gap-1.5 text-[9px] font-black uppercase tracking-widest opacity-30 hover:opacity-100 transition-opacity group"
                    >
                      <RotateCcw className="w-3 h-3 group-active:rotate-[-180deg] transition-transform duration-500" />
                      {t('reset')}
                    </button>
                  </div>
                  
                  {/* Custom Size Inputs */}
                  <div className="flex items-center gap-2">
                    <div className="flex-1 flex items-center bg-white/5 border border-white/5 rounded-xl px-3 py-2 focus-within:border-white/20 transition-colors">
                      <span className="text-[9px] font-black opacity-30 uppercase mr-2">W</span>
                      <input 
                        type="number" 
                        value={customWidth}
                        onChange={(e) => setCustomWidth(parseInt(e.target.value) || 0)}
                        className="bg-transparent w-full text-[11px] font-black outline-none"
                      />
                    </div>
                    <div className="flex-1 flex items-center bg-white/5 border border-white/5 rounded-xl px-3 py-2 focus-within:border-white/20 transition-colors">
                      <span className="text-[9px] font-black opacity-30 uppercase mr-2">H</span>
                      <input 
                        type="number" 
                        value={customHeight}
                        onChange={(e) => setCustomHeight(parseInt(e.target.value) || 0)}
                        className="bg-transparent w-full text-[11px] font-black outline-none"
                      />
                    </div>
                    <button 
                      onClick={handleCustomResize}
                      className="w-10 h-10 rounded-xl bg-white/10 flex items-center justify-center hover:bg-white/20 transition-colors"
                    >
                      <Check className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* Exit Behavior Switch */}
                <div 
                  onClick={() => {
                    const next = exitPreference === 'hide' ? 'quit' : 'hide'
                    setExitPreference(next)
                    setDontRemind(true)
                  }}
                  className="flex items-center justify-between p-4 rounded-2xl bg-white/5 border border-white/5 hover:bg-white/10 transition-colors cursor-pointer"
                >
                  <div className="flex flex-col gap-0.5">
                    <span className="text-[11px] font-black uppercase tracking-wider">{t('minimize_to_tray')}</span>
                    <span className="text-[8px] font-bold opacity-30 uppercase tracking-widest">{t('on_window_close')}</span>
                  </div>
                  <div className={cn(
                    "w-10 h-5 rounded-full p-1 transition-colors",
                    (exitPreference === 'hide' && dontRemind) ? "bg-white" : "bg-white/10"
                  )}>
                    <motion.div 
                      animate={{ x: (exitPreference === 'hide' && dontRemind) ? 20 : 0 }}
                      className={cn(
                        "w-3 h-3 rounded-full shadow-sm",
                        (exitPreference === 'hide' && dontRemind) ? "bg-black" : "bg-white"
                      )}
                    />
                  </div>
                </div>

                <button 
                  onClick={() => setShowSettings(false)}
                  className="mt-2 w-full py-4 rounded-2xl bg-white text-black font-black text-[11px] uppercase tracking-widest hover:scale-[1.02] active:scale-[0.98] transition-all"
                >
                  {t('done')}
                </button>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        <main className="flex-1 px-2 flex flex-col overflow-hidden">
          <AnimatePresence mode="wait">
            {!isRunning ? (
              <motion.div 
                key="config"
                initial={{ opacity: 0, scale: 0.95, filter: 'blur(10px)' }}
                animate={{ opacity: 1, scale: 1, filter: 'blur(0px)' }}
                exit={{ opacity: 0, scale: 1.05, filter: 'blur(10px)' }}
                transition={{ duration: 0.6, ease: [0.2, 0.8, 0.2, 1] }}
                className="flex-1 flex flex-col gap-6 pt-2"
              >
                <div className="flex items-center justify-between">
                  <div className="flex flex-col">
                    <h1 className="text-3xl font-black tracking-tight bg-gradient-to-br from-white to-white/60 bg-clip-text text-transparent">{t('server_config')}</h1>
                    <div className="flex items-center gap-2 mt-2">
                      <div className="w-1.5 h-1.5 rounded-full bg-yellow-500/50 animate-pulse" />
                      <p className="text-[10px] opacity-40 uppercase tracking-[0.15em] font-bold">Ready to Launch</p>
                    </div>
                  </div>
                  <button onClick={toggleLanguage} className="p-4 liquid-glass rounded-2xl active:scale-90 transition-transform shadow-lg border-white/20">
                    <Languages className="w-5 h-5 opacity-80" />
                  </button>
                </div>

                <div className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <label className="text-[10px] opacity-30 font-black ml-1 uppercase tracking-widest">{t('host')}</label>
                      <input 
                        type="text" 
                        value={config.host}
                        onChange={e => setConfig(prev => ({ ...prev, host: e.target.value }))}
                        className="w-full glass-input px-5 py-4 text-xs font-bold focus:outline-none"
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-[10px] opacity-30 font-black ml-1 uppercase tracking-widest">{t('port')}</label>
                      <input 
                        type="number" 
                        value={config.port}
                        onChange={e => setConfig(prev => ({ ...prev, port: parseInt(e.target.value) }))}
                        className="w-full glass-input px-5 py-4 text-xs font-bold focus:outline-none"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <label className="text-[10px] opacity-30 font-black ml-1 uppercase tracking-widest">{t('username')}</label>
                      <input 
                        type="text" 
                        value={config.user}
                        onChange={e => setConfig(prev => ({ ...prev, user: e.target.value }))}
                        placeholder="Anonymous"
                        className="w-full glass-input px-5 py-4 text-xs font-bold focus:outline-none"
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-[10px] opacity-30 font-black ml-1 uppercase tracking-widest">{t('password')}</label>
                      <input 
                        type="password" 
                        value={config.pass}
                        onChange={e => setConfig(prev => ({ ...prev, pass: e.target.value }))}
                        placeholder="Optional"
                        className="w-full glass-input px-5 py-4 text-xs font-bold focus:outline-none"
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <label className="text-[10px] opacity-30 font-black ml-1 uppercase tracking-widest">{t('root_path')}</label>
                    <div 
                      onClick={handleSelectDir}
                      className="w-full liquid-glass rounded-[24px] px-5 py-5 text-xs font-bold truncate cursor-pointer flex items-center justify-between group hover:bg-white/10 transition-colors border-white/10 shadow-md"
                    >
                      <span className={cn("truncate", !config.root && "opacity-30")}>{config.root || t('select_path')}</span>
                      <FolderOpen className="w-5 h-5 opacity-30 group-hover:opacity-80 transition-all ml-2" />
                    </div>
                  </div>
                </div>

                <div className="mt-auto pt-4 relative bg-transparent">
                  <motion.button 
                    whileHover={perfMode ? {} : { scale: 1.02, y: -2 }}
                    whileTap={perfMode ? {} : { scale: 0.97 }}
                    onClick={handleStart}
                    className="w-full py-6 rounded-[32px] shimmer-btn text-black font-black text-[13px] uppercase tracking-[0.3em] transition-all flex items-center justify-center gap-4 border-none relative z-10 overflow-hidden group"
                  >
                    <div className="relative z-10 flex items-center justify-center gap-4">
                      <Play className="w-5 h-5 fill-current" />
                      {t('start_server')}
                    </div>
                    {!perfMode && (
                      <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/40 to-transparent -translate-x-full group-hover:animate-[shimmer_2s_infinite] pointer-events-none" />
                    )}
                  </motion.button>
                </div>
              </motion.div>
            ) : (
              <motion.div 
                key="running"
                initial={{ opacity: 0, scale: 0.95, filter: 'blur(15px)' }}
                animate={{ opacity: 1, scale: 1, filter: 'blur(0px)' }}
                exit={{ opacity: 0, scale: 1.05, filter: 'blur(15px)' }}
                transition={{ duration: 0.7, ease: [0.2, 0.8, 0.2, 1] }}
                className="flex-1 flex flex-col items-center pt-8 gap-6"
              >
                {/* Status Section */}
                <div className="w-full flex items-center justify-between px-2">
                  <div className="flex flex-col">
                    <h2 className="text-2xl font-black tracking-tight bg-gradient-to-br from-white to-white/60 bg-clip-text text-transparent">{t('running')}</h2>
                    <div className="flex items-center gap-2 mt-1.5">
                      <motion.div 
                        animate={{ opacity: [0.4, 1, 0.4] }}
                        transition={{ duration: 2, repeat: Infinity }}
                        className="w-1.5 h-1.5 rounded-full bg-green-500" 
                      />
                      <span className="text-[9px] opacity-40 uppercase font-black tracking-widest">Server Active</span>
                    </div>
                  </div>
                  <motion.button 
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    onClick={handleStop}
                    className="px-6 py-3 rounded-2xl bg-red-500/10 hover:bg-red-500/20 text-red-400 font-black text-[11px] uppercase tracking-widest transition-all flex items-center gap-3 border border-red-500/20"
                  >
                    <Square className="w-3.5 h-3.5 fill-current" />
                    {t('stop_server')}
                  </motion.button>
                </div>

                <div className="w-full space-y-4">
                  <div className="liquid-island p-6 space-y-5">
                    <div className="flex justify-between items-center">
                      <span className="text-[10px] opacity-30 uppercase font-black tracking-widest">{t('host')}</span>
                      <div className="flex items-center gap-3">
                        <span className="text-sm font-mono text-blue-400 font-black tracking-tight bg-blue-400/10 px-3 py-1.5 rounded-xl">
                          {config.host === '0.0.0.0' ? '127.0.0.1' : config.host}:{config.port}
                        </span>
                        <button 
                          onClick={copyToClipboard}
                          className="p-3 bg-white/5 hover:bg-white/10 rounded-xl transition-all active:scale-90 border border-white/10"
                        >
                          {copied ? <Check className="w-4 h-4 text-green-400" /> : <Copy className="w-4 h-4 opacity-30" />}
                        </button>
                      </div>
                    </div>
                    <div className="h-[1px] bg-white/5 mx-2" />
                    <div className="flex justify-between items-center">
                      <span className="text-[10px] opacity-30 uppercase font-black tracking-widest">Client Access</span>
                      <span className="text-sm font-black opacity-80">{config.user || 'Anonymous'}</span>
                    </div>
                  </div>

                  {/* Logs Section - Now with scrolling area */}
                  <div className="liquid-glass rounded-[32px] overflow-hidden flex-1 flex flex-col min-h-0 border-white/10">
                    <div className="px-7 py-5 flex items-center gap-3 border-b border-white/5">
                      <Terminal className="w-4 h-4 opacity-30" />
                      <span className="text-[10px] opacity-30 uppercase font-black tracking-widest">{t('server_logs')}</span>
                    </div>
                    
                    <div className="flex-1 px-7 py-5 min-h-[140px] max-h-[180px] overflow-y-auto scrollbar-thin">
                      <div className="space-y-2 font-mono text-[9px]">
                        {logs.length === 0 ? (
                          <div className="h-full flex items-center justify-center opacity-20 py-10 italic">Waiting for connection...</div>
                        ) : (
                          logs.map((log, i) => (
                            <motion.div 
                              initial={{ opacity: 0, x: -5 }}
                              animate={{ opacity: 0.6, x: 0 }}
                              key={i} 
                              className="flex gap-3 hover:opacity-100 transition-opacity"
                            >
                              <span className="text-blue-500/50">›</span>
                              <span className="break-all">{log}</span>
                            </motion.div>
                          ))
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </main>
      </div>
    </div>
  )
}

export default App
