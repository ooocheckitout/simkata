<script setup lang="ts">
import { onUnmounted, ref } from 'vue'
import { collection, limit, onSnapshot, orderBy, query } from 'firebase/firestore'
import { db } from '../firebase.ts'
import { formatScore, scoreOf, type LeaderboardEntry } from '../composables/useRuns.ts'
import { useAuth } from '../composables/useAuth.ts'
import type { Drill } from './drills/index.ts'

const props = defineProps<{ drill: Drill }>()

const { user } = useAuth()

const rows = ref<(LeaderboardEntry & { uid: string })[] | null>(null)

const { field, higherIsBetter } = props.drill.scoring
const bestFifty = query(collection(db, 'leaderboards', props.drill.id, 'entries'), orderBy(field, higherIsBetter ? 'desc' : 'asc'), limit(50))
const stopListening = onSnapshot(
  bestFifty,
  (snapshot) => (rows.value = snapshot.docs.map((entryDoc) => ({ uid: entryDoc.id, ...(entryDoc.data() as LeaderboardEntry) }))),
  console.error,
)
onUnmounted(stopListening)

const isMe = (uid: string) => uid === user.value?.uid
</script>

<template>
  <div class="flex min-h-0 flex-col overflow-hidden rounded-xl border border-line bg-panel" role="region" aria-label="Leaderboard">
    <div class="grid grid-cols-[28px_1fr_88px] gap-3 border-b border-line px-4 py-3 sm:gap-4 sm:px-6 font-mono text-xs tracking-[0.08em] text-muted sm:grid-cols-[48px_1fr_140px_110px]">
      <span>RANK</span>
      <span>DRIVER</span>
      <span class="hidden sm:inline">WHEEL</span>
      <span class="text-right">{{ drill.scoring.label }}</span>
    </div>
    <p v-if="!rows" class="px-4 py-4.5 sm:px-6 leading-6 text-muted">Loading…</p>
    <p v-else-if="!rows.length" class="px-4 py-4.5 sm:px-6 leading-6 text-soft">No scores yet. Set the first one.</p>
    <ol v-else class="max-h-[560px] overflow-y-auto fit:max-h-none">
      <li
        v-for="(row, rank) in rows"
        :key="row.uid"
        class="grid grid-cols-[28px_1fr_88px] items-center gap-3 px-4 py-2 sm:gap-4 sm:px-6 not-last:border-b not-last:border-[#23272D] sm:grid-cols-[48px_1fr_140px_110px]"
        :class="isMe(row.uid) ? 'bg-accent/10' : ''"
      >
        <span class="font-mono" :class="rank < 3 ? 'text-accent' : 'text-muted'">{{ rank + 1 }}</span>
        <span class="flex min-w-0 items-center gap-3">
          <img v-if="row.photo" :src="row.photo" alt="" referrerpolicy="no-referrer" class="size-8 shrink-0 rounded-lg" />
          <span v-else class="size-8 shrink-0 rounded-lg bg-line"></span>
          <span class="truncate" :class="isMe(row.uid) ? 'text-accent' : ''">{{ row.name }}</span>
        </span>
        <span class="hidden truncate text-[13px] text-muted sm:inline">{{ row.wheel }}</span>
        <span class="text-right font-mono">{{ formatScore(drill.scoring, scoreOf(drill.scoring, row)) }}</span>
      </li>
    </ol>
  </div>
</template>
