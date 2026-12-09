<script setup>
import { onMounted, onUnmounted, ref } from 'vue'
import { usePartyStore } from './composables/usePartyStore'
import StageHeader from './components/StageHeader.vue'
import SoundboardBar from './components/SoundboardBar.vue'
import LotteryStage from './components/LotteryStage.vue'
import DecibelStage from './components/DecibelStage.vue'
import EmployeeWallStage from './components/EmployeeWallStage.vue'
import OathStage from './components/OathStage.vue'
import DanceBattleStage from './components/DanceBattleStage.vue'
import FinaleStage from './components/FinaleStage.vue'
import SettingsDrawer from './components/SettingsDrawer.vue'
import AwardsModal from './components/AwardsModal.vue'

const { toasts } = usePartyStore()

const activeMode = ref('lottery') // 'lottery' | 'decibel' | 'wall'
const showSettings = ref(false)
const showAwards = ref(false)
const isFullscreen = ref(false)

function toggleFullscreen() {
  if (!document.fullscreenElement) {
    document.documentElement.requestFullscreen?.().catch(() => {})
  } else {
    document.exitFullscreen?.().catch(() => {})
  }
}

function onFullscreenChange() {
  isFullscreen.value = Boolean(document.fullscreenElement)
}

onMounted(() => {
  document.addEventListener('fullscreenchange', onFullscreenChange)
})

onUnmounted(() => {
  document.removeEventListener('fullscreenchange', onFullscreenChange)
})
</script>

<template>
  <div class="h-screen w-screen overflow-hidden flex flex-col stage-radial-bg text-slate-100 select-none">
    <!-- Top Header -->
    <StageHeader
      v-model:activeMode="activeMode"
      :is-fullscreen="isFullscreen"
      @open-awards="showAwards = true"
      @open-settings="showSettings = true"
      @toggle-fullscreen="toggleFullscreen"
    />

    <!-- Main Stage (KeepAlive preserves state across mode switches) -->
    <main class="flex-1 min-h-0 overflow-hidden relative">
      <KeepAlive>
        <OathStage v-if="activeMode === 'oath'" />
        <DanceBattleStage v-else-if="activeMode === 'dance'" />
        <LotteryStage
          v-else-if="activeMode === 'lottery'"
          :is-active="activeMode === 'lottery' && !showSettings && !showAwards"
          @go-to-decibel="activeMode = 'decibel'"
        />
        <DecibelStage v-else-if="activeMode === 'decibel'" />
        <FinaleStage v-else-if="activeMode === 'finale'" />
        <EmployeeWallStage v-else />
      </KeepAlive>
    </main>

    <!-- Bottom Global Soundboard -->
    <SoundboardBar />

    <!-- Global Modals / Drawers -->
    <SettingsDrawer :open="showSettings" @close="showSettings = false" />
    <AwardsModal :open="showAwards" @close="showAwards = false" />

    <!-- Non-blocking Stage Toasts -->
    <div class="fixed top-20 right-5 z-[60] flex flex-col gap-2 pointer-events-none max-w-sm">
      <div
        v-for="toast in toasts"
        :key="toast.id"
        class="px-4 py-2.5 rounded-xl border backdrop-blur-xl text-xs font-bold shadow-xl transition-all"
        :class="
          toast.type === 'success'
            ? 'bg-emerald-950/90 border-emerald-400/50 text-emerald-200'
            : toast.type === 'warning'
              ? 'bg-amber-950/90 border-amber-energy/60 text-amber-200'
              : 'bg-stage-elevated/95 border-gold/40 text-gold-bright'
        "
      >
        {{ toast.message }}
      </div>
    </div>
  </div>
</template>
