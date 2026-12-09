<script setup>
import { computed, ref } from 'vue'
import { Download, Trophy, X } from 'lucide-vue-next'
import { usePartyStore } from '../composables/usePartyStore'
import EmployeeIdBadge from './EmployeeIdBadge.vue'

defineProps({
  open: {
    type: Boolean,
    default: false,
  },
})

const emit = defineEmits(['close'])

const { allUnifiedRecords, totalCashAwarded, exportFinanceCSV } = usePartyStore()

const activeTab = ref('all') // 'all' | 'lottery' | 'decibel'

const filteredRecords = computed(() => {
  if (activeTab.value === 'lottery') {
    return allUnifiedRecords.value.filter((r) => r.source === '幸運大抽籤' || r.source === '希望牆心願加碼')
  }
  if (activeTab.value === 'decibel') {
    return allUnifiedRecords.value.filter((r) => r.source === '大聲公換現金')
  }
  return allUnifiedRecords.value
})
</script>

<template>
  <Teleport to="body">
    <div v-if="open" class="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div class="fixed inset-0 bg-black/75 backdrop-blur-sm" @click="emit('close')"></div>

      <div
        class="relative z-10 w-full max-w-5xl max-h-[88vh] rounded-3xl bg-stage-elevated border border-gold/40 shadow-2xl flex flex-col overflow-hidden"
      >
        <!-- Header -->
        <div class="px-6 py-4 border-b border-stage-border flex items-center justify-between">
          <div class="flex items-center gap-3">
            <Trophy class="w-6 h-6 text-gold" />
            <div>
              <h2 class="text-xl font-black text-gold-bright">🏆 得獎與獎金核銷中心</h2>
              <p class="text-xs text-slate-400">統一彙整抽籤得主與大聲公挑戰獎金，支援一鍵匯出 Excel 核銷報表</p>
            </div>
          </div>

          <div class="flex items-center gap-3">
            <button
              type="button"
              @click="exportFinanceCSV"
              class="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-gradient-to-r from-gold to-amber-energy text-stage-void font-black text-sm shadow-gold-glow hover:opacity-95"
            >
              <Download class="w-4 h-4" />
              <span>📥 匯出完整核銷報表（CSV）</span>
            </button>
            <button
              type="button"
              @click="emit('close')"
              class="p-2 rounded-xl bg-stage-card hover:bg-stage-border text-slate-300 hover:text-white"
            >
              <X class="w-5 h-5" />
            </button>
          </div>
        </div>

        <!-- Tabs + KPI -->
        <div class="px-6 py-3 border-b border-stage-border flex flex-wrap items-center justify-between gap-3 bg-stage-void/40">
          <div class="flex items-center gap-2">
            <button
              type="button"
              @click="activeTab = 'all'"
              class="px-3.5 py-1.5 rounded-xl text-xs font-bold transition-colors"
              :class="activeTab === 'all' ? 'bg-gold text-stage-void' : 'bg-stage-card text-slate-300'"
            >
              全部總表 ({{ allUnifiedRecords.length }})
            </button>
            <button
              type="button"
              @click="activeTab = 'lottery'"
              class="px-3.5 py-1.5 rounded-xl text-xs font-bold transition-colors"
              :class="activeTab === 'lottery' ? 'bg-gold text-stage-void' : 'bg-stage-card text-slate-300'"
            >
              🎰 抽籤得獎明細
            </button>
            <button
              type="button"
              @click="activeTab = 'decibel'"
              class="px-3.5 py-1.5 rounded-xl text-xs font-bold transition-colors"
              :class="activeTab === 'decibel' ? 'bg-gold text-stage-void' : 'bg-stage-card text-slate-300'"
            >
              📢 大聲公英雄榜
            </button>
          </div>

          <div class="flex items-center gap-2 px-4 py-1.5 rounded-xl bg-gold/10 border border-gold/30">
            <span class="text-xs font-bold text-slate-300">現場已發出總現金（不含棄權）：</span>
            <span class="font-mono text-lg font-black text-gold-bright tabular-nums">
              NT$ {{ totalCashAwarded.toLocaleString() }}
            </span>
          </div>
        </div>

        <!-- Table -->
        <div class="flex-1 overflow-auto p-6">
          <table v-if="filteredRecords.length > 0" class="w-full text-left border-collapse">
            <thead>
              <tr class="border-b border-stage-border text-xs text-slate-400">
                <th class="py-2.5 px-3">來源活動</th>
                <th class="py-2.5 px-3">工號（點擊播音樂）</th>
                <th class="py-2.5 px-3">部門</th>
                <th class="py-2.5 px-3">姓名</th>
                <th class="py-2.5 px-3">獎項名稱 / 最高分貝</th>
                <th class="py-2.5 px-3">獲得獎品或現金</th>
                <th class="py-2.5 px-3">狀態</th>
                <th class="py-2.5 px-3">時間</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-stage-border/60 text-sm">
              <tr v-for="rec in filteredRecords" :key="rec.id" class="hover:bg-white/5">
                <td class="py-2.5 px-3 font-bold text-slate-200">{{ rec.source }}</td>
                <td class="py-2.5 px-3">
                  <EmployeeIdBadge
                    :employee="{ id: rec.empId, name: rec.name, dept: rec.dept }"
                    size="sm"
                  />
                </td>
                <td class="py-2.5 px-3 text-slate-400">{{ rec.dept }}</td>
                <td class="py-2.5 px-3 font-bold text-white">{{ rec.name }}</td>
                <td class="py-2.5 px-3 text-amber-energy font-medium">{{ rec.detailMetric }}</td>
                <td class="py-2.5 px-3 font-mono font-bold text-gold-bright">{{ rec.rewardDisplay }}</td>
                <td class="py-2.5 px-3">
                  <span
                    class="px-2 py-0.5 rounded-md text-xs font-bold"
                    :class="
                      rec.status === '已領取'
                        ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                        : 'bg-crimson/20 text-crimson-glow border border-crimson/30'
                    "
                  >
                    {{ rec.status }}
                  </span>
                </td>
                <td class="py-2.5 px-3 font-mono text-xs text-slate-400 tabular-nums">{{ rec.timestamp }}</td>
              </tr>
            </tbody>
          </table>

          <div v-else class="py-16 text-center text-slate-500 text-sm">
            目前尚無任何得獎或挑戰紀錄
          </div>
        </div>
      </div>
    </div>
  </Teleport>
</template>
