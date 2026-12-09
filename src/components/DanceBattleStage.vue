<script setup>
import { computed, ref } from 'vue'
import confetti from 'canvas-confetti'
import { Crown, Egg, Music, Plus, Trophy } from 'lucide-vue-next'
import { usePartyStore } from '../composables/usePartyStore'
import { audioEngine } from '../utils/audioEngine'

const { state, settleDanceAwards } = usePartyStore()

const eggWeight = ref(0.5) // 每顆彩蛋換算加分

const rankedTeams = computed(() => {
  return [...state.danceTeams]
    .map((t) => {
      const judgeScore = (Number(t.creativity) || 0) + (Number(t.teamwork) || 0) + (Number(t.passion) || 0)
      const eggBonus = Number(((Number(t.eggs) || 0) * eggWeight.value).toFixed(1))
      const totalScore = Number((judgeScore + eggBonus).toFixed(1))
      return {
        ...t,
        judgeScore,
        eggBonus,
        totalScore,
      }
    })
    .sort((a, b) => b.totalScore - a.totalScore)
})

function handleSettle() {
  settleDanceAwards(rankedTeams.value)
  audioEngine.playBgm('award')
  confetti({
    particleCount: 120,
    spread: 90,
    origin: { y: 0.55 },
    colors: ['#F5C451', '#FFE28A', '#34D399', '#FF2E54'],
  })
}
</script>

