<script lang="ts">
import { computed, reactive, watch } from 'vue'
import { COUNTDOWN_MS, type Attempt, type DrillSpec } from '../../composables/useDrill.ts'
import { ZONE_DEGREES, isCentered } from '../../composables/holdZones.ts'
import { degreesOf, useWheel, type Wheel } from '../../composables/useWheel.ts'
import { useFfb } from '../../composables/useFfb.ts'
import { POINTS } from '../../composables/useRuns.ts'
import {
  BEATS, FIELD_DEGREES, FIELD_HEIGHT, LEVEL, LEVEL_MS, LIVES, POP_MS, RECOVER_MS, SHIP_Y, TELEGRAPH_MS, WARNING_MS,
  advance, beatAt, enemyAt, isOnField, newGame, scoreOf,
} from '../../composables/invaders.ts'

const PEDAL_ON = 0.5
const game = reactive(newGame())

const secondsLeft = (ms: number) => ((LEVEL_MS - Math.min(ms, LEVEL_MS)) / 1000).toFixed(1)

export const invaders: DrillSpec = {
  id: 'invaders',
  icon: '/icons/invaders.svg',
  name: 'Invaders',
  tags: ['Steering', 'Throttle', 'Brake'],
  blurb: 'A race asks for hands and feet working apart. This teaches you to place the wheel precisely while your feet switch between pedals. Steer under the ships, throttle to fire, brake to raise the shield. Three lives.',
  prompt: 'Hold the wheel at center',
  hold: 'HOLD AT CENTER',
  progress: (_, ms) => `${beatAt(ms).title} · ${secondsLeft(ms)} S LEFT`,
  rules: {
    plan: () => [],
    startPose: (wheel) => (isCentered(wheel) ? 0 : null),
    countdownMs: () => COUNTDOWN_MS,
    falseStart: () => false,
    run(attempt, wheel, now) {
      if (attempt.mark === null) Object.assign(game, newGame())
      const elapsed = now - attempt.startedAt
      advance(game, { x: degreesOf(wheel), fire: wheel.throttle >= PEDAL_ON, shield: wheel.brake >= PEDAL_ON }, elapsed)
      return { ...attempt, splits: [game.damage, game.lives], mark: now, phase: elapsed >= game.endsAt ? 'result' : 'running' }
    },
    score: (attempt) => {
      const [damage = 0, lives = LIVES] = attempt.splits
      return scoreOf(damage, lives)
    },
  },
  scoring: POINTS,
}
</script>

<script setup lang="ts">
const props = defineProps<{ attempt: Attempt; wheel: Wheel; ms: number }>()

const { frameTime } = useWheel()
const { vibrate } = useFfb()

const HIT_BUZZ_MS = 120
const SHAKE_MS = 300
const DAMAGE_FLASH_MS = 90
const BANNER_MS = 1800
const STAR_SPEED = 0.008
const STARS = Array.from({ length: 28 }, (_, index) => ({ x: ((index * 137) % 360) - 180, y: (index * 59) % FIELD_HEIGHT }))
const SHARDS = [0, 60, 120, 180, 240, 300]
const PLAYER = 'M0 -12 L4 -3 L11 6 L4 5 L0 8 L-4 5 L-11 6 L-4 -3 Z'

const running = computed(() => props.attempt.phase === 'running')
const now = computed(() => (running.value ? Math.min(props.ms, game.endsAt) : 0))
const sinceStruck = computed(() => now.value - game.struckAt)
const shipX = computed(() => (running.value ? game.ship.x : Math.max(-FIELD_DEGREES, Math.min(FIELD_DEGREES, degreesOf(props.wheel)))))
const shipVisible = computed(() => !running.value || (game.lives > 0 && (sinceStruck.value >= RECOVER_MS || Math.floor(now.value / 80) % 2 === 0)))
const shielding = computed(() => (running.value ? game.shield : props.wheel.brake >= PEDAL_ON))
const firing = computed(() => props.wheel.throttle >= PEDAL_ON && !shielding.value)
const flame = computed(() => 3 + props.wheel.throttle * 7 + Math.sin(frameTime.value / 30))
const shake = computed(() => {
  const left = 1 - sinceStruck.value / SHAKE_MS
  return left > 0 ? `translate(${(Math.sin(now.value * 0.11) * 4 * left).toFixed(2)} ${(Math.cos(now.value * 0.13) * 3 * left).toFixed(2)})` : ''
})

const enemies = computed(() =>
  LEVEL.flatMap((enemy, index) => {
    if (!game.hp[index] || !isOnField(enemy, now.value)) return []
    const s = now.value - enemy.from
    const at = enemyAt(enemy, now.value)
    const ahead = enemy.path(s + 50)
    const health = game.hp[index] / enemy.hp
    return [{
      enemy,
      index,
      at,
      heading: (Math.atan2(ahead.y - at.y, ahead.x - at.x) * 180) / Math.PI - 90,
      charge: Math.max(0, ...enemy.volleys.map((volley) => (volley.at - s > 0 && volley.at - s <= TELEGRAPH_MS ? 1 - (volley.at - s) / TELEGRAPH_MS : 0))),
      hull: now.value - game.damagedAt[index] < DAMAGE_FLASH_MS ? 'var(--color-ink)' : 'var(--color-soft)',
      health,
      enraged: enemy.kind === 'cruiser' && health <= 0.5,
    }]
  }),
)

