<script setup>
import { computed, ref, watch } from 'vue'
import { ChevronLeft, ChevronRight, Search, Users, X } from 'lucide-vue-next'
import { usePartyStore } from '../composables/usePartyStore'
import { audioEngine } from '../utils/audioEngine'
import EmployeeIdBadge from './EmployeeIdBadge.vue'

const { state, wonEmployeeIds } = usePartyStore()

const searchQuery = ref('')
const currentPage = ref(1)
const pageSize = 20

const filteredEmployees = computed(() => {
  const q = searchQuery.value.trim().toLowerCase()
  if (!q) return state.employees
  return state.employees.filter(
    (e) =>
      e.id.toLowerCase().includes(q) ||
      e.name.toLowerCase().includes(q) ||
      e.dept.toLowerCase().includes(q)
  )
})

const totalPages = computed(() => Math.max(1, Math.ceil(filteredEmployees.value.length / pageSize)))

watch(filteredEmployees, () => {
  if (currentPage.value > totalPages.value) {
    currentPage.value = 1
  }
})

watch(searchQuery, () => {
  currentPage.value = 1
})

const pagedEmployees = computed(() => {
  const start = (currentPage.value - 1) * pageSize
  return filteredEmployees.value.slice(start, start + pageSize)
})
</script>

<template>
  <section class="h-full flex flex-col px-6 py-4 gap-3.5 overflow-hidden">
    <!-- Top Control Bar -->
    <div class="flex flex-wrap items-center justify-between gap-3 shrink-0">
      <div class="flex items-center gap-3">
        <div
          class="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-stage-card border border-stage-border text-sm font-bold text-slate-200"
        >
          <Users class="w-4 h-4 text-gold" />
          <span>員工總數：</span>
          <span class="font-mono text-gold-bright tabular-nums">{{ state.employees.length }}</span>
          <span class="text-slate-500">|</span>
          <span class="text-xs text-slate-400">點擊「工號徽章」立即播放專屬出場音樂</span>
        </div>

        <!-- Search Input -->
        <div class="relative w-64 xl:w-80">
          <Search class="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            v-model="searchQuery"
            type="text"
            placeholder="即時搜尋工號、姓名或部門..."
            class="w-full pl-10 pr-8 py-2 rounded-xl bg-stage-elevated border border-stage-border focus:border-gold text-sm text-white placeholder-slate-500 outline-none transition-colors"
          />
          <button
            v-if="searchQuery"
            type="button"
            @click="searchQuery = ''"
            class="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
          >
            <X class="w-4 h-4" />
          </button>
        </div>
      </div>

      <!-- Pagination Controls -->
      <div class="flex items-center gap-1.5">
        <button
          type="button"
          :disabled="currentPage <= 1"
          @click="currentPage--"
          class="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-stage-card border border-stage-border text-sm font-bold text-slate-200 hover:border-gold/60 disabled:opacity-35 disabled:cursor-not-allowed transition-all"
        >
          <ChevronLeft class="w-4 h-4" />
          <span>上一頁</span>
        </button>

        <button
          v-for="p in totalPages"
          :key="p"
          type="button"
          @click="currentPage = p"
          class="w-9 h-9 rounded-lg font-mono text-sm font-bold border transition-all tabular-nums"
          :class="
            currentPage === p
              ? 'bg-gradient-to-br from-gold to-amber-energy text-stage-void border-gold-bright shadow-gold-glow'
              : 'bg-stage-card text-slate-300 border-stage-border hover:border-gold/50'
          "
        >
          {{ p }}
        </button>

        <button
          type="button"
          :disabled="currentPage >= totalPages"
          @click="currentPage++"
          class="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-stage-card border border-stage-border text-sm font-bold text-slate-200 hover:border-gold/60 disabled:opacity-35 disabled:cursor-not-allowed transition-all"
        >
          <span>下一頁</span>
          <ChevronRight class="w-4 h-4" />
        </button>
      </div>
    </div>

    <!-- 4 x 5 Grid (20 Cards per page) -->
    <div
      v-if="pagedEmployees.length > 0"
      class="flex-1 min-h-0 grid grid-cols-2 md:grid-cols-4 md:grid-rows-5 gap-3 overflow-y-auto md:overflow-hidden"
    >
      <div
        v-for="emp in pagedEmployees"
        :key="emp.id"
        class="relative rounded-2xl px-4 py-2.5 border transition-all duration-200 flex items-center justify-between gap-2 overflow-hidden"
        :class="
          audioEngine.state.isPlaying && audioEngine.state.activeEmployeeId === emp.id
            ? 'bg-gradient-to-br from-gold/20 via-stage-card to-crimson/15 border-gold shadow-gold-glow animate-pulse-border'
            : 'bg-stage-card/85 border-stage-border/90 hover:border-gold/50 hover:bg-stage-card'
        "
      >
        <div class="min-w-0 flex flex-col justify-center">
          <div class="flex items-center gap-2">
            <span class="text-xs font-medium text-slate-400 truncate">{{ emp.dept }}</span>
            <span
              v-if="wonEmployeeIds.has(emp.id)"
              class="px-1.5 py-0.2 rounded text-[10px] font-bold bg-gold/20 text-gold border border-gold/30 shrink-0"
            >
              已中獎
            </span>
          </div>
          <div class="text-xl xl:text-2xl font-black text-white tracking-wide truncate mt-0.5">
            {{ emp.name }}
          </div>
        </div>

        <EmployeeIdBadge :employee="emp" size="md" class="shrink-0" />
      </div>
    </div>

    <!-- Empty Search State -->
    <div v-else class="flex-1 flex flex-col items-center justify-center text-slate-400 gap-2">
      <Search class="w-10 h-10 text-slate-600" />
      <p class="text-lg font-bold">找不到符合「{{ searchQuery }}」的同仁資料</p>
    </div>
  </section>
</template>
