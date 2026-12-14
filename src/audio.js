export class Sound {
  constructor(settings) {
    this.settings = settings
  }
  start() {
    if (!window.AudioContext || this.unavailable) return
    try {
      this.connect()
    } catch {
      // A blocked Web Audio session should never disable game controls.
      this.unavailable = true
      const context = this.ctx
      this.ctx = null
      try {
        context?.close?.()?.catch(() => {})
      } catch {}
    }
  }
  connect() {
    if (!this.ctx) {
      const a = (this.ctx = new AudioContext())
      this.master = a.createGain()
      const limiter = a.createDynamicsCompressor()
      this.master.connect(limiter).connect(a.destination)
      const n = (this.noise = a.createBuffer(1, a.sampleRate * 2, a.sampleRate))
      const raw = n.getChannelData(0)
      for (let i = 0; i < raw.length; i++) raw[i] = Math.random() * 2 - 1
      const wind = a.createBufferSource(),
        filter = a.createBiquadFilter()
      wind.buffer = n
      wind.loop = true
      filter.type = 'lowpass'
      filter.frequency.value = 370
      this.bed = a.createGain()
      this.bed.gain.value = 0
      wind.connect(filter).connect(this.bed).connect(this.master)
      wind.start()
      this.sync()
    }
    if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {})
  }
  sync() {
    if (this.ctx)
      this.master.gain.setTargetAtTime(
        this.settings.muted ? 0 : this.settings.volume / 100,
        this.ctx.currentTime,
        0.04
      )
  }
  ambience(active) {
    if (this.ctx) this.bed.gain.setTargetAtTime(active ? 0.32 : 0, this.ctx.currentTime, 0.23)
  }
  wave(from, to, time, gain, type = 'sine', delay = 0) {
    const a = this.ctx
    if (!a || this.settings.muted) return
    const t = a.currentTime + delay
    const env = a.createGain(),
      grain = type === 'noise',
      src = grain ? a.createBufferSource() : a.createOscillator()
    let output = src
    if (grain) {
      src.buffer = this.noise
      const filter = a.createBiquadFilter()
      filter.type = 'lowpass'
      src.connect(filter)
      output = filter
    } else src.type = type
    output.frequency.setValueAtTime(from, t)
    output.frequency.exponentialRampToValueAtTime(to, t + time)
    env.gain.setValueAtTime(0.0001, t)
    env.gain.exponentialRampToValueAtTime(gain, t + 0.008)
    env.gain.exponentialRampToValueAtTime(0.0001, t + time)
    output.connect(env).connect(this.master)
    src.start(t)
    src.stop(t + time + 0.01)
  }
  play(event, grade = 0) {
    const w = this.wave.bind(this)
    switch (event) {
      case 'pulse':
        w(820, 85, 0.18, 0.35, 'triangle')
        w(165, 44, 0.29, 0.72)
        w(5600, 400, 0.15, 0.52, 'noise')
        break
      case 'footfall':
        w(490, 170, 0.21, 0.175, 'noise')
        w(86, 53, 0.2, 0.14)
        break
      case 'alert':
        w(340, 670, 0.15, 0.19, 'triangle')
        w(630, 945, 0.18, 0.19, 'triangle', 0.13)
        break
      case 'browse':
        w(930, 400, 0.39, 0.29, 'noise')
        w(428, 235, 0.27, 0.11)
        break
      case 'reveal': {
        const note = [440, 494, 587, 659, 784, 880][grade]
        w(note * 0.85, note, 0.17, 0.16)
        w(note * 1.5, note * 1.5, 0.22, 0.12, 'sine', 0.075)
        if (grade >= 3) w(note * 2, note * 2, 0.38, 0.1, 'sine', 0.16)
        if (grade === 5) w(note * 1.25, note * 1.25, 0.54, 0.12, 'triangle', 0.28)
        break
      }
      case 'step':
        w(2200, 380, 0.15, 0.17, 'noise')
        w(108, 55, 0.115, 0.17)
        break
      case 'hit':
        w(2200, 851, 0.18, 0.15)
        break
      case 'hurt':
        w(425, 58, 0.48, 0.48, 'sawtooth')
        w(580, 140, 0.31, 0.66, 'noise')
        break
      case 'danger':
        w(1400, 150, 0.48, 0.16, 'triangle')
        break
      case 'down':
        w(600, 45, 0.86, 0.7, 'noise')
        w(124, 36, 0.76, 0.78)
        w(1200, 2400, 0.3, 0.15)
        break
      case 'scan':
        w(2120, 312, 0.92, 0.16)
        w(1660, 1290, 0.41, 0.11, 'sine', 0.38)
        break
      case 'charge':
      case 'heal':
        w(143, 850, 1.42, 0.21, 'triangle')
        w(1600, 350, 0.52, 0.18, 'noise')
        break
      case 'evac':
      case 'loot':
      case 'ready':
        w(720, 770, 0.33, 0.21)
        w(1070, 1090, 0.43, 0.21, 'sine', 0.09)
        break
      case 'win':
      case 'enter':
      case 'loss':
        ;(event === 'loss' ? [174, 146, 110] : [220, 329, 440, 493, 659]).forEach((n, i) =>
          w(n, n, 1.7, 0.22, 'triangle', i * 0.12)
        )
        break
      default:
        w(760, 430, 0.09, 0.19, 'triangle')
    }
  }
}
