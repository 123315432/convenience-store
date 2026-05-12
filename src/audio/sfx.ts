import { Howl, Howler } from 'howler'

let muted = false
let bgmVolume = 0.32
let sfxVolume = 0.65

const sfxCache = new Map<string, Howl>()
const bgmCache = new Map<string, Howl>()
let currentBgmSrc: string | null = null

function getHowl(cache: Map<string, Howl>, src: string, volume: number, loop = false): Howl {
  let howl = cache.get(src)
  if (!howl) {
    howl = new Howl({ src: [src], volume, loop, preload: false })
    cache.set(src, howl)
  }
  return howl
}

export function setMuted(value: boolean): void {
  muted = value
  Howler.mute(value)
}

export function isMuted(): boolean {
  return muted
}

export function setVolumes(nextSfxVolume: number, nextBgmVolume: number): void {
  sfxVolume = nextSfxVolume
  bgmVolume = nextBgmVolume
}

export function playSfx(name: string): void {
  getHowl(sfxCache, `./audio/sfx/${name}.mp3`, sfxVolume).play()
}

export function playClick(): void {
  playSfx('click')
}

export function playChoice(): void {
  playSfx('text-type')
}

export function playEnding(): void {
  playSfx('heartbeat')
}

export function switchBgmSrc(src: string | null, fadeDuration = 800): void {
  if (src === currentBgmSrc) return

  if (currentBgmSrc) {
    const oldBgm = getHowl(bgmCache, currentBgmSrc, bgmVolume, true)
    if (oldBgm.playing()) {
      oldBgm.fade(bgmVolume, 0, fadeDuration)
      window.setTimeout(() => oldBgm.stop(), fadeDuration)
    }
  }

  currentBgmSrc = src
  if (src) {
    const nextBgm = getHowl(bgmCache, src, bgmVolume, true)
    nextBgm.volume(0)
    nextBgm.play()
    nextBgm.fade(0, bgmVolume, fadeDuration)
  }
}

export function stopAllBgm(fadeDuration = 600): void {
  if (!currentBgmSrc) return
  const oldBgm = getHowl(bgmCache, currentBgmSrc, bgmVolume, true)
  if (oldBgm.playing()) {
    oldBgm.fade(bgmVolume, 0, fadeDuration)
    window.setTimeout(() => oldBgm.stop(), fadeDuration)
  }
  currentBgmSrc = null
}
