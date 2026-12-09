<script setup>
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import confetti from 'canvas-confetti'
import { Megaphone, RotateCcw, Sparkles, Square, Play, Zap, CheckCircle2 } from 'lucide-vue-next'
import { usePartyStore } from '../composables/usePartyStore'
import { audioEngine } from '../utils/audioEngine'
import EmployeeIdBadge from './EmployeeIdBadge.vue'

const props = defineProps({
  isActive: {
    type: Boolean,
    default: true,
  },
})

const emit = defineEmits(['goToDecibel'])

const {
  state,
  eligibleEmployees,
  eligibleTables,
  getPrizeRemainingQuota,
  addBonusPrize,
  recordLotteryWinners,
  forfeitLotteryRecord,
  recordTableDraw,
  forfeitTableDrawRecord,
  resetTableDraws,
  recordWishWallBonus,
  setPendingDecibelTarget,
  addToast,
} = usePartyStore()

const selectedPrizeId = ref(state.prizes[0]?.id || '')
const phase = ref('idle') // 'idle' | 'rolling' | 'decelerating' | 'revealed' | 'wish'
const rollingCandidates = ref([])
const currentWinners = ref([]) // array of { record, employee }
const showBonusForm = ref(false)
const showWishForm = ref(false)
const lastWishCard = ref(null)
const wishForm = ref({
  empId: state.employees[0]?.id || '',
  wishText: '希望團隊業績長紅，身體健康！',
  cashValue: 3000,
})
const bonusForm = ref({
  name: '長官現場加碼紅包',
  cashValue: 10000,
  totalQuota: 1,
})

let rollTimer = null
let decelRaf = null

const isTableDanceMode = computed(() => selectedPrizeId.value === 'TABLE_DANCE')

const selectedPrize = computed(() => {
  if (isTableDanceMode.value) {
    return {
      id: 'TABLE_DANCE',
      name: '💃 桌次上台伴舞',
      reward: '抽中桌次上台熱舞，下台前至「大聲公換現金」喊聲領獎金！',
      drawCount: state.tableDrawCount || 1,
    }
  }
  return state.prizes.find((p) => p.id === selectedPrizeId.value) || state.prizes[0]
})

const remainingQuota = computed(() => {
  if (isTableDanceMode.value) return eligibleTables.value.length
  if (!selectedPrize.value) return 0
  return getPrizeRemainingQuota(selectedPrize.value.id)
})

const activePool = computed(() => (isTableDanceMode.value ? eligibleTables.value : eligibleEmployees.value))

const actualDrawCount = computed(() => {
  if (!selectedPrize.value) return 0
  return Math.min(selectedPrize.value.drawCount || 1, remainingQuota.value, activePool.value.length)
})

watch(
  () => state.prizes,
  (list) => {
    if (selectedPrizeId.value !== 'TABLE_DANCE' && !list.find((p) => p.id === selectedPrizeId.value)) {
      selectedPrizeId.value = list[0]?.id || ''
    }
  },
  { deep: true }
)

function pickRandomDistinct(pool, count) {
  const copy = [...pool]
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[copy[i], copy[j]] = [copy[j], copy[i]]
  }
  return copy.slice(0, count)
}

function startRolling() {
  if (!selectedPrize.value) return
  if (isTableDanceMode.value && remainingQuota.value <= 0) {
    resetTableDraws()
    addToast('所有桌次皆已上台過一輪，已自動重置並開啟新一輪！', 'info')
  } else if (remainingQuota.value <= 0) {
    addToast(`「${selectedPrize.value.name}」名額已全數抽完，請切換獎項或使用現場加碼！`, 'warning')
    return
  }
  if (activePool.value.length === 0) {
    addToast(isTableDanceMode.value ? '已無未上台桌次！' : '所有未中獎同仁皆已抽完！', 'warning')
    return
  }

  phase.value = 'rolling'
  currentWinners.value = []
  const count = actualDrawCount.value

  rollTimer = setInterval(() => {
    rollingCandidates.value = pickRandomDistinct(activePool.value, count)
    audioEngine.playTick()
  }, 65)
}

