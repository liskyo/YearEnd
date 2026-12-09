<script setup>
import { computed, ref } from 'vue'
import confetti from 'canvas-confetti'
import { Flame, Music, RotateCcw, Sparkles } from 'lucide-vue-next'
import { audioEngine } from '../utils/audioEngine'

const selectedSong = ref('insist') // 'insist' | 'today'
const starlightMode = ref(false)
const shoutCount = ref(0) // 0 -> 1 -> 2 -> 3

const songs = {
  insist: {
    title: '《堅持》翁立友',
    subtitle: '堅毅打拚・草根逆襲的靈魂戰歌',
    quote: '「有人出世著好命，阮是用命底打拚！嘸驚失敗慢慢向前走，運命不是天註定，只要用心來打拚，一定唱出阮的名！」',
    lines: [
      '頭前的路 不知多長多難行',
      '堅定的心 伴阮向前走',
      '請你相信 阮的雙手會打拚',
      '總有一天 一定唱出阮的名！',
    ],
  },
  today: {
    title: '《今天》劉德華',
    subtitle: '榮耀慶收・兄弟並肩的真情流露',
    quote: '「等了好久 終於等到今天，夢了好久 終於把夢實現……前途漫漫任我闖，幸虧還有你在身旁！」',
    lines: [
      '等了好久 終於等到今天',
      '夢了好久 終於把夢實現',
      '前途漫漫任我闖 幸虧還有你在身旁',
      '那些不變的風霜 早就無所謂 累也不說累！',
    ],
  },
}

const currentSong = computed(() => songs[selectedSong.value])

function triggerShout() {
  if (shoutCount.value < 3) {
    shoutCount.value++
  } else {
    shoutCount.value = 1
  }

  audioEngine.playWinCelebration()

  if (shoutCount.value === 3) {
    audioEngine.playBgm('award')
    const colors = ['#F5C451', '#FFE28A', '#34D399', '#FF2E54', '#FFFFFF']
    confetti({ particleCount: 160, spread: 110, origin: { y: 0.5 }, colors })
    setTimeout(() => {
      confetti({ particleCount: 90, angle: 60, spread: 70, origin: { x: 0.1, y: 0.6 }, colors })
      confetti({ particleCount: 90, angle: 120, spread: 70, origin: { x: 0.9, y: 0.6 }, colors })
    }, 250)
  }
}
</script>

