<script setup>
import { ref } from 'vue'
import { FileAudio, Plus, RotateCcw, Trash2, Upload, Users, X } from 'lucide-vue-next'
import { usePartyStore } from '../composables/usePartyStore'

defineProps({
  open: {
    type: Boolean,
    default: false,
  },
})

const emit = defineEmits(['close'])

const {
  state,
  importEmployeesFromText,
  loadMock120Employees,
  bindLocalAudioFiles,
  resetLotteryProgress,
  resetTableDraws,
  updateTableCount,
  resetAllData,
} = usePartyStore()

const activeTab = ref('employees') // 'employees' | 'prizes' | 'decibel'
const pasteText = ref('')
const tableCountInput = ref(state.tables.length)
const confirmResetAll = ref(false)

function handleImportText() {
  const count = importEmployeesFromText(pasteText.value)
  if (count > 0) {
    pasteText.value = ''
  }
}

function handleAudioUpload(e) {
  bindLocalAudioFiles(e.target.files)
  e.target.value = ''
}

function addNewPrize() {
  state.prizes.push({
    id: `prize-${Date.now()}`,
    name: '🎉 自訂新獎項',
    reward: '現金 NT$ 5,000',
    cashValue: 5000,
    totalQuota: 1,
    drawCount: 1,
  })
}

function removePrize(idx) {
  if (state.prizes.length <= 1) return
  state.prizes.splice(idx, 1)
}

function handleResetAll() {
  if (!confirmResetAll.value) {
    confirmResetAll.value = true
    setTimeout(() => {
      confirmResetAll.value = false
    }, 3500)
    return
  }
  resetAllData()
  confirmResetAll.value = false
}
</script>

