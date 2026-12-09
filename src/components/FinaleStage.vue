<script setup>
import { computed, nextTick, ref, watch } from 'vue'
import confetti from 'canvas-confetti'
import { ChevronDown, ChevronUp, Edit3, Flame, Music, RotateCcw, Sparkles } from 'lucide-vue-next'
import { audioEngine } from '../utils/audioEngine'

const LYRICS_STORAGE_KEY = 'guchii_finale_lyrics_v1'

const selectedSong = ref('insist') // 'insist' | 'today'
const starlightMode = ref(false)
const isEditingLyrics = ref(false)
const shoutCount = ref(0) // 0 -> 1 -> 2 -> 3
const activeLineIdx = ref(0)
const lineRefs = ref([])

const defaultSongs = {
  insist: {
    title: '《堅持》翁立友',
    subtitle: '堅毅打拚・草根逆襲的靈魂戰歌',
    quote: '「有人出世著好命，阮是用命底打拚！嘸驚失敗慢慢向前走，運命不是天註定，只要用心來打拚，一定唱出阮的名！」',
    rawLyrics: `頭前的路 不知多長多難行
堅定的心 伴阮向前走
請你相信 阮的雙手會打拚
總有一天 一定唱出阮的名！
（可點擊右上角「貼上完整歌詞」，貼入整首歌詞並點選逐句提詞）`,
  },
  today: {
    title: '《今天》劉德華',
    subtitle: '榮耀慶收・兄弟並肩的真情流露',
    quote: '「等了好久 終於等到今天，夢了好久 終於把夢實現……前途漫漫任我闖，幸虧還有你在身旁！」',
    rawLyrics: `等了好久 終於等到今天
夢了好久 終於把夢實現
前途漫漫任我闖 幸虧還有你在身旁
那些不變的風霜 早就無所謂 累也不說累！
（可點擊右上角「貼上完整歌詞」，貼入整首歌詞並點選逐句提詞）`,
  },
}

function loadSavedLyrics() {
  try {
    const raw = localStorage.getItem(LYRICS_STORAGE_KEY)
    if (raw) {
      const parsed = JSON.parse(raw)
      return {
        insist: parsed.insist ?? defaultSongs.insist.rawLyrics,
        today: parsed.today ?? defaultSongs.today.rawLyrics,
      }
    }
  } catch {
    // ignore
  }
  return {
    insist: defaultSongs.insist.rawLyrics,
    today: defaultSongs.today.rawLyrics,
  }
}

const lyricsMap = ref(loadSavedLyrics())

watch(
  lyricsMap,
  (val) => {
    try {
      localStorage.setItem(LYRICS_STORAGE_KEY, JSON.stringify(val))
    } catch {
      // ignore
    }
  },
  { deep: true }
)

const currentSong = computed(() => defaultSongs[selectedSong.value])

const parsedLines = computed(() => {
  return (lyricsMap.value[selectedSong.value] || '')
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean)
})

watch(selectedSong, () => {
  activeLineIdx.value = 0
})

function selectLine(idx) {
  const maxIdx = Math.max(0, parsedLines.value.length - 1)
  activeLineIdx.value = Math.max(0, Math.min(maxIdx, idx))
  nextTick(() => {
    const el = lineRefs.value[activeLineIdx.value]
    el?.scrollIntoView({ behavior: 'smooth', block: 'center' })
  })
}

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

    <!-- Center: Lyrics Teleprompter + Final 3-Shout Finale -->
    <div class="flex-1 min-h-0 grid grid-cols-12 gap-4">
      <!-- Left: Chorus Lyrics -->
      <div class="col-span-12 lg:col-span-7 rounded-3xl bg-stage-elevated/85 border border-sprout/40 p-5 flex flex-col gap-3 min-h-0">
        <div class="flex items-start justify-between gap-3 shrink-0">
          <div>
            <div class="text-xs font-bold text-sprout-bright tracking-widest">{{ currentSong.subtitle }}</div>
            <h2 class="text-2xl xl:text-3xl font-black gold-gradient-text mt-0.5">{{ currentSong.title }}</h2>
          </div>

          <div class="flex items-center gap-2 shrink-0">
            <div v-if="!isEditingLyrics" class="flex items-center gap-1">
              <button
                type="button"
                @click="selectLine(activeLineIdx - 1)"
                class="p-1.5 rounded-lg bg-stage-card border border-stage-border text-slate-300 hover:text-white"
                title="上一句"
              >
                <ChevronUp class="w-4 h-4" />
              </button>
              <button
                type="button"
                @click="selectLine(activeLineIdx + 1)"
                class="p-1.5 rounded-lg bg-stage-card border border-stage-border text-slate-300 hover:text-white"
                title="下一句"
              >
                <ChevronDown class="w-4 h-4" />
              </button>
            </div>
            <button
              type="button"
              @click="isEditingLyrics = !isEditingLyrics"
              class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-stage-card border border-gold/40 text-xs font-bold text-gold-bright hover:bg-gold/15"
            >
              <Edit3 class="w-3.5 h-3.5" />
              <span>{{ isEditingLyrics ? '儲存並顯示提詞' : '貼上 / 編輯完整歌詞' }}</span>
            </button>
          </div>
        </div>

        <div class="p-3.5 rounded-2xl bg-stage-void/80 border border-gold/30 shrink-0">
          <div class="text-[11px] font-bold text-gold mb-1">✨ 核心金句引唱</div>
          <p class="text-base xl:text-lg font-bold text-white leading-relaxed">{{ currentSong.quote }}</p>
        </div>

        <!-- Edit Lyrics Textarea -->
        <textarea
          v-if="isEditingLyrics"
          v-model="lyricsMap[selectedSong]"
          placeholder="請貼上完整歌詞（一行一句），儲存後可點擊任一句高亮提詞..."
          class="flex-1 min-h-0 w-full p-4 rounded-2xl bg-stage-void border border-sprout/50 focus:border-gold text-base text-slate-100 leading-relaxed outline-none resize-none"
        ></textarea>

        <!-- Scrollable Interactive Lyrics Teleprompter -->
        <div v-else class="flex-1 min-h-0 overflow-y-auto space-y-2.5 py-2 px-2 text-center">
          <p
            v-for="(line, i) in parsedLines"
            :key="i"
            :ref="(el) => (lineRefs[i] = el)"
            @click="selectLine(i)"
            class="cursor-pointer transition-all duration-200 rounded-xl py-1.5 px-3"
            :class="
              activeLineIdx === i
                ? 'text-2xl xl:text-3xl font-black text-gold-bright bg-gold/10 border border-gold/30 scale-[1.02]'
                : 'text-lg xl:text-xl font-bold text-slate-400 hover:text-slate-200'
            "
          >
            {{ line }}
          </p>
        </div>

        <div class="text-xs text-slate-400 text-center shrink-0">
          「每一滴汗水，都是灌溉希望的甘霖 —— 點擊任一句歌詞即可高亮居中提詞！」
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
