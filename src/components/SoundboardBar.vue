<script setup>
import { onMounted, onUnmounted } from 'vue'
import { Disc3, Volume2, VolumeX } from 'lucide-vue-next'
import { audioEngine } from '../utils/audioEngine'

const buttons = [
  { key: 'F1', type: 'entrance', label: '🎺 出場樂', trackId: 'bgm:entrance' },
  { key: 'F2', type: 'award', label: '🏆 頒獎樂', trackId: 'bgm:award' },
  { key: 'F3', type: 'lounge', label: '🥂 輕音樂', trackId: 'bgm:lounge' },
]

function handleKeydown(e) {
  const tag = document.activeElement?.tagName
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return

  if (e.key === 'F1') {
    e.preventDefault()
    audioEngine.playBgm('entrance')
  } else if (e.key === 'F2') {
    e.preventDefault()
    audioEngine.playBgm('award')
  } else if (e.key === 'F3') {
    e.preventDefault()
    audioEngine.playBgm('lounge')
  } else if (e.key === 'F4') {
    e.preventDefault()
    audioEngine.fadeOut(1500)
  }
}

onMounted(() => {
  window.addEventListener('keydown', handleKeydown)
})

onUnmounted(() => {
  window.removeEventListener('keydown', handleKeydown)
})
</script>

<template>
  <footer
    class="h-14 shrink-0 px-5 border-t border-stage-border/80 bg-stage-elevated/90 backdrop-blur-xl flex items-center justify-between gap-4 z-30"
  >
    <!-- Left: F1 - F4 Soundboard Controls -->
    <div class="flex items-center gap-2.5">
      <span class="text-xs font-bold uppercase tracking-widest text-slate-400 mr-1 hidden md:inline">
        🎛️ 舞台音控台
      </span>

      <button
        v-for="btn in buttons"
        :key="btn.type"
        type="button"
        @click="audioEngine.playBgm(btn.type)"
        class="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-xl text-sm font-bold border transition-all duration-200 whitespace-nowrap"
        :class="
          audioEngine.state.isPlaying && audioEngine.state.currentTrackId === btn.trackId
            ? 'bg-gradient-to-r from-gold to-amber-energy text-stage-void border-gold-bright shadow-gold-glow'
            : 'bg-stage-card/90 text-slate-200 border-stage-border hover:border-gold/50 hover:text-gold-bright'
        "
      >
        <kbd
          class="px-1.5 py-0.5 text-[10px] font-mono rounded bg-black/40 border border-white/10"
          :class="
            audioEngine.state.isPlaying && audioEngine.state.currentTrackId === btn.trackId
              ? 'text-gold-bright'
              : 'text-slate-400'
          "
        >
          {{ btn.key }}
        </kbd>
        <span>{{ btn.label }}</span>
      </button>

      <button
        type="button"
        @click="audioEngine.fadeOut(1500)"
        :disabled="!audioEngine.state.isPlaying || audioEngine.state.isFadingOut"
        class="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-xl text-sm font-bold border transition-all duration-200 whitespace-nowrap disabled:opacity-40 disabled:cursor-not-allowed"
        :class="
          audioEngine.state.isFadingOut
            ? 'bg-crimson text-white border-crimson-glow shadow-crimson-glow'
            : 'bg-crimson/15 text-crimson-glow border-crimson/40 hover:bg-crimson/25'
        "
      >
        <kbd class="px-1.5 py-0.5 text-[10px] font-mono rounded bg-black/40 border border-white/10">F4</kbd>
        <span>{{ audioEngine.state.isFadingOut ? '⏹️ 淡出中...' : '⏹️ 淡出停止' }}</span>
      </button>
    </div>

    <!-- Right: Now Playing + Master Volume -->
    <div class="flex items-center gap-5 min-w-0">
      <div
        class="flex items-center gap-2.5 px-3.5 py-1.5 rounded-xl bg-stage-void/80 border border-stage-border min-w-[230px] max-w-md"
      >
        <Disc3
          class="w-4 h-4 shrink-0"
          :class="audioEngine.state.isPlaying ? 'text-gold animate-spin' : 'text-slate-500'"
        />
        <span class="text-xs font-medium text-slate-400 shrink-0">正在播放：</span>
        <span
          class="text-sm font-bold truncate"
          :class="audioEngine.state.isPlaying ? 'text-gold-bright' : 'text-slate-500'"
        >
          {{ audioEngine.state.currentLabel }}
        </span>
      </div>

      <div class="flex items-center gap-2.5 shrink-0">
        <button
          type="button"
          @click="audioEngine.setVolume(audioEngine.state.volume > 0 ? 0 : 0.85)"
          class="text-slate-300 hover:text-gold transition-colors"
          title="靜音 / 恢復音量"
        >
          <VolumeX v-if="audioEngine.state.volume === 0" class="w-5 h-5 text-crimson-glow" />
          <Volume2 v-else class="w-5 h-5 text-gold" />
        </button>
        <input
          type="range"
          min="0"
          max="1"
          step="0.01"
          :value="audioEngine.state.volume"
          @input="(e) => audioEngine.setVolume(e.target.value)"
          class="w-24 xl:w-32 accent-gold cursor-pointer"
        />
        <span class="text-xs font-mono text-slate-400 w-9 text-right tabular-nums">
          {{ Math.round(audioEngine.state.volume * 100) }}%
        </span>
      </div>
    </div>
  </footer>
</template>
