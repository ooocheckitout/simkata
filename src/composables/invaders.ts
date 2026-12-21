export const LEVEL_MS = 60_000
export const FIELD_DEGREES = 180
export const FIELD_HEIGHT = 180
export const SHIP_Y = 160
export const LIVES = 3
export const TICK_MS = 1000 / 60
export const TELEGRAPH_MS = 450
export const WARNING_MS = 800
export const POP_MS = 600
export const RECOVER_MS = 1000

const SHOT_SPEED = 0.3
const BULLET_SPEED = 0.075
const FAN_RADIANS = 0.3
const FIRE_INTERVAL_MS = 180
const SHIP_RADIUS = 8
const ENTER_MS = 700
const SHIELD_DRAIN_MS = 1500
const SHIELD_REGEN_MS = 3000
const DRIFT_EASE = 0.2
const DAMAGE_POINTS = 100
const LIFE_POINTS = 500
const END_DELAY_MS = 1200

export type Point = { x: number; y: number }
export type Bullet = Point & { vx: number; vy: number }
export type Pop = Point & { at: number; big: boolean }
export type Volley = { at: number; count: number }
export type Kind = 'fighter' | 'gunship' | 'interceptor' | 'cruiser'
export type Enemy = { kind: Kind; from: number; to: number; hp: number; radius: number; volleys: Volley[]; path: (s: number) => Point }
export type Beat = { at: number; title: string; hint: string }
export type Controls = { x: number; fire: boolean; shield: boolean }
export type Game = {
  tick: number
  hp: number[]
  damagedAt: number[]
  shots: Point[]
  bullets: Bullet[]
  pops: Pop[]
  ship: Point
  drift: number
  shield: boolean
  energy: number
  firedAt: number
  struckAt: number
  damage: number
  lives: number
  endsAt: number
}

const clamp = (value: number, limit: number) => Math.max(-limit, Math.min(limit, value))
const wave = (s: number, periodMs: number, phase = 0) => Math.sin((2 * Math.PI * s) / periodMs + phase)
const edgeOf = (s: number, life: number) => Math.max(0, 1 - s / ENTER_MS, 1 - (life - s) / ENTER_MS)
const volleys = (...pairs: [number, number][]): Volley[] => pairs.map(([at, count]) => ({ at, count }))

function fighter(x: number, y: number, from: number, to: number): Enemy {
  return {
    kind: 'fighter', from, to, hp: 1, radius: 10, volleys: [],
    path: (s) => ({ x: x + 6 * wave(s, 1800), y: y + 3 * wave(s, 1300) - edgeOf(s, to - from) * (y + 25) }),
  }
}

function row(x: number, y: number, from: number, to: number, sway: number, phase: number): Enemy {
  return { ...fighter(x, y, from, to), path: (s) => ({ x: x + sway * wave(s, 3400, phase), y: y - edgeOf(s, to - from) * (y + 25) }) }
}

function convoy(from: number, phase: number): Enemy {
  const life = 7000
  return { ...fighter(0, 0, from, from + life), path: (s) => ({ x: 140 * wave(s, 4500, phase), y: 40 + 18 * wave(s, 3000) - edgeOf(s, life) * 65 }) }
}

function gunship(x: number, y: number, from: number, to: number, sway: number, phase: number, shots: Volley[]): Enemy {
  return { ...row(x, y, from, to, sway, phase), kind: 'gunship', hp: 2, radius: 12, volleys: shots }
}

function interceptor(fromX: number, toX: number, from: number): Enemy {
  const life = 2400
  return {
    kind: 'interceptor', from, to: from + life, hp: 1, radius: 9, volleys: [],
    path: (s) => ({ x: fromX + ((toX - fromX) * (1 - Math.cos((Math.PI * s) / life))) / 2, y: -20 + ((FIELD_HEIGHT + 40) * s) / life }),
  }
}

function cruiser(from: number, to: number): Enemy {
  return {
    kind: 'cruiser', from, to, hp: 30, radius: 24,
    volleys: Array.from({ length: 16 }, (_, shot) => ({ at: 1500 + shot * 600, count: 1 })),
    path: (s) => ({ x: 125 * wave(s, 6000), y: 40 + 6 * wave(s, 2000) - edgeOf(s, to - from) * 70 }),
  }
}

