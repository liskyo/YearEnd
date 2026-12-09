<script setup>
import { computed, onUnmounted, ref, watch } from 'vue'
import confetti from 'canvas-confetti'
import { Flame, Mic, MicOff, Play, RotateCcw, Search, Sliders, Trophy } from 'lucide-vue-next'
import { usePartyStore } from '../composables/usePartyStore'
import { audioEngine } from '../utils/audioEngine'
import EmployeeIdBadge from './EmployeeIdBadge.vue'

const { state, drawnTableIds, pendingDecibelTarget, setPendingDecibelTarget, recordDecibelChallenge, addToast } = usePartyStore()

const challengerTab = ref('table') // 'table' | 'employee'
const searchQuery = ref('')
const selectedChallengerId = ref(state.tables[0]?.id || state.employees[0]?.id || '')
const tableHeadcount = ref(10)
const sensitivity = ref(1.0)
const noiseFloorOffset = ref(0)

const phase = ref('idle') // 'idle' | 'countdown' | 'shouting' | 'result'
const countdownNum = ref(3)
const shoutTimeLeft = ref(5.0)
const liveDb = ref(0)
const peakDb = ref(0)
const lastResult = ref(null)
const micReady = ref(false)
const micError = ref('')

let mediaStream = null
let audioCtx = null
let analyser = null
let rafId = null
let countdownTimer = null

const sortedTables = computed(() => {
  const q = searchQuery.value.trim().toLowerCase()
  const base = [...state.tables].sort((a, b) => {
    const aDrawn = drawnTableIds.value.has(a.id) ? 1 : 0
    const bDrawn = drawnTableIds.value.has(b.id) ? 1 : 0
    return bDrawn - aDrawn
  })
  if (!q) return base
  return base.filter((t) => t.id.toLowerCase().includes(q) || t.name.toLowerCase().includes(q))
})

const filteredEmployees = computed(() => {
  const q = searchQuery.value.trim().toLowerCase()
  if (!q) return state.employees.slice(0, 30)
  return state.employees.filter(
    (e) => e.id.toLowerCase().includes(q) || e.name.toLowerCase().includes(q) || e.dept.toLowerCase().includes(q)
  )
})

const selectedEmployee = computed(() => {
  if (challengerTab.value === 'table') {
    return state.tables.find((t) => t.id === selectedChallengerId.value) || state.tables[0]
  }
  return state.employees.find((e) => e.id === selectedChallengerId.value) || state.employees[0]
})

watch(
  pendingDecibelTarget,
  (target) => {
    if (target) {
      challengerTab.value = 'table'
      selectedChallengerId.value = target.id
      setPendingDecibelTarget(null)
    }
  },
  { immediate: true }
)

watch(challengerTab, (tab) => {
  searchQuery.value = ''
  if (tab === 'table') {
    const firstDrawn = sortedTables.value[0]
    if (firstDrawn) selectedChallengerId.value = firstDrawn.id
  } else {
    if (state.employees[0]) selectedChallengerId.value = state.employees[0].id
  }
})

const sortedTiers = computed(() => [...state.decibelTiers].sort((a, b) => b.minDb - a.minDb))

const sortedLeaderboard = computed(() =>
  [...state.decibelRecords].sort((a, b) => b.peakDb - a.peakDb).slice(0, 10)
)

const meterSegments = computed(() => {
  const total = 24
  const activeCount = Math.min(total, Math.max(0, Math.round(((liveDb.value - 35) / 95) * total)))
  return Array.from({ length: total }, (_, idx) => {
    const active = idx < activeCount
    let color = 'bg-gold'
    if (idx >= 18) color = 'bg-crimson'
    else if (idx >= 11) color = 'bg-amber-energy'
    return { active, color }
  })
})