function stopAndReveal() {
  if (phase.value !== 'rolling') return
  clearInterval(rollTimer)
  rollTimer = null
  phase.value = 'decelerating'

  const count = actualDrawCount.value
  const finalWinners = pickRandomDistinct(activePool.value, count)
  const duration = 1800
  const startTime = performance.now()
  let lastTickProgress = 0
  let landedOnFinal = false

  const step = (now) => {
    const elapsed = now - startTime
    const t = Math.min(1, elapsed / duration)
    // EaseOutQuart
    const eased = 1 - Math.pow(1 - t, 4)

    // Slow down tick frequency as eased approaches 1; land on finalWinners for the last beat
    if (!landedOnFinal && eased >= 0.92) {
      landedOnFinal = true
      rollingCandidates.value = finalWinners
      audioEngine.playTick()
    } else if (!landedOnFinal && eased - lastTickProgress > 0.08 + t * 0.14) {
      lastTickProgress = eased
      rollingCandidates.value = pickRandomDistinct(activePool.value, count)
      audioEngine.playTick()
    }

    if (t < 1) {
      decelRaf = requestAnimationFrame(step)
    } else {
      rollingCandidates.value = finalWinners
      const records = isTableDanceMode.value
        ? recordTableDraw(finalWinners)
        : recordLotteryWinners(selectedPrize.value, finalWinners)
      currentWinners.value = records.map((rec, i) => ({
        record: rec,
        employee: finalWinners[i],
      }))
      phase.value = 'revealed'
      audioEngine.playWinCelebration()
      fireGoldConfetti()
    }
  }

  decelRaf = requestAnimationFrame(step)
}

function fireGoldConfetti() {
  const colors = ['#F5C451', '#FFE28A', '#FF7A1A', '#FF2E54', '#FFFFFF']
  confetti({
    particleCount: 110,
    spread: 85,
    origin: { y: 0.58 },
    colors,
  })
  setTimeout(() => {
    confetti({
      particleCount: 65,
      angle: 60,
      spread: 60,
      origin: { x: 0.15, y: 0.65 },
      colors,
    })
    confetti({
      particleCount: 65,
      angle: 120,
      spread: 60,
      origin: { x: 0.85, y: 0.65 },
      colors,
    })
  }, 220)
}

function toggleDraw() {
  if (phase.value === 'rolling') {
    stopAndReveal()
  } else if (phase.value === 'idle' || phase.value === 'revealed') {
    startRolling()
  }
}

function handleForfeitAndRedraw(winnerEntry) {
  if (isTableDanceMode.value) {
    forfeitTableDrawRecord(winnerEntry.record.id)
    winnerEntry.record.status = '棄權'
    if (eligibleTables.value.length > 0) {
      const [replacement] = pickRandomDistinct(eligibleTables.value, 1)
      const [newRec] = recordTableDraw([replacement])
      const idx = currentWinners.value.findIndex((w) => w.record.id === winnerEntry.record.id)
      if (idx !== -1) {
        currentWinners.value[idx] = { record: newRec, employee: replacement }
      }
      audioEngine.playWinCelebration()
      fireGoldConfetti()
    }
    return
  }

  forfeitLotteryRecord(winnerEntry.record.id)
  winnerEntry.record.status = '棄權'

  // Redraw 1 replacement immediately if pool available
  if (eligibleEmployees.value.length > 0 && remainingQuota.value > 0) {
    const [replacement] = pickRandomDistinct(eligibleEmployees.value, 1)
    const [newRec] = recordLotteryWinners(selectedPrize.value, [replacement])
    const idx = currentWinners.value.findIndex((w) => w.record.id === winnerEntry.record.id)
    if (idx !== -1) {
      currentWinners.value[idx] = { record: newRec, employee: replacement }
    }
    audioEngine.playWinCelebration()
    fireGoldConfetti()
  }
}

function goShoutForTable(tableObj) {
  setPendingDecibelTarget(tableObj)
  emit('goToDecibel')
}

function submitBonusPrize() {
  if (!bonusForm.value.name.trim()) return
  const created = addBonusPrize({
    name: bonusForm.value.name.trim(),
    cashValue: bonusForm.value.cashValue,
    reward: `現金 NT$ ${Number(bonusForm.value.cashValue || 0).toLocaleString()}`,
    totalQuota: bonusForm.value.totalQuota,
  })
  selectedPrizeId.value = created.id
  showBonusForm.value = false
  phase.value = 'idle'
  currentWinners.value = []
}