export const BEATS: Beat[] = [
  { at: 0, title: 'WAVE 1', hint: 'STEER UNDER · THROTTLE TO FIRE' },
  { at: 8000, title: 'WAVE 2', hint: 'BRAKE TO SHIELD' },
  { at: 16_000, title: 'WAVE 3', hint: 'READ THE SWAY' },
  { at: 27_000, title: 'WAVE 4', hint: 'FOLLOW THE CONVOY' },
  { at: 38_000, title: 'WAVE 5', hint: 'HANDS AND FEET' },
  { at: 48_000, title: 'CRUISER', hint: 'SHIELD THE FAN' },
]

const COLUMNS = [-128, -64, 0, 64, 128]

export const LEVEL: Enemy[] = [
  ...[-30, 60, -100, 130, -150, 150, 0].map((x, index) => fighter(x, 45, 600 + index * 1000, 3200 + index * 1000)),

  gunship(-130, 35, 8000, 15_500, 10, 0, volleys([1200, 1], [2600, 3], [4000, 3], [5600, 3])),
  gunship(130, 35, 8000, 15_500, 10, Math.PI, volleys([1900, 1], [3300, 3], [4700, 3], [6300, 3])),
  interceptor(-150, 40, 9500),
  interceptor(150, -40, 11_000),
  interceptor(0, -130, 12_500),
  interceptor(0, 130, 14_000),

  ...COLUMNS.map((x, index) => gunship(x, 30, 16_000, 26_500, 24, Math.PI, volleys([1200 + index * 450, 1], [4000 + index * 450, index % 2 ? 1 : 3], [7000 + index * 450, 1]))),
  ...COLUMNS.map((x) => row(x, 56, 16_000, 26_500, 24, 0)),
  interceptor(-150, 60, 19_500),
  interceptor(150, -60, 19_500),
  interceptor(-60, 150, 22_500),
  interceptor(60, -150, 22_500),

  ...Array.from({ length: 6 }, (_, index) => convoy(27_000 + index * 350, 0)),
  ...Array.from({ length: 6 }, (_, index) => convoy(31_500 + index * 350, Math.PI)),
  gunship(-155, 22, 28_000, 37_500, 0, 0, volleys([2000, 3], [5000, 3], [8000, 3])),
  gunship(155, 22, 28_000, 37_500, 0, 0, volleys([3500, 3], [6500, 3])),
  interceptor(-150, 150, 35_500),
  interceptor(150, -150, 35_500),

  ...COLUMNS.map((x, index) => gunship(x, 28, 38_000, 47_500, 30, 0, volleys([1000 + index * 300, 1], [3500 + index * 300, 3], [6500 + index * 300, index % 2 ? 3 : 1]))),
  ...COLUMNS.map((x) => row(x, 54, 38_000, 47_500, 30, Math.PI)),
  interceptor(-150, 0, 41_000),
  interceptor(150, 0, 42_500),
  interceptor(0, -150, 44_000),
  interceptor(0, 150, 45_500),

  cruiser(48_000, LEVEL_MS),
]

export const MAX_DAMAGE = LEVEL.reduce((sum, enemy) => sum + enemy.hp, 0)

export const isOnField = (enemy: Enemy, ms: number) => ms >= enemy.from && ms < enemy.to
export const enemyAt = (enemy: Enemy, ms: number) => enemy.path(ms - enemy.from)
export const beatAt = (ms: number) => BEATS.filter((beat) => beat.at <= ms).at(-1) ?? BEATS[0]
export const scoreOf = (damage: number, lives: number) => damage * DAMAGE_POINTS + lives * LIFE_POINTS

export const newGame = (): Game => ({
  tick: 0,
  hp: LEVEL.map((enemy) => enemy.hp),
  damagedAt: LEVEL.map(() => -Infinity),
  shots: [],
  bullets: [],
  pops: [],
  ship: { x: 0, y: SHIP_Y },
  drift: 0,
  shield: false,
  energy: 1,
  firedAt: -Infinity,
  struckAt: -Infinity,
  damage: 0,
  lives: LIVES,
  endsAt: LEVEL_MS,
})

const touches = (a: Point, b: Point, radius: number) => Math.abs(a.x - b.x) < radius && Math.abs(a.y - b.y) < radius

