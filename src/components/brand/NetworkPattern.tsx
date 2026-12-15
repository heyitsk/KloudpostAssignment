import { cn } from '@/lib/utils'

// Points of a loose triangulated mesh in a 400×300 box, joined by the lines below.
const POINTS: Record<string, [number, number]> = {
  a: [0, 40], b: [90, 0], c: [150, 110], d: [40, 190], e: [230, 30], f: [300, 140],
  g: [400, 70], h: [210, 240], i: [120, 300], j: [330, 300], k: [400, 230], l: [0, 280],
}

const EDGES = [
  'ab', 'ac', 'bc', 'ad', 'cd', 'be', 'ce', 'cf', 'ef', 'eg', 'fg', 'ch',
  'dh', 'fh', 'hi', 'di', 'hj', 'fj', 'fk', 'gk', 'jk', 'dl', 'il',
]

/** Faint line mesh used as decoration on the brand-coloured surfaces. Inherits `currentColor`. */
export function NetworkPattern({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 400 300"
      preserveAspectRatio="xMidYMid slice"
      className={cn('pointer-events-none', className)}
      aria-hidden="true"
    >
      <g stroke="currentColor" strokeWidth="1" fill="none">
        {EDGES.map((edge) => {
          const [x1, y1] = POINTS[edge[0]]
          const [x2, y2] = POINTS[edge[1]]
          return <line key={edge} x1={x1} y1={y1} x2={x2} y2={y2} vectorEffect="non-scaling-stroke" />
        })}
      </g>
    </svg>
  )
}
