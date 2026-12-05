import { useRef, useState } from 'react'
import { Play, Pause } from 'lucide-react'
import { Button } from '../../components/ui/button'
import { formatDuration } from '../../lib/format'

export function VideoPlayer({
  src,
  poster,
  durationMs
}: {
  src: string
  poster?: string | null
  durationMs?: number | null
}) {
  const ref = useRef<HTMLVideoElement>(null)
  const [playing, setPlaying] = useState(false)
  const [current, setCurrent] = useState(0)

  const toggle = () => {
    const v = ref.current
    if (!v) return
    if (v.paused) void v.play()
    else v.pause()
  }

  return (
    <div className="glass p-2">
      <video
        ref={ref}
        src={src}
        poster={poster ?? undefined}
        controls
        className="w-full rounded-xl bg-black"
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onTimeUpdate={(e) => setCurrent((e.target as HTMLVideoElement).currentTime * 1000)}
      />
      <div className="flex items-center justify-between p-2 text-xs text-[hsl(var(--muted))]">
        <Button size="icon" variant="ghost" onClick={toggle}>
          {playing ? <Pause size={16} /> : <Play size={16} />}
        </Button>
        <span>
          {formatDuration(current)} / {formatDuration(durationMs)}
        </span>
      </div>
    </div>
  )
}