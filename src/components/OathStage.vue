<script setup>
import { computed, ref } from 'vue'
import confetti from 'canvas-confetti'
import { CheckCircle2, Edit3, Flame, Music } from 'lucide-vue-next'
import { usePartyStore } from '../composables/usePartyStore'
import { audioEngine } from '../utils/audioEngine'

const { state } = usePartyStore()

const selectedDeptId = ref(state.oathDepts[0]?.id || '')
const isEditing = ref(false)

const activeDept = computed(
  () => state.oathDepts.find((d) => d.id === selectedDeptId.value) || state.oathDepts[0]
)

function triggerCheers() {
  if (!activeDept.value) return
  activeDept.value.toasted = true
  audioEngine.playWinCelebration()
  confetti({
    particleCount: 95,
    spread: 80,
    origin: { y: 0.6 },
    colors: ['#34D399', '#F5C451', '#FFE28A', '#FF7A1A'],
  })
}
</script>

<template>
  <section class="h-full grid grid-cols-12 gap-4 px-6 py-4 overflow-hidden">
    <!-- Left: 6 Departments Selector -->
    <div class="col-span-12 lg:col-span-4 rounded-3xl bg-stage-elevated/85 border border-stage-border p-4 flex flex-col gap-2.5 min-h-0">
      <div class="flex items-center justify-between px-1">
        <div>
          <h2 class="text-base font-black text-sprout-bright">🍻 深耕誓師・六大部門</h2>
          <p class="text-xs text-slate-400">點選部門切換主舞台宣誓提詞</p>
        </div>
        <button
          type="button"
          @click="audioEngine.playBgm('entrance')"
          class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-stage-card border border-gold/40 text-gold text-xs font-bold hover:bg-gold/15"
        >
          <Music class="w-3.5 h-3.5" />
          <span>播放熱血進場樂</span>
        </button>
      </div>

      <div class="flex-1 min-h-0 overflow-y-auto space-y-2 pr-1">
        <button
          v-for="(dept, idx) in state.oathDepts"
          :key="dept.id"
          type="button"
          @click="
            () => {
              selectedDeptId = dept.id
              isEditing = false
            }
          "
          class="w-full text-left px-4 py-3 rounded-2xl border transition-all flex items-center justify-between gap-3"
          :class="
            selectedDeptId === dept.id
              ? 'bg-gradient-to-r from-sprout/20 via-stage-card to-gold/15 border-sprout text-white shadow-gold-glow'
              : 'bg-stage-card/75 border-stage-border text-slate-300 hover:border-sprout/50'
          "
        >
          <div class="flex items-center gap-3 min-w-0">
            <span class="w-7 h-7 rounded-lg bg-stage-void border border-stage-border flex items-center justify-center font-mono text-xs font-bold text-gold shrink-0">
              {{ idx + 1 }}
            </span>
            <div class="min-w-0">
              <div class="text-base font-black truncate">{{ dept.icon }} {{ dept.name }}</div>
              <div class="text-xs text-sprout-bright truncate">【{{ dept.title }}】</div>
            </div>
          </div>

          <span
            v-if="dept.toasted"
            class="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-500/20 text-emerald-300 text-[11px] font-bold shrink-0"
          >
            <CheckCircle2 class="w-3 h-3" />
            <span>已乾杯</span>
          </span>
        </button>
      </div>
    </div>

    <!-- Right: Hero Oath Teleprompter -->
    <div
      v-if="activeDept"
      class="col-span-12 lg:col-span-8 rounded-3xl bg-stage-elevated/85 border border-sprout/40 p-6 xl:p-8 flex flex-col justify-between relative overflow-hidden"
    >
      <div class="flex items-center justify-between z-10">
        <div class="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-sprout/15 border border-sprout/40 text-sprout-bright text-xs font-bold tracking-widest">
          <span>🌱 深耕土壤・堅實根基</span>
        </div>
        <button
          type="button"
          @click="isEditing = !isEditing"
          class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-stage-card border border-stage-border text-xs font-bold text-slate-300 hover:text-white"
        >
          <Edit3 class="w-3.5 h-3.5 text-gold" />
          <span>{{ isEditing ? '完成編輯' : '微調台詞與目標' }}</span>
        </button>
      </div>

      <!-- Oath Content -->
      <div class="my-auto space-y-6 z-10">
        <div class="flex items-center gap-4">
          <span class="text-5xl">{{ activeDept.icon }}</span>
          <div>
            <div class="text-sm font-bold text-sprout-bright tracking-widest">【{{ activeDept.title }}】</div>
            <h3 class="text-4xl xl:text-5xl font-black gold-gradient-text">{{ activeDept.name }}</h3>
          </div>
        </div>

        <div v-if="isEditing" class="space-y-4">
          <div>
            <label class="text-xs text-slate-400">主管敬酒引言</label>
            <textarea
              v-model="activeDept.intro"
              rows="2"
              class="w-full mt-1 p-3 rounded-xl bg-stage-void border border-stage-border focus:border-sprout text-lg text-white outline-none"
            ></textarea>
          </div>
          <div>
            <label class="text-xs text-slate-400">許願達成目標</label>
            <textarea
              v-model="activeDept.goal"
              rows="2"
              class="w-full mt-1 p-3 rounded-xl bg-stage-void border border-stage-border focus:border-gold text-lg text-gold-bright outline-none"
            ></textarea>
          </div>
        </div>

        <div v-else class="space-y-5">
          <div class="p-5 rounded-2xl bg-stage-void/80 border border-stage-border">
            <div class="text-xs font-bold text-slate-400 mb-1.5">🎙️ 主管敬酒引言</div>
            <p class="text-2xl xl:text-3xl font-bold text-white leading-relaxed">
              「{{ activeDept.intro }}」
            </p>
          </div>

          <div class="p-5 rounded-2xl bg-gradient-to-r from-sprout/15 via-stage-card to-gold/15 border border-gold/50 shadow-gold-glow">
            <div class="text-xs font-bold text-gold mb-1.5">🎯 許願目標承諾</div>
            <p class="text-2xl xl:text-4xl font-black text-gold-bright leading-relaxed">
              「{{ activeDept.goal }}」
            </p>
          </div>
        </div>
      </div>

      <!-- Cheers CTA -->
      <div class="flex items-center justify-between gap-4 pt-2 z-10">
        <p class="text-sm text-slate-400">讓我們舉杯敬所有人，乾杯！</p>
        <button
          type="button"
          @click="triggerCheers"
          class="inline-flex items-center gap-2.5 px-8 py-3.5 rounded-2xl bg-gradient-to-r from-sprout via-gold to-amber-energy text-stage-void font-black text-xl shadow-gold-glow hover:scale-[1.03] transition-transform"
        >
          <Flame class="w-6 h-6" />
          <span>🍻 全場齊聲乾杯！</span>
        </button>
      </div>
    </div>
  </section>
</template>