<template>
  <section class="h-full grid grid-cols-12 gap-4 px-6 py-4 overflow-hidden">
    <!-- Left: 5 Teams Scoring Controls -->
    <div class="col-span-12 lg:col-span-7 rounded-3xl bg-stage-elevated/85 border border-stage-border p-4 flex flex-col gap-3 min-h-0">
      <div class="flex flex-wrap items-center justify-between gap-2 shrink-0">
        <div>
          <h2 class="text-base font-black text-gold-bright flex items-center gap-2">
            <span>💃 繁花綻放・璀璨歌舞爭霸賽</span>
          </h2>
          <p class="text-xs text-slate-400">👑 總經理夫人評審（創意40 / 默契40 / 熱情20）＋ 🥚 來賓彩蛋（每人 2 顆）</p>
        </div>

        <div class="flex items-center gap-2 text-xs">
          <span class="text-slate-400">彩蛋加權：</span>
          <select
            v-model.number="eggWeight"
            class="px-2.5 py-1 rounded-lg bg-stage-void border border-stage-border text-gold font-mono outline-none"
          >
            <option :value="0.5">0.5 分 / 顆</option>
            <option :value="1">1.0 分 / 顆</option>
            <option :value="0.2">0.2 分 / 顆</option>
          </select>
        </div>
      </div>

      <div class="flex-1 min-h-0 overflow-y-auto space-y-2.5 pr-1">
        <div
          v-for="team in state.danceTeams"
          :key="team.id"
          class="p-3.5 rounded-2xl bg-stage-card/90 border border-stage-border hover:border-gold/40 space-y-2.5"
        >
          <div class="flex items-center justify-between gap-2">
            <input
              v-model="team.name"
              type="text"
              class="flex-1 bg-transparent border-b border-transparent focus:border-gold text-base font-black text-white outline-none"
            />
            <button
              type="button"
              @click="audioEngine.playBgm('entrance')"
              class="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-stage-void border border-gold/40 text-gold text-xs font-bold hover:bg-gold/15 shrink-0"
            >
              <Music class="w-3 h-3" />
              <span>播配樂</span>
            </button>
          </div>

          <div class="grid grid-cols-4 gap-2 text-xs">
            <div>
              <label class="text-slate-400">創意 (0-40)</label>
              <input
                v-model.number="team.creativity"
                type="number"
                min="0"
                max="40"
                class="w-full mt-1 px-2.5 py-1.5 rounded-lg bg-stage-void border border-stage-border font-mono text-white outline-none"
              />
            </div>
            <div>
              <label class="text-slate-400">默契 (0-40)</label>
              <input
                v-model.number="team.teamwork"
                type="number"
                min="0"
                max="40"
                class="w-full mt-1 px-2.5 py-1.5 rounded-lg bg-stage-void border border-stage-border font-mono text-white outline-none"
              />
            </div>
            <div>
              <label class="text-slate-400">熱情 (0-20)</label>
              <input
                v-model.number="team.passion"
                type="number"
                min="0"
                max="20"
                class="w-full mt-1 px-2.5 py-1.5 rounded-lg bg-stage-void border border-stage-border font-mono text-white outline-none"
              />
            </div>
            <div>
              <label class="text-sprout-bright flex items-center gap-1">
                <Egg class="w-3 h-3" />
                <span>彩蛋票</span>
              </label>
              <div class="flex items-center gap-1 mt-1">
                <input
                  v-model.number="team.eggs"
                  type="number"
                  min="0"
                  class="w-full px-2 py-1.5 rounded-lg bg-stage-void border border-sprout/40 font-mono text-sprout-bright outline-none"
                />
                <button
                  type="button"
                  @click="team.eggs++"
                  class="px-2 py-1.5 rounded-lg bg-sprout/20 text-sprout-bright font-bold hover:bg-sprout/30"
                  title="+1 彩蛋"
                >
                  <Plus class="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- Right: Live Leaderboard & Award Settlement -->
    <div class="col-span-12 lg:col-span-5 rounded-3xl bg-stage-elevated/85 border border-gold/40 p-5 flex flex-col justify-between min-h-0">
      <div class="flex items-center justify-between shrink-0 mb-3">
        <div class="flex items-center gap-2">
          <Crown class="w-5 h-5 text-gold" />
          <h3 class="text-lg font-black gold-gradient-text">即時戰況總排名</h3>
        </div>
        <span class="text-xs text-slate-400">冠軍 $15,000・亞軍 $8,000・季軍 $5,000</span>
      </div>

      <div class="flex-1 min-h-0 overflow-y-auto space-y-2.5 pr-1">
        <div
          v-for="(team, idx) in rankedTeams"
          :key="team.id"
          class="p-4 rounded-2xl border flex items-center justify-between gap-3 transition-all"
          :class="
            idx === 0
              ? 'bg-gradient-to-r from-gold/25 via-stage-card to-amber-energy/15 border-gold shadow-gold-glow'
              : idx === 1
                ? 'bg-stage-card border-slate-400/50'
                : idx === 2
                  ? 'bg-stage-card border-amber-energy/50'
                  : 'bg-stage-card/60 border-stage-border'
          "
        >
          <div class="flex items-center gap-3 min-w-0">
            <div
              class="w-9 h-9 rounded-xl flex items-center justify-center font-black text-base shrink-0"
              :class="
                idx === 0
                  ? 'bg-gold text-stage-void'
                  : idx === 1
                    ? 'bg-slate-200 text-stage-void'
                    : idx === 2
                      ? 'bg-amber-energy text-stage-void'
                      : 'bg-stage-void text-slate-400'
              "
            >
              {{ idx === 0 ? '🥇' : idx === 1 ? '🥈' : idx === 2 ? '🥉' : idx + 1 }}
            </div>
            <div class="min-w-0">
              <div class="text-base font-black text-white truncate">{{ team.name }}</div>
              <div class="text-xs text-slate-400 font-mono">
                評審 {{ team.judgeScore }} + 彩蛋 {{ team.eggBonus }} ({{ team.eggs }}顆)
              </div>
            </div>
          </div>

          <div class="text-right shrink-0">
            <div class="font-display text-2xl font-black text-gold-bright tabular-nums">{{ team.totalScore }}</div>
            <div class="text-[11px] font-bold text-sprout-bright">
              {{ idx === 0 ? '$15,000' : idx === 1 ? '$8,000' : idx === 2 ? '$5,000' : '慰勞 $1,000' }}
            </div>
          </div>
        </div>
      </div>

      <div class="pt-3 shrink-0">
        <button
          type="button"
          @click="handleSettle"
          class="w-full inline-flex items-center justify-center gap-2.5 py-3.5 rounded-2xl bg-gradient-to-r from-gold-bright via-gold to-amber-energy text-stage-void font-black text-lg shadow-gold-glow hover:scale-[1.01] transition-transform"
        >
          <Trophy class="w-5 h-5" />
          <span>🏆 榮耀加冕！結算名次並寫入核銷總表</span>
        </button>
      </div>
    </div>
  </section>
</template>