function fan(from: Point, game: Game, count: number): Bullet[] {
  const flightMs = Math.hypot(game.ship.x - from.x, game.ship.y - from.y) / BULLET_SPEED
  const aim = Math.atan2(game.ship.y - from.y, clamp(game.ship.x + game.drift * flightMs, FIELD_DEGREES) - from.x)
  return Array.from({ length: count }, (_, index) => {
    const angle = aim + (index - (count - 1) / 2) * FAN_RADIANS
    return { ...from, vx: BULLET_SPEED * Math.cos(angle), vy: BULLET_SPEED * Math.sin(angle) }
  })
}

function end(game: Game, ms: number) {
  game.endsAt = Math.min(game.endsAt, ms + END_DELAY_MS)
}

function strike(game: Game, ms: number) {
  if (ms - game.struckAt < RECOVER_MS || !game.lives) return
  game.lives--
  game.struckAt = ms
  if (game.lives) return
  game.pops.push({ ...game.ship, at: ms, big: true })
  end(game, ms)
}

function destroy(game: Game, index: number, at: Point, ms: number) {
  game.hp[index] = 0
  game.pops.push({ ...at, at: ms, big: LEVEL[index].kind === 'cruiser' })
  if (LEVEL[index].kind === 'cruiser') end(game, ms)
}

function step(game: Game, controls: Controls) {
  const ms = game.tick * TICK_MS
  const x = clamp(controls.x, FIELD_DEGREES)
  const alive = game.lives > 0
  game.drift += ((x - game.ship.x) / TICK_MS - game.drift) * DRIFT_EASE
  game.ship = { x, y: SHIP_Y }
  game.shield = alive && controls.shield && game.energy > 0
  if (game.shield) game.energy = Math.max(0, game.energy - TICK_MS / SHIELD_DRAIN_MS)
  else if (!controls.shield) game.energy = Math.min(1, game.energy + TICK_MS / SHIELD_REGEN_MS)

  if (alive && controls.fire && !game.shield && ms - game.firedAt >= FIRE_INTERVAL_MS) {
    game.shots.push({ ...game.ship })
    game.firedAt = ms
  }
  game.shots = game.shots.map((shot) => ({ x: shot.x, y: shot.y - SHOT_SPEED * TICK_MS })).filter((shot) => shot.y > -10)
  game.bullets = game.bullets
    .map((bullet) => ({ ...bullet, x: bullet.x + bullet.vx * TICK_MS, y: bullet.y + bullet.vy * TICK_MS }))
    .filter((bullet) => bullet.y < FIELD_HEIGHT + 10 && Math.abs(bullet.x) < FIELD_DEGREES + 10)
  game.pops = game.pops.filter((pop) => ms - pop.at < POP_MS)

  LEVEL.forEach((enemy, index) => {
    if (!game.hp[index] || !isOnField(enemy, ms)) return
    const at = enemyAt(enemy, ms)
    const s = ms - enemy.from
    const enraged = enemy.kind === 'cruiser' && game.hp[index] <= enemy.hp / 2
    for (const volley of enemy.volleys) {
      if (volley.at <= s && volley.at > s - TICK_MS) game.bullets.push(...fan(at, game, enraged ? 3 : volley.count))
    }
    game.shots = game.shots.filter((shot) => {
      if (!game.hp[index] || !touches(shot, at, enemy.radius)) return true
      game.hp[index]--
      game.damage++
      game.damagedAt[index] = ms
      if (!game.hp[index]) destroy(game, index, at, ms)
      return false
    })
    if (game.hp[index] && touches(game.ship, at, enemy.radius + SHIP_RADIUS)) {
      if (game.shield) destroy(game, index, at, ms)
      else strike(game, ms)
    }
  })

  game.bullets = game.bullets.filter((bullet) => {
    if (!touches(bullet, game.ship, game.shield ? SHIP_RADIUS * 2 : SHIP_RADIUS)) return true
    if (!game.shield) strike(game, ms)
    return false
  })
  game.tick++
}

export function advance(game: Game, controls: Controls, ms: number) {
  while (game.tick * TICK_MS <= Math.min(ms, game.endsAt)) step(game, controls)
}