<template>
  <Teleport to="body">
    <div v-if="open" class="fixed inset-0 z-50 flex justify-end">
      <!-- Backdrop -->
      <div class="fixed inset-0 bg-black/70 backdrop-blur-sm" @click="emit('close')"></div>

      <!-- Drawer Panel -->
      <aside
        class="relative z-10 w-full max-w-xl h-full bg-stage-elevated border-l border-stage-border flex flex-col shadow-2xl"
      >
        <!-- Header -->
        <div class="px-6 py-4 border-b border-stage-border flex items-center justify-between">
          <div>
            <h2 class="text-xl font-black text-gold-bright">⚙️ 活動設定後台</h2>
            <p class="text-xs text-slate-400 mt-0.5">所有變更即時寫入瀏覽器 localStorage，重新整理不遺失</p>
          </div>
          <button
            type="button"
            @click="emit('close')"
            class="p-2 rounded-xl bg-stage-card hover:bg-stage-border text-slate-300 hover:text-white"
          >
            <X class="w-5 h-5" />
          </button>
        </div>

        <!-- Tabs -->
        <div class="px-6 pt-3 pb-2 border-b border-stage-border flex gap-2">
          <button
            type="button"
            @click="activeTab = 'employees'"
            class="px-3.5 py-2 rounded-xl text-xs font-bold transition-colors"
            :class="
              activeTab === 'employees'
                ? 'bg-gold text-stage-void'
                : 'bg-stage-card text-slate-300 hover:text-white'
            "
          >
            👥 員工名單與音檔 ({{ state.employees.length }})
          </button>
          <button
            type="button"
            @click="activeTab = 'prizes'"
            class="px-3.5 py-2 rounded-xl text-xs font-bold transition-colors"
            :class="
              activeTab === 'prizes'
                ? 'bg-gold text-stage-void'
                : 'bg-stage-card text-slate-300 hover:text-white'
            "
          >
            🎰 抽籤獎項 ({{ state.prizes.length }})
          </button>
          <button
            type="button"
            @click="activeTab = 'decibel'"
            class="px-3.5 py-2 rounded-xl text-xs font-bold transition-colors"
            :class="
              activeTab === 'decibel'
                ? 'bg-gold text-stage-void'
                : 'bg-stage-card text-slate-300 hover:text-white'
            "
          >
            📢 大聲公 5 級距
          </button>
        </div>

        <!-- Content -->
        <div class="flex-1 overflow-y-auto p-6 space-y-5">
          <!-- Tab 1: Employees & Audio -->
          <div v-if="activeTab === 'employees'" class="space-y-5">
            <div class="p-4 rounded-2xl bg-stage-card border border-stage-border space-y-3">
              <div class="flex items-center justify-between">
                <h3 class="text-sm font-black text-white flex items-center gap-2">
                  <Users class="w-4 h-4 text-gold" />
                  <span>批次貼上 Excel / CSV 名單</span>
                </h3>
                <button
                  type="button"
                  @click="loadMock120Employees"
                  class="px-3 py-1.5 rounded-lg bg-gold/15 hover:bg-gold/25 border border-gold/40 text-gold-bright text-xs font-bold"
                >
                  一鍵載入 120 筆測試名單 (A001~A120)
                </button>
              </div>
              <p class="text-xs text-slate-400">
                格式：<code class="text-gold">工號, 部門, 姓名</code>（可選第 4 欄：<code class="text-gold">專屬音樂檔名</code>）
              </p>
              <textarea
                v-model="pasteText"
                rows="6"
                placeholder="A001, 研發一部, 王小明&#10;A002, 產品設計部, 林雅婷, A002.mp3"
                class="w-full p-3 rounded-xl bg-stage-void border border-stage-border focus:border-gold text-xs font-mono text-slate-200 outline-none"
              ></textarea>
              <button
                type="button"
                @click="handleImportText"
                class="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-gradient-to-r from-gold to-amber-energy text-stage-void font-black text-xs"
              >
                <Upload class="w-4 h-4" />
                <span>覆蓋匯入員工名單</span>
              </button>
            </div>

            <!-- Batch Local Audio Upload -->
            <div class="p-4 rounded-2xl bg-stage-card border border-stage-border space-y-3">
              <h3 class="text-sm font-black text-white flex items-center gap-2">
                <FileAudio class="w-4 h-4 text-gold" />
                <span>批次匯入本機員工專屬音檔</span>
              </h3>
              <p class="text-xs text-slate-400 leading-relaxed">
                預設讀取 <code class="text-gold">public/audio/employees/{工號}.mp3</code>；也可在此多選本機 MP3 檔案（如
                <code class="text-gold">A001.mp3</code>），系統會透過 <code class="text-gold">URL.createObjectURL</code> 自動依檔名配對工號。
              </p>
              <label
                class="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-stage-void hover:bg-stage-border/60 border border-gold/50 text-gold-bright text-xs font-bold cursor-pointer transition-colors"
              >
                <Upload class="w-4 h-4" />
                <span>選擇本機音檔（支援多選）</span>
                <input type="file" multiple accept="audio/*" class="hidden" @change="handleAudioUpload" />
              </label>
            </div>
          </div>

          <!-- Tab 2: Prizes -->
          <div v-if="activeTab === 'prizes'" class="space-y-4">
            <!-- Table Dance Settings -->
            <div class="p-4 rounded-2xl bg-stage-card border border-crimson/40 space-y-3">
              <div class="flex items-center justify-between">
                <h3 class="text-sm font-black text-crimson-glow">💃 桌次上台伴舞設定</h3>
                <button
                  type="button"
                  @click="resetTableDraws"
                  class="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-crimson/15 border border-crimson/40 text-crimson-glow text-xs font-bold"
                >
                  <RotateCcw class="w-3 h-3" />
                  <span>重置桌次抽籤</span>
                </button>
              </div>
              <div class="grid grid-cols-3 gap-2.5 items-end text-xs">
                <div>
                  <label class="text-slate-400">總桌數</label>
                  <input
                    v-model.number="tableCountInput"
                    type="number"
                    min="1"
                    max="60"
                    class="w-full mt-1 px-2.5 py-1.5 rounded-lg bg-stage-void border border-stage-border font-mono text-white outline-none"
                  />
                </div>
                <div>
                  <label class="text-slate-400">單次抽出桌數</label>
                  <input
                    v-model.number="state.tableDrawCount"
                    type="number"
                    min="1"
                    max="10"
                    class="w-full mt-1 px-2.5 py-1.5 rounded-lg bg-stage-void border border-stage-border font-mono text-white outline-none"
                  />
                </div>
                <button
                  type="button"
                  @click="updateTableCount(tableCountInput)"
                  class="py-2 rounded-lg bg-gold text-stage-void font-black text-xs"
                >
                  套用桌數
                </button>
              </div>
            </div>

            <div class="flex items-center justify-between">
              <button
                type="button"
                @click="addNewPrize"
                class="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-gold text-stage-void font-black text-xs"
              >
                <Plus class="w-4 h-4" />
                <span>新增獎項</span>
              </button>

              <button
                type="button"
                @click="resetLotteryProgress"
                class="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-crimson/15 border border-crimson/40 text-crimson-glow text-xs font-bold"
              >
                <RotateCcw class="w-3.5 h-3.5" />
                <span>重置抽籤紀錄</span>
              </button>
            </div>

            <div
              v-for="(prize, idx) in state.prizes"
              :key="prize.id"
              class="p-4 rounded-2xl bg-stage-card border border-stage-border space-y-3"
            >
              <div class="flex items-center justify-between gap-2">
                <input
                  v-model="prize.name"
                  type="text"
                  class="flex-1 px-3 py-1.5 rounded-lg bg-stage-void border border-stage-border focus:border-gold text-sm font-bold text-gold-bright outline-none"
                />
                <button
                  type="button"
                  @click="removePrize(idx)"
                  class="p-1.5 rounded-lg text-slate-400 hover:text-crimson-glow"
                  title="刪除獎項"
                >
                  <Trash2 class="w-4 h-4" />
                </button>
              </div>
              <div class="grid grid-cols-2 gap-2.5 text-xs">
                <div>
                  <label class="text-slate-400">獎品 / 顯示內容</label>
                  <input
                    v-model="prize.reward"
                    type="text"
                    class="w-full mt-1 px-2.5 py-1.5 rounded-lg bg-stage-void border border-stage-border text-white outline-none"
                  />
                </div>
                <div>
                  <label class="text-slate-400">折合現金統計 (NT$)</label>
                  <input
                    v-model.number="prize.cashValue"
                    type="number"
                    min="0"
                    class="w-full mt-1 px-2.5 py-1.5 rounded-lg bg-stage-void border border-stage-border font-mono text-white outline-none"
                  />
                </div>
                <div>
                  <label class="text-slate-400">總名額</label>
                  <input
                    v-model.number="prize.totalQuota"
                    type="number"
                    min="1"
                    class="w-full mt-1 px-2.5 py-1.5 rounded-lg bg-stage-void border border-stage-border font-mono text-white outline-none"
                  />
                </div>
                <div>
                  <label class="text-slate-400">單次抽出人數</label>
                  <input
                    v-model.number="prize.drawCount"
                    type="number"
                    min="1"
                    max="20"
                    class="w-full mt-1 px-2.5 py-1.5 rounded-lg bg-stage-void border border-stage-border font-mono text-white outline-none"
                  />
                </div>
              </div>
            </div>
          </div>

          <!-- Tab 3: Decibel 5 Tiers -->
          <div v-if="activeTab === 'decibel'" class="space-y-3">
            <p class="text-xs text-slate-400">自訂大聲公挑戰 5 個峰值分貝獎金級距：</p>
            <div
              v-for="(tier, idx) in state.decibelTiers"
              :key="idx"
              class="p-3.5 rounded-2xl bg-stage-card border border-stage-border grid grid-cols-12 gap-2.5 items-end text-xs"
            >
              <div class="col-span-5">
                <label class="text-slate-400">級距稱號</label>
                <input
                  v-model="tier.label"
                  type="text"
                  class="w-full mt-1 px-2.5 py-1.5 rounded-lg bg-stage-void border border-stage-border text-white outline-none"
                />
              </div>
              <div class="col-span-3">
                <label class="text-slate-400">門檻 (dB)</label>
                <input
                  v-model.number="tier.minDb"
                  type="number"
                  min="30"
                  max="130"
                  class="w-full mt-1 px-2.5 py-1.5 rounded-lg bg-stage-void border border-stage-border font-mono text-amber-energy outline-none"
                />
              </div>
              <div class="col-span-4">
                <label class="text-slate-400">獎金 (NT$)</label>
                <input
                  v-model.number="tier.cashValue"
                  type="number"
                  min="0"
                  step="500"
                  class="w-full mt-1 px-2.5 py-1.5 rounded-lg bg-stage-void border border-stage-border font-mono text-gold-bright outline-none"
                />
              </div>
            </div>
          </div>
        </div>

        <!-- Footer Danger Zone -->
        <div class="px-6 py-4 border-t border-stage-border flex items-center justify-between bg-stage-void/70">
          <span class="text-xs text-slate-500">資料安全自動存檔中</span>
          <button
            type="button"
            @click="handleResetAll"
            class="px-4 py-2 rounded-xl text-xs font-bold border transition-all"
            :class="
              confirmResetAll
                ? 'bg-crimson text-white border-crimson-glow'
                : 'bg-crimson/10 text-crimson-glow border-crimson/30 hover:bg-crimson/20'
            "
          >
            {{ confirmResetAll ? '⚠️ 再次點擊確認清空所有資料' : '🗑️ 重置全部活動資料' }}
          </button>
        </div>
      </aside>
    </div>
  </Teleport>
</template>
