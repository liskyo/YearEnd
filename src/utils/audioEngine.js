import { reactive } from 'vue'

class StageAudioEngine {
  constructor() {
    this.audio = null
    this.ctx = null
    this.fadeTimer = null
    this.synthLoopTimer = null
    this.activeSynthNodes = []
    this.toastHandler = null

    this.state = reactive({
      isPlaying: false,
      currentTrackId: null, // 'bgm:entrance' | 'bgm:award' | 'bgm:lounge' | 'emp:A001'
      currentLabel: '待機中',
      activeEmployeeId: null,
      volume: 0.85,
      isFadingOut: false,
    })
  }

  setToastHandler(fn) {
    this.toastHandler = fn
  }

  notify(message, type = 'info') {
    if (this.toastHandler) {
      this.toastHandler(message, type)
    }
  }

  getAudioContext() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext
      this.ctx = new AudioCtx()
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume()
    }
    return this.ctx
  }

  setVolume(val) {
    const clamped = Math.max(0, Math.min(1, Number(val)))
    this.state.volume = clamped
    if (this.audio && !this.state.isFadingOut) {
      this.audio.volume = clamped
    }
  }

  stopAllImmediate() {
    if (this.fadeTimer) {
      clearInterval(this.fadeTimer)
      this.fadeTimer = null
    }
    if (this.synthLoopTimer) {
      clearInterval(this.synthLoopTimer)
      this.synthLoopTimer = null
    }
    this.activeSynthNodes.forEach((node) => {
      try {
        node.stop?.()
        node.disconnect?.()
      } catch {
        // ignore already stopped
      }
    })
    this.activeSynthNodes = []

    if (this.audio) {
      try {
        this.audio.pause()
        this.audio.currentTime = 0
        this.audio.onended = null
        this.audio.onerror = null
      } catch {
        // ignore
      }
      this.audio = null
    }

    this.state.isPlaying = false
    this.state.isFadingOut = false
    this.state.currentTrackId = null
    this.state.activeEmployeeId = null
    this.state.currentLabel = '待機中'
  }

  fadeOut(durationMs = 1500) {
    return new Promise((resolve) => {
      if (!this.state.isPlaying) {
        resolve()
        return
      }
      if (this.fadeTimer) {
        clearInterval(this.fadeTimer)
      }
      this.state.isFadingOut = true

      if (!this.audio) {
        // Synthesized fallback stops cleanly after brief delay
        setTimeout(() => {
          this.stopAllImmediate()
          resolve()
        }, Math.min(durationMs, 350))
        return
      }

      const startVol = this.audio.volume
      const steps = 30
      const interval = Math.max(20, durationMs / steps)
      let currentStep = 0

      this.fadeTimer = setInterval(() => {
        currentStep++
        const ratio = Math.max(0, 1 - currentStep / steps)
        if (this.audio) {
          this.audio.volume = startVol * ratio
        }
        if (currentStep >= steps) {
          clearInterval(this.fadeTimer)
          this.fadeTimer = null
          this.stopAllImmediate()
          resolve()
        }
      }, interval)
    })
  }

  async playFile({ url, trackId, label, employeeId = null, loop = false, onFallback }) {
    // Toggle off if clicking the same active employee track
    if (this.state.isPlaying && this.state.currentTrackId === trackId) {
      this.stopAllImmediate()
      return
    }

    this.stopAllImmediate()

    const audio = new Audio(url)
    audio.loop = loop
    audio.volume = this.state.volume
    this.audio = audio

    this.state.isPlaying = true
    this.state.currentTrackId = trackId
    this.state.currentLabel = label
    this.state.activeEmployeeId = employeeId

    audio.onended = () => {
      if (!loop && this.state.currentTrackId === trackId) {
        this.stopAllImmediate()
      }
    }

    audio.onerror = () => {
      if (this.state.currentTrackId === trackId) {
        if (onFallback) {
          onFallback()
        } else {
          this.stopAllImmediate()
        }
      }
    }

    try {
      await audio.play()
    } catch {
      if (this.state.currentTrackId === trackId) {
        if (onFallback) {
          onFallback()
        } else {
          this.stopAllImmediate()
        }
      }
    }
  }

  playBgm(type) {
    const map = {
      entrance: {
        url: '/audio/bgm/entrance.mp3',
        trackId: 'bgm:entrance',
        label: '🎺 舞台出場樂',
        loop: false,
      },
      award: {
        url: '/audio/bgm/award.mp3',
        trackId: 'bgm:award',
        label: '🏆 榮耀頒獎樂',
        loop: false,
      },
      lounge: {
        url: '/audio/bgm/lounge.mp3',
        trackId: 'bgm:lounge',
        label: '🥂 宴會輕音樂（循環）',
        loop: true,
      },
    }
    const cfg = map[type]
    if (!cfg) return

    this.playFile({
      ...cfg,
      onFallback: () => {
        this.playSynthBgmFallback(type, cfg.trackId, cfg.label)
      },
    })
  }

  playEmployeeTheme(employee, customObjectUrl = null) {
    if (!employee) return
    const trackId = `emp:${employee.id}`
    const label = `工號 ${employee.id} ${employee.name} 專屬音樂`
    const fileName = employee.musicFile?.trim() || `${employee.id}.mp3`
    const url = customObjectUrl || `/audio/employees/${encodeURIComponent(fileName)}`

    this.playFile({
      url,
      trackId,
      label,
      employeeId: employee.id,
      loop: false,
      onFallback: () => {
        this.notify(`工號 ${employee.id}（${employee.name}）尚未綁定專屬音檔，已播放預設榮耀出場音效`, 'warning')
        this.playSynthFanfare(trackId, `${label}（預設音效）`, employee.id)
      },
    })
  }

  playSynthFanfare(trackId, label, employeeId = null) {
    this.stopAllImmediate()
    const ctx = this.getAudioContext()
    this.state.isPlaying = true
    this.state.currentTrackId = trackId
    this.state.currentLabel = label
    this.state.activeEmployeeId = employeeId

    const notes = [523.25, 659.25, 783.99, 1046.5] // C5 E5 G5 C6
    const now = ctx.currentTime
    const masterGain = ctx.createGain()
    masterGain.gain.setValueAtTime(this.state.volume * 0.25, now)
    masterGain.connect(ctx.destination)

    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.type = idx === notes.length - 1 ? 'triangle' : 'sawtooth'
      osc.frequency.setValueAtTime(freq, now + idx * 0.11)

      const start = now + idx * 0.11
      const dur = idx === notes.length - 1 ? 0.9 : 0.22
      gain.gain.setValueAtTime(0.001, start)
      gain.gain.exponentialRampToValueAtTime(0.45, start + 0.03)
      gain.gain.exponentialRampToValueAtTime(0.001, start + dur)

      osc.connect(gain)
      gain.connect(masterGain)
      osc.start(start)
      osc.stop(start + dur + 0.05)
      this.activeSynthNodes.push(osc)
    })

    setTimeout(() => {
      if (this.state.currentTrackId === trackId) {
        this.stopAllImmediate()
      }
    }, 1400)
  }

  playSynthBgmFallback(type, trackId, label) {
    if (type === 'entrance' || type === 'award') {
      this.notify(`未偵測到實體 MP3，已啟用內建合成${label}`, 'info')
      this.playSynthFanfare(trackId, `${label}（內建音效）`)
      return
    }

    // Lounge ambient chord loop fallback
    this.stopAllImmediate()
    this.notify('未偵測到 /audio/bgm/lounge.mp3，已啟用內建輕音樂循環', 'info')
    const ctx = this.getAudioContext()
    this.state.isPlaying = true
    this.state.currentTrackId = trackId
    this.state.currentLabel = `${label}（內建）`

    const playChord = () => {
      if (this.state.currentTrackId !== trackId) return
      const now = ctx.currentTime
      const chords = [
        [261.63, 329.63, 392.0, 493.88],
        [220.0, 261.63, 329.63, 392.0],
      ]
      const chord = chords[Math.floor(Date.now() / 2400) % chords.length]
      chord.forEach((freq) => {
        const osc = ctx.createOscillator()
        const gain = ctx.createGain()
        osc.type = 'sine'
        osc.frequency.setValueAtTime(freq, now)
        gain.gain.setValueAtTime(0.001, now)
        gain.gain.linearRampToValueAtTime(this.state.volume * 0.06, now + 0.6)
        gain.gain.linearRampToValueAtTime(0.001, now + 2.3)
        osc.connect(gain)
        gain.connect(ctx.destination)
        osc.start(now)
        osc.stop(now + 2.35)
        this.activeSynthNodes.push(osc)
      })
    }

    playChord()
    this.synthLoopTimer = setInterval(playChord, 2400)
  }

  playTick() {
    try {
      const ctx = this.getAudioContext()
      const now = ctx.currentTime
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.type = 'triangle'
      osc.frequency.setValueAtTime(880, now)
      osc.frequency.exponentialRampToValueAtTime(440, now + 0.04)
      gain.gain.setValueAtTime(this.state.volume * 0.14, now)
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.045)
      osc.connect(gain)
      gain.connect(ctx.destination)
      osc.start(now)
      osc.stop(now + 0.05)
    } catch {
      // ignore audio context restrictions
    }
  }

  playWinCelebration() {
    try {
      const ctx = this.getAudioContext()
      const now = ctx.currentTime
      const notes = [523.25, 659.25, 783.99, 1046.5, 1318.51]
      notes.forEach((freq, i) => {
        const osc = ctx.createOscillator()
        const gain = ctx.createGain()
        osc.type = 'triangle'
        osc.frequency.setValueAtTime(freq, now + i * 0.07)
        gain.gain.setValueAtTime(0.001, now + i * 0.07)
        gain.gain.exponentialRampToValueAtTime(this.state.volume * 0.22, now + i * 0.07 + 0.02)
        gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.07 + 0.55)
        osc.connect(gain)
        gain.connect(ctx.destination)
        osc.start(now + i * 0.07)
        osc.stop(now + i * 0.07 + 0.6)
      })
    } catch {
      // ignore
    }
  }
}

export const audioEngine = new StageAudioEngine()
