<script setup>
import { computed } from 'vue'
import { Music, Volume2 } from 'lucide-vue-next'
import { audioEngine } from '../utils/audioEngine'
import { usePartyStore } from '../composables/usePartyStore'

const props = defineProps({
  employee: {
    type: Object,
    required: true,
  },
  size: {
    type: String,
    default: 'md', // 'sm' | 'md' | 'lg'
  },
})

const { playEmployeeMusic, hasLocalAudioBound } = usePartyStore()

const isPlayingThis = computed(
  () => audioEngine.state.isPlaying && audioEngine.state.activeEmployeeId === props.employee.id
)

const isLocalBound = computed(() => hasLocalAudioBound(props.employee.id))

const sizeClasses = computed(() => {
  if (props.size === 'lg') {
    return 'px-4 py-1.5 text-lg gap-2.5 rounded-xl'
  }
  if (props.size === 'sm') {
    return 'px-2.5 py-0.5 text-xs gap-1.5 rounded-md'
  }
  return 'px-3 py-1 text-sm gap-2 rounded-lg'
})

function handleClick() {
  playEmployeeMusic(props.employee)
}
</script>

<template>
  <button
    type="button"
    @click.stop="handleClick"
    :title="`點擊播放工號 ${employee.id}（${employee.name}）專屬出場音樂`"
    class="group relative inline-flex items-center font-mono font-bold tracking-wider transition-all duration-200 select-none border cursor-pointer"
    :class="[
      sizeClasses,
      isPlayingThis
        ? 'bg-gradient-to-r from-gold via-amber-energy to-crimson text-stage-void border-gold-bright shadow-gold-glow scale-[1.03]'
        : 'bg-stage-void/90 text-gold border-gold/40 hover:border-gold hover:bg-gold/15 hover:shadow-gold-glow',
    ]"
  >
    <span v-if="isPlayingThis" class="flex items-end gap-[2px] h-3.5 w-4 justify-center">
      <span class="w-[3px] h-full bg-stage-void rounded-full animate-wave" style="animation-delay: 0ms"></span>
      <span class="w-[3px] h-full bg-stage-void rounded-full animate-wave" style="animation-delay: 150ms"></span>
      <span class="w-[3px] h-full bg-stage-void rounded-full animate-wave" style="animation-delay: 300ms"></span>
      <span class="w-[3px] h-full bg-stage-void rounded-full animate-wave" style="animation-delay: 100ms"></span>
    </span>
    <Music v-else class="w-3.5 h-3.5 shrink-0 opacity-85 group-hover:scale-110 transition-transform" />

    <span>{{ employee.id }}</span>

    <span
      v-if="isLocalBound && !isPlayingThis"
      class="w-1.5 h-1.5 rounded-full bg-emerald-400 shadow-[0_0_6px_#34d399]"
      title="已綁定本機專屬音檔"
    ></span>
    <Volume2 v-if="isPlayingThis" class="w-3.5 h-3.5 shrink-0 animate-pulse" />
  </button>
</template>