function submitWishBonus() {
  const emp = state.employees.find((e) => e.id === wishForm.value.empId) || {
    id: wishForm.value.empId || 'WISH',
    dept: '希望牆心願卡',
    name: wishForm.value.empId || '幸運同仁',
  }
  const rec = recordWishWallBonus({
    empId: emp.id,
    dept: emp.dept,
    name: emp.name,
    wishText: wishForm.value.wishText.trim(),
    cashValue: wishForm.value.cashValue,
  })
  lastWishCard.value = { rec, emp, wishText: wishForm.value.wishText.trim() }
  showWishForm.value = false
  phase.value = 'wish'
  audioEngine.playWinCelebration()
  fireGoldConfetti()
}

function handleKeydown(e) {
  if (!props.isActive) return
  const tag = document.activeElement?.tagName
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return
  if (e.code === 'Space') {
    e.preventDefault()
    toggleDraw()
  }
}

onMounted(() => {
  window.addEventListener('keydown', handleKeydown)
})

onUnmounted(() => {
  window.removeEventListener('keydown', handleKeydown)
  clearInterval(rollTimer)
  cancelAnimationFrame(decelRaf)
})
</script>

<template>
  <section class="h-full flex flex-col px-6 py-4 gap-4 overflow-hidden relative">
    <!-- Top Prize Bar -->
    <div class="flex flex-wrap items-center justify-between gap-3 shrink-0">
      <div class="flex items-center gap-2.5 overflow-x-auto pb-1">
        <button
          v-for="prize in state.prizes"
          :key="prize.id"
          type="button"
          :disabled="phase === 'rolling' || phase === 'decelerating'"
          @click="
            () => {
              selectedPrizeId = prize.id
              phase = 'idle'
              currentWinners = []
            }
          "
          class="px-4 py-2 rounded-xl border text-sm font-bold transition-all whitespace-nowrap flex items-center gap-2 disabled:opacity-60"
          :class="
            selectedPrizeId === prize.id
              ? 'bg-gradient-to-r from-gold/25 to-amber-energy/20 border-gold text-gold-bright shadow-gold-glow'
              : 'bg-stage-card border-stage-border text-slate-300 hover:border-gold/40'
          "
        >
          <span>{{ prize.name }}</span>
          <span
            class="px-2 py-0.5 rounded-md text-xs font-mono tabular-nums"
            :class="getPrizeRemainingQuota(prize.id) > 0 ? 'bg-stage-void text-gold' : 'bg-slate-800 text-slate-500'"
          >
            餘 {{ getPrizeRemainingQuota(prize.id) }}/{{ prize.totalQuota }}
          </span>
        </button>

        <!-- Dedicated Table Dance Draw Pill -->
        <button
          type="button"
          :disabled="phase === 'rolling' || phase === 'decelerating'"
          @click="
            () => {
              selectedPrizeId = 'TABLE_DANCE'
              phase = 'idle'
              currentWinners = []
            }
          "
          class="px-4 py-2 rounded-xl border text-sm font-bold transition-all whitespace-nowrap flex items-center gap-2 disabled:opacity-60"
          :class="
            selectedPrizeId === 'TABLE_DANCE'
              ? 'bg-gradient-to-r from-crimson/30 via-amber-energy/25 to-gold/25 border-crimson-glow text-gold-bright shadow-crimson-glow'
              : 'bg-stage-card border-crimson/40 text-crimson-glow hover:border-crimson-glow'
          "
        >
          <span>💃 桌次上台伴舞</span>
          <span class="px-2 py-0.5 rounded-md text-xs font-mono tabular-nums bg-stage-void text-gold">
            餘 {{ eligibleTables.length }}/{{ state.tables.length }} 桌
          </span>
        </button>
      </div>

      <!-- Quick Bonus & Hope Wall Wish Buttons -->
      <div class="relative shrink-0 flex items-center gap-2">
        <button
          type="button"
          @click="
            () => {
              showWishForm = !showWishForm
              showBonusForm = false
            }
          "
          class="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-gradient-to-r from-sprout to-sprout-deep text-stage-void font-black text-sm shadow-gold-glow hover:scale-[1.02] transition-transform"
        >
          <span>🌱 希望牆心願加碼</span>
        </button>

        <button
          type="button"
          @click="
            () => {
              showBonusForm = !showBonusForm
              showWishForm = false
            }
          "
          class="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-gradient-to-r from-amber-energy to-crimson text-white font-black text-sm shadow-energy-glow hover:scale-[1.02] transition-transform"
        >
          <Zap class="w-4 h-4" />
          <span>⚡ 長官現場加碼</span>
        </button>

        <!-- Hope Wall Wish Popover -->
        <div
          v-if="showWishForm"
          class="absolute right-0 top-12 w-80 p-4 rounded-2xl bg-stage-elevated border border-sprout/60 shadow-2xl z-40 space-y-3"
        >
          <div class="text-sm font-black text-sprout-bright flex items-center justify-between">
            <span>🌱 長官希望牆心願加碼</span>
            <button type="button" @click="showWishForm = false" class="text-slate-400 hover:text-white text-xs">
              關閉
            </button>
          </div>
          <div>
            <label class="text-xs text-slate-400">署名同仁（選擇工號）</label>
            <select
              v-model="wishForm.empId"
              class="w-full mt-1 px-3 py-1.5 rounded-lg bg-stage-void border border-stage-border focus:border-sprout text-sm text-white outline-none"
            >
              <option v-for="e in state.employees" :key="e.id" :value="e.id">
                {{ e.id }} - {{ e.name }}（{{ e.dept }}）
              </option>
            </select>
          </div>
          <div>
            <label class="text-xs text-slate-400">心願卡內容</label>
            <input
              v-model="wishForm.wishText"
              type="text"
              class="w-full mt-1 px-3 py-1.5 rounded-lg bg-stage-void border border-stage-border focus:border-sprout text-sm text-white outline-none"
            />
          </div>
          <div>
            <label class="text-xs text-slate-400">加碼紅包金額 (NT$)</label>
            <input
              v-model.number="wishForm.cashValue"
              type="number"
              min="0"
              step="500"
              class="w-full mt-1 px-3 py-1.5 rounded-lg bg-stage-void border border-stage-border focus:border-sprout text-sm font-mono text-white outline-none"
            />
          </div>
          <button
            type="button"
            @click="submitWishBonus"
            class="w-full py-2 rounded-xl bg-gradient-to-r from-sprout to-gold text-stage-void font-black text-sm hover:opacity-95"
          >
            🌱 實現心願並公開頒獎！
          </button>
        </div>

        <!-- 3-Second Inline Bonus Popover -->
        <div
          v-if="showBonusForm"
          class="absolute right-0 top-12 w-80 p-4 rounded-2xl bg-stage-elevated border border-gold/60 shadow-2xl z-40 space-y-3"
        >
          <div class="text-sm font-black text-gold-bright flex items-center justify-between">
            <span>⚡ 3 秒現場加碼開抽</span>
            <button type="button" @click="showBonusForm = false" class="text-slate-400 hover:text-white text-xs">
              關閉
            </button>
          </div>
          <div>
            <label class="text-xs text-slate-400">加碼獎項名稱</label>
            <input
              v-model="bonusForm.name"
              type="text"
              class="w-full mt-1 px-3 py-1.5 rounded-lg bg-stage-void border border-stage-border focus:border-gold text-sm text-white outline-none"
            />
          </div>
          <div class="grid grid-cols-2 gap-2">
            <div>
              <label class="text-xs text-slate-400">現金金額 (NT$)</label>
              <input
                v-model.number="bonusForm.cashValue"
                type="number"
                min="0"
                step="500"
                class="w-full mt-1 px-3 py-1.5 rounded-lg bg-stage-void border border-stage-border focus:border-gold text-sm font-mono text-white outline-none"
              />
            </div>
            <div>
              <label class="text-xs text-slate-400">加碼名額</label>
              <input
                v-model.number="bonusForm.totalQuota"
                type="number"
                min="1"
                max="20"
                class="w-full mt-1 px-3 py-1.5 rounded-lg bg-stage-void border border-stage-border focus:border-gold text-sm font-mono text-white outline-none"
              />
            </div>
          </div>
          <button
            type="button"
            @click="submitBonusPrize"
            class="w-full py-2 rounded-xl bg-gradient-to-r from-gold to-amber-energy text-stage-void font-black text-sm hover:opacity-95"
          >
            立即建立並切換至此獎項
          </button>
        </div>
      </div>
    </div>

    <!-- Center Hero Stage -->
    <div
      class="flex-1 min-h-0 rounded-3xl border border-stage-border/90 bg-stage-elevated/70 backdrop-blur-md p-4 xl:p-6 flex flex-col items-center justify-between relative overflow-hidden"
    >
      <!-- Selected Prize Banner -->
      <div v-if="selectedPrize" class="text-center space-y-0.5 z-10 shrink-0">
        <div class="inline-flex items-center gap-2 px-3.5 py-0.5 rounded-full bg-gold/10 border border-gold/30 text-gold text-xs font-bold tracking-widest">
          <Sparkles class="w-3.5 h-3.5" />
          <span v-if="isTableDanceMode">
            未上台桌次池：{{ eligibleTables.length }} 桌 ・ 單次抽出 {{ selectedPrize.drawCount }} 桌
          </span>
          <span v-else>
            未中獎候選池：{{ eligibleEmployees.length }} 人 ・ 單次抽出 {{ selectedPrize.drawCount }} 人
          </span>
        </div>
        <h2 class="text-2xl xl:text-4xl font-black gold-gradient-text tracking-wide pt-0.5">
          {{ selectedPrize.name }}
        </h2>
        <p class="text-sm xl:text-lg font-bold text-amber-energy">{{ selectedPrize.reward }}</p>
      </div>

      <!-- Rolling / Revealed Cards Area -->
      <div class="w-full max-w-6xl flex-1 flex items-center justify-center my-2 min-h-0 overflow-y-auto">
        <!-- Idle State -->
        <div v-if="phase === 'idle'" class="text-center space-y-3">
          <div
            class="w-28 h-28 mx-auto rounded-full bg-gradient-to-br from-gold/20 to-crimson/20 border-2 border-gold/40 flex items-center justify-center shadow-gold-glow"
          >
            <span class="text-5xl">🎰</span>
          </div>
          <p class="text-xl font-bold text-slate-300">
            準備抽出 <span class="text-gold-bright font-black">{{ actualDrawCount }}</span> 位幸運得主
          </p>
          <p class="text-sm text-slate-500">點擊下方「開始抽獎」或直接按下空白鍵（Spacebar）</p>
        </div>

        <!-- Hope Wall Wish Card Reveal -->
        <div v-else-if="phase === 'wish' && lastWishCard" class="w-full max-w-xl mx-auto">
          <div class="rounded-3xl p-6 border-2 border-sprout bg-gradient-to-b from-sprout/20 via-stage-card to-stage-void text-center shadow-gold-glow space-y-3">
            <div class="text-xs font-bold tracking-widest text-sprout-bright">🌱 希望成真・長官心願特別加碼</div>
            <div class="text-4xl font-black text-white">{{ lastWishCard.emp.name }}</div>
            <div class="text-sm text-slate-300">{{ lastWishCard.emp.dept }}</div>
            <div class="p-3 rounded-xl bg-stage-void/80 border border-sprout/40 text-lg font-bold text-gold-bright">
              「{{ lastWishCard.wishText }}」
            </div>
            <div class="text-2xl font-black text-gold font-mono">
              獲得加碼紅包 NT$ {{ lastWishCard.rec.cashValue.toLocaleString() }}
            </div>
            <div class="flex justify-center pt-1">
              <EmployeeIdBadge :employee="lastWishCard.emp" size="md" />
            </div>
          </div>
        </div>

        <!-- Rolling / Decelerating State -->
        <div
          v-else-if="phase === 'rolling' || phase === 'decelerating'"
          class="w-full grid gap-4"
          :class="
            rollingCandidates.length === 1
              ? 'grid-cols-1 max-w-lg mx-auto'
              : rollingCandidates.length <= 3
                ? 'grid-cols-1 md:grid-cols-3'
                : 'grid-cols-2 md:grid-cols-3 lg:grid-cols-5'
          "
        >
          <div
            v-for="(cand, idx) in rollingCandidates"
            :key="idx"
            class="rounded-2xl p-5 border-2 border-gold/70 bg-gradient-to-b from-stage-card to-stage-void text-center shadow-gold-glow"
          >
            <div class="font-mono text-lg font-bold text-gold tracking-widest">{{ cand.id }}</div>
            <div class="text-3xl xl:text-4xl font-black text-white my-2 truncate">{{ cand.name }}</div>
            <div class="text-sm font-medium text-slate-400">{{ cand.dept }}</div>
          </div>
        </div>

        <!-- Revealed Winners State -->
        <div
          v-else-if="phase === 'revealed'"
          class="w-full grid gap-4"
          :class="
            currentWinners.length === 1
              ? 'grid-cols-1 max-w-xl mx-auto'
              : currentWinners.length <= 3
                ? 'grid-cols-1 md:grid-cols-3'
                : 'grid-cols-2 md:grid-cols-3 lg:grid-cols-5'
          "
        >
          <div
            v-for="item in currentWinners"
            :key="item.record.id"
            class="relative rounded-2xl p-4 xl:p-5 border-2 bg-gradient-to-b from-gold/20 via-stage-card to-stage-void text-center transition-all"
            :class="
              item.record.status === '棄權'
                ? 'border-slate-700 opacity-50'
                : 'border-gold-bright shadow-gold-glow animate-pulse-border'
            "
          >
            <!-- Top-right Forfeit & Redraw button -->
            <button
              v-if="item.record.status === '已領取'"
              type="button"
              @click="handleForfeitAndRedraw(item)"
              title="不在現場 / 棄權重抽"
              class="absolute top-2.5 right-2.5 inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-crimson/20 hover:bg-crimson/40 border border-crimson/40 text-crimson-glow text-[11px] font-bold transition-colors"
            >
              <RotateCcw class="w-3 h-3" />
              <span>棄權重抽</span>
            </button>

            <div class="text-xs font-bold text-emerald-400 flex items-center justify-center gap-1 mb-1">
              <CheckCircle2 class="w-3.5 h-3.5" />
              <span>{{ isTableDanceMode ? '有請上台伴舞！' : '恭喜中獎' }}</span>
            </div>

            <div class="text-sm font-bold text-slate-300">{{ item.employee.dept }}</div>
            <div
              class="font-black text-white my-1.5 tracking-wide truncate"
              :class="currentWinners.length === 1 ? 'text-4xl xl:text-5xl' : 'text-2xl xl:text-4xl'"
            >
              {{ item.employee.name }}
            </div>

            <div v-if="isTableDanceMode" class="mt-2 flex flex-col items-center gap-2">
              <span class="px-3 py-1 rounded-lg bg-stage-void border border-gold/40 font-mono text-sm font-bold text-gold">
                {{ item.employee.id }}
              </span>
              <button
                v-if="item.record.status !== '棄權'"
                type="button"
                @click="goShoutForTable(item.employee)"
                class="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-gradient-to-r from-crimson via-amber-energy to-gold text-stage-void font-black text-sm shadow-energy-glow hover:scale-[1.03] transition-transform"
              >
                <Megaphone class="w-4 h-4" />
                <span>下台前喊聲！前往大聲公換現金</span>
              </button>
            </div>
            <div v-else class="mt-3 flex justify-center">
              <EmployeeIdBadge :employee="item.employee" :size="currentWinners.length === 1 ? 'lg' : 'md'" />
            </div>
          </div>
        </div>
      </div>

      <!-- Main Action CTA -->
      <div class="shrink-0 z-10 flex items-center gap-4">
        <button
          type="button"
          :disabled="phase === 'decelerating' || (!isTableDanceMode && phase !== 'rolling' && remainingQuota <= 0)"
          @click="toggleDraw"
          class="inline-flex items-center gap-3 px-10 py-3 rounded-2xl font-black text-lg xl:text-xl tracking-wider transition-all duration-200 disabled:opacity-40 disabled:cursor-not-allowed"
          :class="
            phase === 'rolling'
              ? 'bg-gradient-to-r from-crimson to-amber-energy text-white shadow-crimson-glow scale-105'
              : 'bg-gradient-to-r from-gold-bright via-gold to-amber-energy text-stage-void shadow-gold-glow hover:scale-[1.03]'
          "
        >
          <Square v-if="phase === 'rolling'" class="w-6 h-6 fill-current" />
          <Play v-else class="w-6 h-6 fill-current" />
          <span>
            {{
              phase === 'rolling'
                ? '停止並揭曉！（Space）'
                : phase === 'decelerating'
                  ? '命運減速揭曉中...'
                  : remainingQuota <= 0
                    ? isTableDanceMode
                      ? '全部桌次已輪完！開始新一輪（Space）'
                      : '本獎項名額已抽完'
                    : '開始抽獎！（Space）'
            }}
          </span>
        </button>
      </div>
    </div>
  </section>
</template>