async function ensureMic() {
  if (mediaStream && analyser) {
    if (audioCtx && audioCtx.state === 'suspended') {
      await audioCtx.resume()
    }
    micReady.value = true
    micError.value = ''
    return true
  }

  try {
    mediaStream = await navigator.mediaDevices.getUserMedia({
      audio: {
        autoGainControl: false,
        noiseSuppression: false,
        echoCancellation: false,
      },
    })
    const AudioCtx = window.AudioContext || window.webkitAudioContext
    audioCtx = new AudioCtx()
    const source = audioCtx.createMediaStreamSource(mediaStream)
    analyser = audioCtx.createAnalyser()
    analyser.fftSize = 1024
    analyser.smoothingTimeConstant = 0.25
    source.connect(analyser)

    micReady.value = true
    micError.value = ''
    return true
  } catch (err) {
    micReady.value = false
    micError.value = '無法取得麥克風權限，請確認瀏覽器已允許麥克風存取'
    addToast(micError.value, 'warning')
    return false
  }
}

function readCurrentDb() {
  if (!analyser) return 0
  const buffer = new Float32Array(analyser.fftSize)
  analyser.getFloatTimeDomainData(buffer)
  let sumSq = 0
  for (let i = 0; i < buffer.length; i++) {
    sumSq += buffer[i] * buffer[i]
  }
  const rms = Math.sqrt(sumSq / buffer.length)
  // Map RMS to stage-friendly dB scale (approx 35 ~ 130 dB)
  const rawDb = rms > 0.00001 ? 20 * Math.log10(rms) + 112 : 30
  const adjusted = rawDb * sensitivity.value - noiseFloorOffset.value
  return Math.max(30, Math.min(135, adjusted))
}

async function calibrateNoiseFloor() {
  const ok = await ensureMic()
  if (!ok) return
  const samples = []
  const start = performance.now()
  const sampleLoop = () => {
    samples.push(readCurrentDb() + noiseFloorOffset.value)
    if (performance.now() - start < 400) {
      requestAnimationFrame(sampleLoop)
    } else {
      const avg = samples.reduce((a, b) => a + b, 0) / samples.length
      noiseFloorOffset.value = Math.max(0, Number((avg - 40).toFixed(1)))
      addToast(`已完成環境底噪歸零（基準偏移 -${noiseFloorOffset.value} dB）`, 'success')
    }
  }
  requestAnimationFrame(sampleLoop)
}

async function startChallenge() {
  if (!selectedEmployee.value) {
    addToast('請先選擇參賽同仁！', 'warning')
    return
  }

  const ok = await ensureMic()
  if (!ok) return

  // Auto fade out any playing BGM / employee music before mic capture
  if (audioEngine.state.isPlaying) {
    await audioEngine.fadeOut(800)
  }

  phase.value = 'countdown'
  countdownNum.value = 3
  liveDb.value = 0
  peakDb.value = 0
  lastResult.value = null
  audioEngine.playTick()

  countdownTimer = setInterval(() => {
    countdownNum.value--
    if (countdownNum.value > 0) {
      audioEngine.playTick()
    } else {
      clearInterval(countdownTimer)
      countdownTimer = null
      beginShoutPhase()
    }
  }, 850)
}

function beginShoutPhase() {
  phase.value = 'shouting'
  shoutTimeLeft.value = 5.0
  const startTime = performance.now()
  const durationMs = 5000

  const loop = (now) => {
    const elapsed = now - startTime
    const remaining = Math.max(0, (durationMs - elapsed) / 1000)
    shoutTimeLeft.value = remaining

    const current = readCurrentDb()
    liveDb.value = current
    if (current > peakDb.value) {
      peakDb.value = current
    }

    if (elapsed < durationMs) {
      rafId = requestAnimationFrame(loop)
    } else {
      finishChallenge()
    }
  }

  rafId = requestAnimationFrame(loop)
}

function finishChallenge() {
  phase.value = 'result'
  const count = challengerTab.value === 'table' ? Math.max(1, Number(tableHeadcount.value) || 1) : 1
  const record = recordDecibelChallenge(selectedEmployee.value, peakDb.value, count)
  lastResult.value = record
  audioEngine.playWinCelebration()

  if (record.cashValue > 0) {
    confetti({
      particleCount: 100,
      spread: 80,
      origin: { y: 0.55 },
      colors: ['#F5C451', '#FF7A1A', '#FF2E54', '#FFE28A'],
    })
  }
}

