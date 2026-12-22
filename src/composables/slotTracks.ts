type Corner = [x: number, y: number, radius: number]

export type Handling = { rearGrip: number; swingDamping: number }

export type Track = {
  id: string
  name: string
  handling: Handling
  startFraction: number
  corners: Corner[]
}

const UNDAMPED: Handling = { rearGrip: 220, swingDamping: 0 }
const DAMPED: Handling = { rearGrip: 210, swingDamping: 200 }

const MONZA: Pick<Track, 'startFraction' | 'corners'> = {
  startFraction: 0.325,
  corners: [[530, 620, 50], [505, 470, 45], [405, 600, 80], [190, 600, 130], [160, 330, 72], [75, 300, 67], [60, 75, 100], [250, 55, 100], [370, 235, 400], [600, 420, 80], [700, 360, 80], [790, 440, 100], [1285, 450, 85], [1285, 620, 85]],
}

export const TRACKS: Track[] = [
  {
    id: 'slot-track-red-bull-ring',
    name: 'Red Bull Ring',
    handling: DAMPED,
    startFraction: 0.539,
    corners: [[755, 630, 100], [310, 375, 400], [50, 270, 65], [266, 163, 400], [540, 105, 400], [760, 50, 60], [725, 205, 75], [430, 215, 70], [430, 320, 65], [610, 440, 100], [700, 290, 100], [1150, 110, 100], [1290, 260, 90], [1200, 360, 350]],
  },
  { id: 'slot-track-monza-old', name: 'Monza Old', handling: UNDAMPED, ...MONZA },
  { id: 'slot-track-monza-new', name: 'Monza New', handling: DAMPED, ...MONZA },
  {
    id: 'slot-track-mugello',
    name: 'Mugello',
    handling: DAMPED,
    startFraction: 0.479,
    corners: [[1200, 65, 70], [1290, 95, 45], [1170, 240, 65], [1250, 350, 50], [890, 405, 75], [880, 510, 75], [600, 625, 100], [430, 555, 100], [240, 640, 100], [45, 565, 100], [235, 170, 100], [370, 225, 95], [620, 60, 75], [735, 150, 65], [580, 255, 385], [190, 425, 60], [240, 540, 60]],
  },
]