<template>
  <section
    class="h-full flex flex-col px-6 py-4 gap-4 overflow-hidden transition-colors duration-700"
    :class="starlightMode ? 'bg-black/80' : ''"
  >
    <!-- Top Controls -->
    <div class="flex flex-wrap items-center justify-between gap-3 shrink-0">
      <div class="flex items-center gap-2">
        <button
          type="button"
          @click="selectedSong = 'insist'"
          class="px-4 py-2 rounded-xl border text-sm font-bold transition-all"
          :class="
            selectedSong === 'insist'
              ? 'bg-gradient-to-r from-sprout/25 to-gold/25 border-gold text-gold-bright shadow-gold-glow'
              : 'bg-stage-card border-stage-border text-slate-300'
          "
        >
          🎶 選項 A：《堅持》翁立友
        </button>
        <button
          type="button"
          @click="selectedSong = 'today'"
          class="px-4 py-2 rounded-xl border text-sm font-bold transition-all"
          :class="
            selectedSong === 'today'
              ? 'bg-gradient-to-r from-sprout/25 to-gold/25 border-gold text-gold-bright shadow-gold-glow'
              : 'bg-stage-card border-stage-border text-slate-300'
          "
        >
          🎶 選項 B：《今天》劉德華
        </button>
      </div>

      <div class="flex items-center gap-2.5">
        <button
          type="button"
          @click="starlightMode = !starlightMode"
          class="inline-flex items-center gap-2 px-4 py-2 rounded-xl border text-sm font-bold transition-all"
          :class="
            starlightMode
              ? 'bg-gold text-stage-void border-gold-bright shadow-gold-glow'
              : 'bg-stage-card border-stage-border text-slate-200 hover:border-gold/50'
          "
        >
          <Sparkles class="w-4 h-4" />
          <span>{{ starlightMode ? '🌟 暗室星海模式：開啟中' : '🌟 切換暗室星海模式' }}</span>
        </button>

        <button
          type="button"
          @click="audioEngine.playBgm('lounge')"
          class="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-stage-card border border-stage-border text-sm font-bold text-slate-200 hover:border-sprout/50"
        >
          <Music class="w-4 h-4 text-sprout" />
          <span>柔情前奏</span>
        </button>
      </div>
    </div>

    <!-- Center: Lyrics + Final 3-Shout Finale -->
    <div class="flex-1 min-h-0 grid grid-cols-12 gap-4">
      <!-- Left: Chorus Lyrics -->
      <div class="col-span-12 lg:col-span-7 rounded-3xl bg-stage-elevated/85 border border-sprout/40 p-6 flex flex-col justify-between">
        <div>
          <div class="text-xs font-bold text-sprout-bright tracking-widest">{{ currentSong.subtitle }}</div>
          <h2 class="text-3xl font-black gold-gradient-text mt-1">{{ currentSong.title }}</h2>
        </div>

        <div class="p-5 rounded-2xl bg-stage-void/80 border border-gold/30 my-3">
          <div class="text-xs font-bold text-gold mb-2">✨ 核心金句引唱</div>
          <p class="text-xl xl:text-2xl font-bold text-white leading-relaxed">{{ currentSong.quote }}</p>
        </div>

        <div class="space-y-2 text-center py-2">
          <p
            v-for="(line, i) in currentSong.lines"
            :key="i"
            class="text-2xl xl:text-3xl font-black tracking-wider text-gold-bright"
          >
            {{ line }}
          </p>
        </div>

        <div class="text-xs text-slate-400 text-center">
          「每一滴汗水，都是灌溉希望的甘霖 —— 請全體圍成大馬蹄形，點亮手機星光！」
        </div>
      </div>

      <!-- Right: Ultimate 3-Shout Finale -->
      <div class="col-span-12 lg:col-span-5 rounded-3xl bg-stage-elevated/85 border border-crimson/50 p-6 flex flex-col items-center justify-between text-center relative overflow-hidden">
        <div class="space-y-1">
          <div class="text-xs font-bold tracking-widest text-crimson-glow uppercase">FINAL FINALE SHOUT</div>
          <h3 class="text-2xl font-black text-white">📣 終極三連呼・榮耀謝幕</h3>
          <p class="text-xs text-slate-400">第 3 聲落下同時觸發全螢幕金色紙花瀑布！</p>
        </div>

        <div class="my-auto py-4">
          <div v-if="shoutCount === 0" class="space-y-2">
            <div class="text-5xl">🌱➡️🌳</div>
            <p class="text-lg font-bold text-slate-300">準備好與全場十指緊扣、高舉雙手！</p>
          </div>
          <div v-else class="space-y-3">
            <div class="text-sm font-bold text-amber-energy">
              {{ shoutCount === 1 ? '第一聲・堅定沉穩' : shoutCount === 2 ? '第二聲・穿透屋頂' : '🔥 第三聲・震撼全場！彩帶噴發！' }}
            </div>
            <div
              class="font-display font-black gold-gradient-text tracking-wider transition-all duration-300"
              :class="shoutCount === 1 ? 'text-4xl' : shoutCount === 2 ? 'text-5xl' : 'text-6xl scale-110'"
            >
              WE ARE GUCHII{{ '!'.repeat(shoutCount) }}
            </div>
          </div>
        </div>

        <div class="w-full flex items-center gap-3">
          <button
            type="button"
            @click="triggerShout"
            class="flex-1 inline-flex items-center justify-center gap-2.5 py-4 rounded-2xl bg-gradient-to-r from-crimson via-amber-energy to-gold text-stage-void font-black text-xl shadow-crimson-glow hover:scale-[1.02] transition-transform"
          >
            <Flame class="w-6 h-6" />
            <span>{{ shoutCount >= 3 ? '再喊一次！（第 1 聲）' : `🔥 喊出第 ${shoutCount + 1} 聲！` }}</span>
          </button>
          <button
            v-if="shoutCount > 0"
            type="button"
            @click="shoutCount = 0"
            class="p-4 rounded-2xl bg-stage-card border border-stage-border text-slate-300 hover:text-white"
            title="重置三連呼"
          >
            <RotateCcw class="w-5 h-5" />
          </button>
        </div>
      </div>
    </div>
  </section>
</template>
