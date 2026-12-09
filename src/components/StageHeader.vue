<script setup>
import { nextTick, ref } from 'vue'
import { Maximize2, Minimize2, Settings, Trophy } from 'lucide-vue-next'
import { usePartyStore } from '../composables/usePartyStore'

defineProps({
  activeMode: {
    type: String,
    required: true,
  },
  isFullscreen: {
    type: Boolean,
    default: false,
  },
})

const emit = defineEmits(['update:activeMode', 'openAwards', 'openSettings', 'toggleFullscreen'])

const { state, totalCashAwarded } = usePartyStore()

const isEditingTitle = ref(false)
const titleInputRef = ref(null)

const modes = [
  { id: 'oath', label: '🍻 深耕誓師' },
  { id: 'dance', label: '💃 歌舞爭霸' },
  { id: 'lottery', label: '🎰 幸運摸彩' },
  { id: 'decibel', label: '📢 分貝換現金' },
  { id: 'finale', label: '🎶 大合唱謝幕' },
  { id: 'wall', label: '🎵 工號點播' },
]

function startEditTitle() {
  isEditingTitle.value = true
  nextTick(() => {
    titleInputRef.value?.focus()
    titleInputRef.value?.select()
  })
}

function finishEditTitle() {
  if (!state.eventTitle.trim()) {
    state.eventTitle = '🌱 2027 GUCHII 尾牙盛典・種下希望種子'
  }
  isEditingTitle.value = false
}
</script>

<template>
  <header
    class="h-16 shrink-0 px-5 border-b border-stage-border/80 bg-stage-elevated/90 backdrop-blur-xl flex items-center justify-between gap-4 z-30"
  >
    <!-- Left: Editable Event Title -->
    <div class="flex items-center gap-3 min-w-0 flex-1 max-w-sm">
      <div
        class="w-2.5 h-8 rounded-full bg-gradient-to-b from-gold-bright via-gold to-crimson shrink-0 shadow-gold-glow"
      ></div>
      <div class="min-w-0 flex-1">
        <input
          v-if="isEditingTitle"
          ref="titleInputRef"
          v-model="state.eventTitle"
          @blur="finishEditTitle"
          @keyup.enter="finishEditTitle"
          class="w-full bg-stage-void border border-gold rounded-lg px-2.5 py-1 text-base font-black text-gold-bright outline-none"
        />
        <h1
          v-else
          @dblclick="startEditTitle"
          title="雙擊即可直接修改活動主標題"
          class="text-lg xl:text-xl font-black tracking-wide truncate cursor-pointer gold-gradient-text hover:opacity-90 transition-opacity select-none"
        >
          {{ state.eventTitle }}
        </h1>
      </div>
    </div>

    <!-- Center: Mode Capsule Switcher -->
    <nav
      class="flex items-center gap-1 p-1 rounded-full bg-stage-void/90 border border-stage-border shadow-inner shrink-0"
    >
      <button
        v-for="mode in modes"
        :key="mode.id"
        type="button"
        @click="emit('update:activeMode', mode.id)"
        class="px-3 py-1.5 rounded-full text-xs xl:text-sm font-bold tracking-wide transition-all duration-200 whitespace-nowrap"
        :class="
          activeMode === mode.id
            ? 'bg-gradient-to-r from-sprout via-gold to-amber-energy text-stage-void shadow-gold-glow scale-[1.02]'
            : 'text-slate-300 hover:text-white hover:bg-white/5'
        "
      >
        {{ mode.label }}
      </button>
    </nav>

    <!-- Right: Global Action Buttons -->
    <div class="flex items-center justify-end gap-2.5 flex-1 max-w-md">
      <button
        type="button"
        @click="emit('openAwards')"
        class="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-gold/15 hover:bg-gold/25 border border-gold/40 text-gold-bright font-bold text-sm transition-all whitespace-nowrap"
      >
        <Trophy class="w-4 h-4 text-gold" />
        <span>🏆 總得獎與獎金榜</span>
        <span
          v-if="totalCashAwarded > 0"
          class="ml-0.5 px-2 py-0.5 rounded-md bg-stage-void/80 text-gold font-mono text-xs tabular-nums"
        >
          ${{ totalCashAwarded.toLocaleString() }}
        </span>
      </button>

      <button
        type="button"
        @click="emit('openSettings')"
        class="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-stage-card hover:bg-stage-border/70 border border-stage-border text-slate-200 font-bold text-sm transition-all whitespace-nowrap"
      >
        <Settings class="w-4 h-4 text-gold" />
        <span class="hidden lg:inline">⚙️ 活動設定後台</span>
      </button>

      <button
        type="button"
        @click="emit('toggleFullscreen')"
        :title="isFullscreen ? '退出全螢幕' : '切換全螢幕投影'"
        class="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-stage-card hover:bg-stage-border/70 border border-stage-border text-slate-200 font-bold text-sm transition-all whitespace-nowrap"
      >
        <Minimize2 v-if="isFullscreen" class="w-4 h-4 text-gold" />
        <Maximize2 v-else class="w-4 h-4 text-gold" />
        <span class="hidden xl:inline">{{ isFullscreen ? '退出全螢幕' : '全螢幕切換' }}</span>
      </button>
    </div>
  </header>
</template>
