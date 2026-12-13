"use client";

import { Pause, Play, SkipForward, Volume2 } from "lucide-react";
import IconButton from "@/components/ui/IconButton";
import { cn, display } from "@/components/ui/comic";
import { MOODS } from "@/lib/studio/music";
import type { MusicState } from "@/lib/studio/musicPlayer";

type Props = {
  state: MusicState;
  onPlay: (moodId?: string) => void;
  onPause: () => void;
  onSkip: () => void;
  onVolume: (volume: number) => void;
};

/** Small music popover under the reader's top bar: mood, play/pause, volume, credit. */
export default function MusicPanel({ state, onPlay, onPause, onSkip, onVolume }: Props) {
  const { playing, mood, track, volume, error } = state;

  return (
    <div
      role="region"
      aria-label="Reading music"
      className="absolute right-3 top-16 z-20 w-72 border-2 border-zinc-700 bg-black p-4 text-zinc-100 shadow-[4px_4px_0_0_#ea580c]"
    >
      <div className="flex items-center gap-2">
        <h3 className={`${display.className} flex-1 text-xl tracking-wide`}>Music</h3>
        <IconButton
          label={mood && mood.tracks.length > 1 ? "Next track" : "Only one track in this mood"}
          onClick={onSkip}
          disabled={!track || !mood || mood.tracks.length < 2}
        >
          <SkipForward className="h-5 w-5" />
        </IconButton>
        <IconButton label={playing ? "Pause music (M)" : "Play music (M)"} onClick={() => (playing ? onPause() : onPlay())}>
          {playing ? <Pause className="h-5 w-5" /> : <Play className="h-5 w-5" />}
        </IconButton>
      </div>

      <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label="Mood">
        {MOODS.map((m) => {
          const active = mood?.id === m.id;
          return (
            <button
              key={m.id}
              type="button"
              aria-pressed={active}
              onClick={() => onPlay(m.id)}
              className={cn(
                "border-2 px-2.5 py-0.5 text-sm font-semibold transition-colors",
                "focus-visible:outline focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-yellow-300",
                active ? "border-orange-500 text-orange-400" : "border-zinc-700 text-zinc-300 hover:border-zinc-400"
              )}
            >
              {m.label}
            </button>
          );
        })}
      </div>

      <div className="mt-3 min-h-[2.75rem] text-sm" aria-live="polite">
        {track ? (
          <>
            <p className="truncate font-semibold">{track.title}</p>
            {/* Credit required by the track's license; keep it visible. */}
            <p className="text-xs text-zinc-400">
              {track.artist} ·{" "}
              <a href={track.licenseUrl} target="_blank" rel="noopener noreferrer" className="underline hover:text-zinc-200">
                {track.license}
              </a>
            </p>
          </>
        ) : (
          <p className="text-zinc-400">Pick a mood to start.</p>
        )}
      </div>

      <label className="mt-2 flex items-center gap-2 text-zinc-400">
        <Volume2 className="h-4 w-4 shrink-0" aria-hidden="true" />
        <span className="sr-only">Volume</span>
        <input
          type="range"
          min={0}
          max={1}
          step={0.05}
          value={volume}
          onChange={(e) => onVolume(Number(e.target.value))}
          className="min-w-0 flex-1 accent-orange-600"
        />
      </label>

      {error && <p className="mt-2 text-xs font-semibold text-red-400">{error}</p>}
    </div>
  );
}
