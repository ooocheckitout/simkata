export const ARENA = { width: 1340, height: 700 }
export const VIEW_BOX = `0 0 ${ARENA.width} ${ARENA.height}`
export const ROAD_WIDTH = 54
export const EDGE_WIDTH = 4
const KERB_OFFSET = (ROAD_WIDTH + EDGE_WIDTH) / 2
const KERB_FROM_RADIANS = 0.6
const KERB_BLOCK = 11
const KERB_LEAD = 14
const KERB_RUN_OUT = 70
const SAME_CORNER_GAP = 90

export type Vec = { x: number; y: number }
type Sample = { x: number; y: number; heading: number; curvature: number }

type Kerb = { path: string; block: number }
type Stretch = { from: number; to: number; side: number }

type Plan = { id: string; name: string; startFraction: number; corners: [x: number, y: number, radius: number][] }
export type Track = { id: string; name: string; samples: Sample[]; path: string; kerbs: Kerb[] }

const point = ({ x, y }: Vec) => `${x.toFixed(1)} ${y.toFixed(1)}`

function kerbAlong(samples: Sample[], { from, to, side }: Stretch): Kerb {
  const edge = samples.slice(from, to + 1).map((sample) => ({ x: sample.x - side * KERB_OFFSET * Math.sin(sample.heading), y: sample.y + side * KERB_OFFSET * Math.cos(sample.heading) }))
  const length = edge.slice(1).reduce((sum, { x, y }, index) => sum + Math.hypot(x - edge[index]!.x, y - edge[index]!.y), 0)
  const blocks = 2 * Math.round((length / KERB_BLOCK - 1) / 2) + 1
  return { path: `M${edge.map(point).join(' L')}`, block: length / blocks }
}

function kerbStretches(bends: Stretch[]): Stretch[] {
  const corners = joinStretches(bends, SAME_CORNER_GAP)
  const apexes = corners.map(({ from, to, side }) => ({ from: from - KERB_LEAD, to: to + KERB_LEAD, side }))
  const exits = corners.map(({ to, side }) => ({ from: to - KERB_LEAD, to: to + KERB_RUN_OUT, side: -side }))
  return [1, -1].flatMap((side) => joinStretches([...apexes, ...exits].filter((stretch) => stretch.side === side).sort((a, b) => a.from - b.from), KERB_LEAD))
}

function joinStretches(stretches: Stretch[], gap: number) {
  const joined: Stretch[] = []
  for (const stretch of stretches) {
    const last = joined.at(-1)
    if (last && last.side === stretch.side && stretch.from - last.to <= gap) last.to = Math.max(last.to, stretch.to)
    else joined.push({ ...stretch })
  }
  return joined
}

function layOut({ id, name, startFraction, corners }: Plan): Track {
  const bends = corners.map(([x, y, radius], index) => {
    const [fromX, fromY] = corners.at(index - 1)!
    const [toX, toY] = corners[(index + 1) % corners.length]!
    const heading = Math.atan2(y - fromY, x - fromX)
    const exitHeading = Math.atan2(toY - y, toX - x)
    const turn = Math.atan2(Math.sin(exitHeading - heading), Math.cos(exitHeading - heading))
    const reach = radius * Math.tan(Math.abs(turn) / 2)
    return {
      heading,
      turn,
      radius,
      entry: { x: x - reach * Math.cos(heading), y: y - reach * Math.sin(heading) },
      exit: { x: x + reach * Math.cos(exitHeading), y: y + reach * Math.sin(exitHeading) },
    }
  })

  const samples: Sample[] = []
  const kerbedBends: Stretch[] = []
  const addStraight = (from: Vec, to: Vec, heading: number) => {
    const length = (to.x - from.x) * Math.cos(heading) + (to.y - from.y) * Math.sin(heading)
    if (length < -1) throw new Error(`${name}: corners overlap near ${from.x.toFixed()}, ${from.y.toFixed()}`)
    const steps = Math.round(length)
    for (let step = 0; step < steps; step++) samples.push({ x: from.x + ((to.x - from.x) * step) / steps, y: from.y + ((to.y - from.y) * step) / steps, heading, curvature: 0 })
  }

  const [lastX, lastY] = corners.at(-1)!
  const [firstX, firstY] = corners[0]!
  const start = { x: lastX + (firstX - lastX) * startFraction, y: lastY + (firstY - lastY) * startFraction }
  let from = start
  let heading = bends[0]!.heading
  for (const { entry, exit, turn, radius } of bends) {
    addStraight(from, entry, heading)
    const signedRadius = Math.sign(turn) * radius
    const steps = Math.round(Math.abs(turn) * radius)
    if (Math.abs(turn) > KERB_FROM_RADIANS) kerbedBends.push({ from: samples.length, to: samples.length + steps, side: Math.sign(turn) })
    for (let step = 0; step < steps; step++) {
      const turned = heading + (turn * step) / steps
      samples.push({
        x: entry.x + signedRadius * (Math.sin(turned) - Math.sin(heading)),
        y: entry.y - signedRadius * (Math.cos(turned) - Math.cos(heading)),
        heading: turned,
        curvature: 1 / signedRadius,
      })
    }
    from = exit
    heading += turn
  }
  addStraight(from, start, heading)

  const arc = ({ radius, turn, exit }: (typeof bends)[number]) => `A${radius} ${radius} 0 0 ${turn > 0 ? 1 : 0} ${point(exit)}`
  return {
    id,
    name,
    samples,
    path: `M${point(start)} ${bends.map((bend) => `L${point(bend.entry)} ${arc(bend)}`).join(' ')} Z`,
    kerbs: kerbStretches(kerbedBends).map((stretch) => kerbAlong(samples, stretch)),
  }
}

export const sampleAt = (track: Track, s: number) => track.samples[Math.min(track.samples.length - 1, Math.floor(s))]!

const PLANS: Plan[] = [
  {
    id: 'slot-track-red-bull-ring-real',
    name: 'Red Bull Ring',
    startFraction: 0.539,
    corners: [[755, 630, 100], [310, 375, 400], [50, 270, 65], [266, 163, 400], [540, 105, 400], [760, 50, 60], [725, 205, 75], [430, 215, 70], [430, 320, 65], [610, 440, 100], [700, 290, 100], [1150, 110, 100], [1290, 260, 90], [1200, 360, 350]],
  },
  {
    id: 'slot-track-monza-real',
    name: 'Monza',
    startFraction: 0.325,
    corners: [[530, 620, 50], [505, 470, 45], [405, 600, 80], [190, 600, 130], [160, 330, 72], [75, 300, 67], [60, 75, 100], [250, 55, 100], [370, 235, 400], [600, 420, 80], [700, 360, 80], [790, 440, 100], [1285, 450, 85], [1285, 620, 85]],
  },
  {
    id: 'slot-track-mugello-real',
    name: 'Mugello',
    startFraction: 0.479,
    corners: [[1200, 65, 70], [1290, 95, 45], [1170, 240, 65], [1250, 350, 50], [890, 405, 75], [880, 510, 75], [600, 625, 100], [430, 555, 100], [240, 640, 100], [45, 565, 100], [235, 170, 100], [370, 225, 95], [620, 60, 75], [735, 150, 65], [580, 255, 385], [190, 425, 60], [240, 540, 60]],
  },
]

export const TRACKS = PLANS.map(layOut)