const warnings = computed(() => LEVEL.filter((enemy) => enemy.kind === 'interceptor' && now.value >= enemy.from - WARNING_MS && now.value < enemy.from).map((enemy) => enemy.path(0).x))

const banner = computed(() => {
  const beat = BEATS.find((candidate) => now.value >= candidate.at && now.value < candidate.at + BANNER_MS)
  if (!beat) return null
  const t = (now.value - beat.at) / BANNER_MS
  return { ...beat, opacity: Math.min(1, t * 6, (1 - t) * 4) }
})

const pops = computed(() => game.pops.map((pop) => ({ ...pop, t: (now.value - pop.at) / POP_MS })))

watch(
  () => game.lives,
  (lives, before) => {
    if (lives < before) vibrate(HIT_BUZZ_MS)
  },
)
</script>

<template>
  <div class="board grid place-items-center">
    <div class="relative w-[min(100cqw,200cqh)] overflow-hidden rounded-xl border border-line bg-[#111316]">
      <div
        v-if="!running"
        class="absolute -translate-x-1/2"
        :class="attempt.startPose === 0 ? 'bg-accent/25' : 'pulse-zone'"
        :style="{ left: '50%', width: `${(ZONE_DEGREES * 100) / FIELD_DEGREES}%`, top: `${((SHIP_Y - 16) * 100) / FIELD_HEIGHT}%`, bottom: 0 }"
      ></div>
      <svg class="relative block aspect-[2/1] w-full" :viewBox="`${-FIELD_DEGREES} 0 ${2 * FIELD_DEGREES} ${FIELD_HEIGHT}`" aria-hidden="true">
        <circle v-for="(star, index) in STARS" :key="`star${index}`" :cx="star.x" :cy="(star.y + frameTime * STAR_SPEED) % FIELD_HEIGHT" r="0.6" fill="var(--color-line)" />

        <g v-if="running" :transform="shake">
          <path
            v-for="(x, index) in warnings"
            :key="`warn${index}`"
            :transform="`translate(${x} 6)`"
            :opacity="0.4 + 0.6 * Math.abs(Math.sin(now / 90))"
            d="M-6 0 L0 6 L6 0 M-6 5 L0 11 L6 5"
            fill="none"
            stroke="var(--color-accent)"
            stroke-width="1.6"
            stroke-linecap="round"
            stroke-linejoin="round"
          />

          <g v-for="{ enemy, index, at, heading, charge, hull, health, enraged } in enemies" :key="index" :transform="`translate(${at.x.toFixed(2)} ${at.y.toFixed(2)})`">
            <g v-if="enemy.kind === 'fighter'">
              <path d="M0 10 L3 3 L11 0 L11 -4 L4 -3 L2 -9 H-2 L-4 -3 L-11 -4 L-11 0 L-3 3 Z" :fill="hull" />
              <path d="M0 6 L1.6 1 H-1.6 Z" fill="#111316" />
            </g>

            <g v-else-if="enemy.kind === 'gunship'">
              <rect x="-14" y="2" width="3" height="8" rx="1" fill="var(--color-muted)" />
              <rect x="11" y="2" width="3" height="8" rx="1" fill="var(--color-muted)" />
              <path d="M-6 -10 H6 L9 -4 L15 -3 L15 3 L9 4 L5 11 H-5 L-9 4 L-15 3 L-15 -3 L-9 -4 Z" :fill="hull" />
              <circle cy="1" :r="2.5 + charge * 2" :fill="charge ? 'var(--color-accent)' : '#111316'" />
              <circle v-if="charge" cy="1" :r="5 + charge * 8" fill="none" stroke="var(--color-accent)" :opacity="charge * 0.6" />
              <circle v-for="pip in enemy.hp" :key="pip" :cx="(pip - (enemy.hp + 1) / 2) * 5" cy="-14" r="1.3" :fill="pip <= game.hp[index] ? 'var(--color-accent)' : 'var(--color-line)'" />
            </g>

            <g v-else-if="enemy.kind === 'interceptor'" :transform="`rotate(${heading.toFixed(1)})`">
              <path d="M0 12 L7 -6 L2 -4 L0 -10 L-2 -4 L-7 -6 Z" fill="var(--color-ink)" />
              <path d="M0 6 L1.8 0 H-1.8 Z" fill="var(--color-accent)" />
            </g>

            <g v-else>
              <rect x="-17" y="-19" width="8" height="6" rx="1.5" :fill="enraged ? 'var(--color-accent)' : 'var(--color-muted)'" />
              <rect x="9" y="-19" width="8" height="6" rx="1.5" :fill="enraged ? 'var(--color-accent)' : 'var(--color-muted)'" />
              <path d="M-34 -4 L-22 -14 H22 L34 -4 L30 6 L16 8 L10 17 H-10 L-16 8 L-30 6 Z" :fill="hull" />
              <rect x="-12" y="-5" width="24" height="7" rx="3.5" fill="#111316" />
              <circle v-for="eye in [-6, 0, 6]" :key="eye" :cx="eye" cy="-1.5" :r="1.8 + charge" :fill="charge || enraged ? 'var(--color-accent)' : 'var(--color-line)'" />
              <circle v-if="charge" cy="-1.5" :r="10 + charge * 14" fill="none" stroke="var(--color-accent)" :opacity="charge * 0.5" />
              <rect x="-28" y="-26" width="56" height="3" rx="1.5" fill="var(--color-line)" />
              <rect x="-28" y="-26" :width="56 * health" height="3" rx="1.5" fill="var(--color-accent)" />
            </g>
          </g>

          <rect v-for="(shot, index) in game.shots" :key="`shot${index}`" :x="shot.x - 1" :y="shot.y - 5" width="2" height="8" rx="1" fill="var(--color-accent)" />
          <circle v-for="(bullet, index) in game.bullets" :key="`bullet${index}`" :cx="bullet.x" :cy="bullet.y" r="2.2" fill="var(--color-ink)" />

          <g v-for="(pop, index) in pops" :key="`pop${index}`" :transform="`translate(${pop.x.toFixed(2)} ${pop.y.toFixed(2)})`" :opacity="1 - pop.t">
            <circle :r="(pop.big ? 8 : 3) + pop.t * (pop.big ? 50 : 16)" fill="none" stroke="var(--color-ink)" :stroke-width="pop.big ? 2.5 : 1.5" />
            <path
              v-for="angle in SHARDS"
              :key="angle"
              :transform="`rotate(${angle + (pop.at % 60)})`"
              :d="`M0 ${(pop.big ? 10 : 4) + pop.t * (pop.big ? 40 : 14)} v${pop.big ? 7 : 4}`"
              stroke="var(--color-accent)"
              stroke-width="1.5"
              stroke-linecap="round"
            />
          </g>
        </g>

        <g v-if="shipVisible" :transform="`translate(${shipX.toFixed(2)} ${SHIP_Y})`">
          <path :d="`M-3 7 L0 ${(7 + flame).toFixed(2)} L3 7 Z`" fill="var(--color-accent)" opacity="0.6" />
          <path :d="PLAYER" fill="var(--color-accent)" />
          <path d="M0 -7 L2 -1 L0 1 L-2 -1 Z" fill="#111316" />
          <circle v-if="shielding" r="16" fill="rgb(61 220 151 / 0.12)" stroke="var(--color-ok)" stroke-width="1.5" />
          <circle
            v-if="running && game.energy < 1"
            r="19"
            fill="none"
            stroke="var(--color-ok)"
            stroke-width="1.5"
            stroke-linecap="round"
            opacity="0.6"
            transform="rotate(-90)"
            :stroke-dasharray="`${(2 * Math.PI * 19 * game.energy).toFixed(2)} 200`"
          />
        </g>

        <template v-if="running">
          <g v-if="banner" :opacity="banner.opacity" text-anchor="middle">
            <text y="86" font-family="Space Grotesk, sans-serif" font-weight="600" font-size="22" fill="var(--color-ink)">{{ banner.title }}</text>
            <text y="100" font-family="JetBrains Mono, monospace" font-size="6.5" letter-spacing="0.8" fill="var(--color-accent)">{{ banner.hint }}</text>
          </g>
        </template>
      </svg>
    </div>
  </div>
  <div class="grid shrink-0 grid-cols-[1fr_auto_1fr] items-end gap-3 font-mono text-[11px] tracking-[0.08em] whitespace-nowrap text-muted sm:gap-6">
    <div class="flex flex-col gap-1.5">
      <span :class="{ 'text-accent': firing }">THROTTLE · FIRE</span>
      <div class="relative h-1.5 overflow-hidden rounded-full bg-line">
        <div class="absolute inset-y-0 left-0 bg-accent" :style="{ width: `${wheel.throttle * 100}%` }"></div>
        <div class="absolute inset-y-0 left-1/2 w-px bg-muted"></div>
      </div>
    </div>
    <div class="flex gap-1.5" :aria-label="`${running ? game.lives : LIVES} lives`">
      <img v-for="life in LIVES" :key="life" src="/icons/ship.svg" alt="" class="size-6 sm:size-8" :class="{ 'opacity-20': running && life > game.lives }" />
    </div>
    <div class="flex flex-col items-end gap-1.5">
      <span :class="{ 'text-ok': shielding }">BRAKE · SHIELD</span>
      <div class="relative h-1.5 w-full overflow-hidden rounded-full bg-line">
        <div class="absolute inset-y-0 left-0 bg-ok" :style="{ width: `${wheel.brake * 100}%` }"></div>
        <div class="absolute inset-y-0 left-1/2 w-px bg-muted"></div>
      </div>
    </div>
  </div>
</template>