function resetStage() {
  clearInterval(countdownTimer)
  cancelAnimationFrame(rafId)
  phase.value = 'idle'
  liveDb.value = 0
  peakDb.value = 0
  lastResult.value = null
}

onUnmounted(() => {
  clearInterval(countdownTimer)
  cancelAnimationFrame(rafId)
  if (mediaStream) {
    mediaStream.getTracks().forEach((t) => t.stop())
  }
  if (audioCtx) {
    audioCtx.close().catch(() => {})
  }
})
</script>

<template>
  <section class="h-full grid grid-cols-12 gap-4 px-6 py-4 overflow-hidden">
    <!-- Left Column: Challenger Picker & Mic Controls -->
    <div
      class="col-span-12 lg:col-span-3 rounded-3xl bg-stage-elevated/80 border border-stage-border p-4 flex flex-col gap-3 min-h-0"
    >
      <div class="text-sm font-black text-gold-bright flex items-center justify-between">
        <span>🎤 下台喊聲對象</span>
        <span class="text-[11px] font-normal text-slate-400">
          {{ challengerTab === 'table' ? '伴舞桌次優先' : '點工號播出場樂' }}
        </span>
      </div>

      <!-- Mode Switcher: Table Dance vs Individual -->
      <div class="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-stage-void border border-stage-border">
        <button
          type="button"
          @click="challengerTab = 'table'"
          class="py-1.5 rounded-lg text-xs font-bold transition-colors"
          :class="
            challengerTab === 'table'
              ? 'bg-gradient-to-r from-crimson/80 to-amber-energy text-white'
              : 'text-slate-400 hover:text-white'
          "
        >
          💃 伴舞桌次
        </button>
        <button
          type="button"
          @click="challengerTab = 'employee'"
          class="py-1.5 rounded-lg text-xs font-bold transition-colors"
          :class="
            challengerTab === 'employee'
              ? 'bg-gold text-stage-void'
              : 'text-slate-400 hover:text-white'
          "
        >
          👤 個人挑戰
        </button>
      </div>

      <!-- Search -->
      <div class="relative">
        <Search class="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
        <input
          v-model="searchQuery"
          type="text"
          :placeholder="challengerTab === 'table' ? '搜尋桌次編號或桌名...' : '搜尋工號或姓名...'"
          class="w-full pl-9 pr-3 py-2 rounded-xl bg-stage-void border border-stage-border focus:border-gold text-sm text-white outline-none"
        />
      </div>

      <!-- Table List -->
      <div v-if="challengerTab === 'table'" class="flex-1 min-h-0 overflow-y-auto space-y-1.5 pr-1">
        <div
          v-for="tbl in sortedTables"
          :key="tbl.id"
          @click="selectedChallengerId = tbl.id"
          class="flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl border cursor-pointer transition-all"
          :class="
            selectedChallengerId === tbl.id
              ? 'bg-gold/15 border-gold text-white shadow-gold-glow'
              : 'bg-stage-card/70 border-stage-border/60 text-slate-300 hover:border-gold/40'
          "
        >
          <div class="min-w-0">
            <div class="text-sm font-black truncate flex items-center gap-2">
              <span>{{ tbl.name }}</span>
              <span
                v-if="drawnTableIds.has(tbl.id)"
                class="px-1.5 py-0.5 rounded text-[10px] font-bold bg-crimson/25 text-crimson-glow border border-crimson/40"
              >
                已抽中上台
              </span>
            </div>
            <div class="text-[11px] text-slate-400">{{ tbl.dept }}</div>
          </div>
          <span class="px-2.5 py-0.5 rounded-md bg-stage-void border border-gold/30 font-mono text-xs font-bold text-gold">
            {{ tbl.id }}
          </span>
        </div>
      </div>

      <!-- Employee List -->
      <div v-else class="flex-1 min-h-0 overflow-y-auto space-y-1.5 pr-1">
        <div
          v-for="emp in filteredEmployees"
          :key="emp.id"
          @click="selectedChallengerId = emp.id"
          class="flex items-center justify-between gap-2 px-3 py-2 rounded-xl border cursor-pointer transition-all"
          :class="
            selectedChallengerId === emp.id
              ? 'bg-gold/15 border-gold text-white'
              : 'bg-stage-card/70 border-stage-border/60 text-slate-300 hover:border-gold/40'
          "
        >
          <div class="min-w-0">
            <div class="text-sm font-bold truncate">{{ emp.name }}</div>
            <div class="text-[11px] text-slate-400 truncate">{{ emp.dept }}</div>
          </div>
          <EmployeeIdBadge :employee="emp" size="sm" />
        </div>
      </div>

      <!-- Mic Calibration Controls -->
      <div class="pt-2 border-t border-stage-border space-y-2.5 shrink-0">
        <div class="flex items-center justify-between text-xs">
          <span class="text-slate-300 font-bold flex items-center gap-1.5">
            <Sliders class="w-3.5 h-3.5 text-gold" />
            麥克風靈敏度
          </span>
          <span class="font-mono text-gold-bright tabular-nums">{{ sensitivity.toFixed(1) }}x</span>
        </div>
        <input
          v-model.number="sensitivity"
          type="range"
          min="0.5"
          max="2.2"
          step="0.1"
          class="w-full accent-amber-energy cursor-pointer"
        />
        <button
          type="button"
          :disabled="phase === 'shouting' || phase === 'countdown'"
          @click="calibrateNoiseFloor"
          class="w-full py-2 rounded-xl bg-stage-card hover:bg-stage-border/70 border border-stage-border text-xs font-bold text-slate-200 transition-colors disabled:opacity-40"
        >
          🔇 環境底噪歸零（目前偏移 -{{ noiseFloorOffset }} dB）
        </button>
      </div>
    </div>

    <!-- Center Column: Arcade Shout Arena -->
    <div
      class="col-span-12 lg:col-span-6 rounded-3xl bg-stage-elevated/80 border border-stage-border p-6 flex flex-col items-center justify-between relative overflow-hidden"
    >
      <!-- Challenger Header -->
      <div v-if="selectedEmployee" class="flex flex-wrap items-center justify-center gap-4 z-10">
        <div class="text-center">
          <div class="text-xs font-bold tracking-widest text-sprout-bright uppercase">
            齊喊口號：WE ARE GUCHII ！！！
          </div>
          <div class="flex items-center gap-3 mt-1 justify-center">
            <span class="text-3xl font-black text-white">{{ selectedEmployee.name }}</span>
            <span
              v-if="selectedEmployee.dept === '上台伴舞桌次'"
              class="px-3 py-1 rounded-lg bg-stage-void border border-gold/50 font-mono text-sm font-bold text-gold"
            >
              {{ selectedEmployee.id }}
            </span>
            <EmployeeIdBadge v-else :employee="selectedEmployee" size="md" />
          </div>
          <div class="flex items-center justify-center gap-3 mt-1 text-xs text-slate-400">
            <span>{{ selectedEmployee.dept }}</span>
            <label v-if="challengerTab === 'table'" class="inline-flex items-center gap-1.5 text-gold-bright font-bold">
              <span>該桌人數：</span>
              <input
                v-model.number="tableHeadcount"
                type="number"
                min="1"
                max="30"
                class="w-14 px-2 py-0.5 rounded-md bg-stage-void border border-gold/40 font-mono text-center text-white outline-none"
              />
              <span>人</span>
            </label>
          </div>
        </div>
      </div>

      <!-- Main Digital Readout -->
      <div class="w-full flex-1 flex flex-col items-center justify-center gap-5 my-2">
        <!-- Countdown Overlay -->
        <div v-if="phase === 'countdown'" class="text-center">
          <div class="text-sm font-bold text-amber-energy tracking-widest mb-2">準備吶喊・背景音樂已自動靜音</div>
          <div class="font-display text-9xl font-black gold-gradient-text animate-ping">
            {{ countdownNum }}
          </div>
        </div>

        <!-- Shouting / Idle / Result Meter -->
        <template v-else>
          <div class="flex items-baseline gap-8">
            <div class="text-center">
              <div class="text-xs font-bold text-slate-400 uppercase tracking-widest">即時分貝 LIVE</div>
              <div class="font-display text-5xl xl:text-6xl font-black text-slate-200 tabular-nums mt-1">
                {{ liveDb.toFixed(1) }}
              </div>
            </div>

            <div class="text-center px-8 py-4 rounded-3xl bg-stage-void/90 border-2 border-gold/60 shadow-gold-glow">
              <div class="text-xs font-bold text-gold uppercase tracking-widest flex items-center justify-center gap-1">
                <Flame class="w-4 h-4 text-crimson-glow" />
                <span>最高峰值 PEAK dB</span>
              </div>
              <div class="font-display text-6xl xl:text-7xl font-black gold-gradient-text tabular-nums mt-1">
                {{ peakDb.toFixed(1) }}
              </div>
            </div>
          </div>

          <!-- 24-Segment Arcade LED Bar -->
          <div class="w-full max-w-xl space-y-2">
            <div class="grid grid-cols-24 gap-1.5 h-10 p-2 rounded-2xl bg-stage-void border border-stage-border">
              <div
                v-for="(seg, idx) in meterSegments"
                :key="idx"
                class="rounded-sm transition-all duration-75"
                :class="seg.active ? `${seg.color} shadow-sm` : 'bg-slate-800/70'"
              ></div>
            </div>
            <div class="flex justify-between text-xs font-mono text-slate-500 px-1">
              <span>35 dB</span>
              <span>70 dB</span>
              <span class="text-amber-energy">95 dB</span>
              <span class="text-crimson-glow">115+ dB MAX</span>
            </div>
          </div>

          <!-- Shouting Timer -->
          <div v-if="phase === 'shouting'" class="text-center">
            <div
              class="inline-flex items-center gap-2 px-5 py-2 rounded-full bg-crimson/20 border border-crimson text-crimson-glow font-display text-2xl font-black tabular-nums animate-pulse"
            >
              <Mic class="w-6 h-6" />
              <span>剩餘 {{ shoutTimeLeft.toFixed(1) }} 秒！大聲喊出來！</span>
            </div>
          </div>

          <!-- Result Banner -->
          <div
            v-else-if="phase === 'result' && lastResult"
            class="w-full max-w-lg rounded-2xl p-4 bg-gradient-to-r from-gold/20 via-amber-energy/15 to-crimson/20 border border-gold text-center"
          >
            <div class="text-sm font-bold text-gold-bright">{{ lastResult.tierLabel }}</div>
            <div class="text-2xl xl:text-3xl font-black text-white mt-1">
              <template v-if="lastResult.headcount > 1">
                每人 <span class="text-sprout-bright font-mono">${{ lastResult.perPersonCash.toLocaleString() }}</span> × {{ lastResult.headcount }} 人 =
                <span class="text-gold-bright font-mono">NT$ {{ lastResult.cashValue.toLocaleString() }}</span>
              </template>
              <template v-else>
                獲得獎金 <span class="text-gold-bright font-mono">NT$ {{ lastResult.cashValue.toLocaleString() }}</span>
              </template>
            </div>
          </div>
        </template>

        <p v-if="micError" class="text-xs text-crimson-glow flex items-center gap-1.5">
          <MicOff class="w-4 h-4" />
          <span>{{ micError }}</span>
        </p>
      </div>

      <!-- Action Buttons -->
      <div class="flex items-center gap-3 z-10">
        <button
          v-if="phase === 'idle' || phase === 'result'"
          type="button"
          @click="startChallenge"
          class="inline-flex items-center gap-3 px-10 py-3.5 rounded-2xl bg-gradient-to-r from-crimson via-amber-energy to-gold text-stage-void font-black text-xl tracking-wider shadow-energy-glow hover:scale-[1.03] transition-transform"
        >
          <Play class="w-6 h-6 fill-current" />
          <span>{{ phase === 'result' ? '再戰一場！' : '開始 5 秒大聲公挑戰！' }}</span>
        </button>

        <button
          v-if="phase !== 'idle'"
          type="button"
          @click="resetStage"
          class="inline-flex items-center gap-2 px-5 py-3.5 rounded-2xl bg-stage-card border border-stage-border text-slate-300 font-bold hover:text-white transition-colors"
        >
          <RotateCcw class="w-5 h-5" />
          <span>重置</span>
        </button>
      </div>
    </div>

    <!-- Right Column: 5 Prize Tiers + Hero Leaderboard -->
    <div class="col-span-12 lg:col-span-3 flex flex-col gap-4 min-h-0">
      <!-- 5 Tiers -->
      <div class="rounded-3xl bg-stage-elevated/80 border border-stage-border p-4 shrink-0">
        <div class="text-sm font-black text-gold-bright mb-2.5">💰 5 級距獎金標準</div>
        <div class="space-y-1.5">
          <div
            v-for="tier in sortedTiers"
            :key="tier.minDb"
            class="flex items-center justify-between px-3 py-1.5 rounded-xl bg-stage-card/80 border border-stage-border/70 text-xs"
          >
            <span class="font-bold text-slate-200">{{ tier.label }}</span>
            <div class="flex items-center gap-2 font-mono">
              <span class="text-amber-energy">{{ tier.minDb }}+ dB</span>
              <span class="text-gold-bright font-bold">${{ tier.cashValue.toLocaleString() }}</span>
            </div>
          </div>
        </div>
      </div>

      <!-- Leaderboard -->
      <div class="flex-1 min-h-0 rounded-3xl bg-stage-elevated/80 border border-stage-border p-4 flex flex-col">
        <div class="text-sm font-black text-gold-bright flex items-center gap-2 mb-2.5 shrink-0">
          <Trophy class="w-4 h-4 text-gold" />
          <span>大聲公英雄榜（Top 10）</span>
        </div>
        <div v-if="sortedLeaderboard.length > 0" class="flex-1 min-h-0 overflow-y-auto space-y-2 pr-1">
          <div
            v-for="(rec, idx) in sortedLeaderboard"
            :key="rec.id"
            class="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-stage-card/90 border border-stage-border"
          >
            <div class="flex items-center gap-2.5 min-w-0">
              <span
                class="w-6 h-6 rounded-full flex items-center justify-center font-mono text-xs font-black shrink-0"
                :class="
                  idx === 0
                    ? 'bg-gold text-stage-void'
                    : idx === 1
                      ? 'bg-slate-300 text-stage-void'
                      : idx === 2
                        ? 'bg-amber-energy text-stage-void'
                        : 'bg-stage-void text-slate-400'
                "
              >
                {{ idx + 1 }}
              </span>
              <div class="min-w-0">
                <div class="text-sm font-bold text-white truncate">{{ rec.name }}</div>
                <div class="text-[11px] font-mono text-gold">{{ rec.peakDb.toFixed(1) }} dB ・ ${{ rec.cashValue.toLocaleString() }}</div>
              </div>
            </div>
            <span
              v-if="rec.dept === '上台伴舞桌次'"
              class="px-2.5 py-0.5 rounded-md bg-stage-void border border-gold/30 font-mono text-xs font-bold text-gold shrink-0"
            >
              {{ rec.empId }}
            </span>
            <EmployeeIdBadge
              v-else
              :employee="{ id: rec.empId, name: rec.name, dept: rec.dept }"
              size="sm"
            />
          </div>
        </div>
        <div v-else class="flex-1 flex items-center justify-center text-xs text-slate-500">
          尚無挑戰紀錄，快邀請同仁上台嘶吼！
        </div>
      </div>
    </div>
  </section>
</template>
