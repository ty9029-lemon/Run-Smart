import { useState } from 'react';
import {
  buildAverageLabel,
  HISTORY_STATS_MESSAGES,
  STATS_BAR_AREA_HEIGHT,
  STATS_DISTANCE_DIGITS,
  STATS_MIN_BAR_HEIGHT,
} from '../constants/historyStats';
import { averageOfFilledBars, type StatsBar } from '../lib/historyStats';

/** 막대 높이(px). 가장 긴 막대를 영역 높이에 맞추고, 값이 있으면 최소 높이를 보장한다. */
function barHeight(km: number, maxKm: number): number {
  if (km <= 0 || maxKm <= 0) return 0;
  return Math.max(STATS_MIN_BAR_HEIGHT, (km / maxKm) * STATS_BAR_AREA_HEIGHT);
}

/** 거리 글자 (예: 7.1km) */
function formatKm(km: number): string {
  return `${km.toFixed(STATS_DISTANCE_DIGITS)}km`;
}

/** 막대 하나. 눌러서 값을 볼 수 있다. */
function Bar({
  bar,
  maxKm,
  selected,
  onSelect,
}: {
  bar: StatsBar;
  maxKm: number;
  selected: boolean;
  onSelect: () => void;
}) {
  return (
    <li className="flex min-w-0 flex-1 flex-col items-center gap-1">
      <button
        type="button"
        aria-pressed={selected}
        aria-label={`${bar.title} ${formatKm(bar.km)}`}
        onClick={onSelect}
        className="flex w-full items-end justify-center"
        style={{ height: STATS_BAR_AREA_HEIGHT }}
      >
        <span
          className={`w-3/5 max-w-4 rounded-t-[4px] ${selected ? 'bg-foreground' : 'bg-muted-foreground'}`}
          style={{ height: barHeight(bar.km, maxKm) }}
        />
      </button>
      <span className="h-4 whitespace-nowrap text-xs text-muted-foreground">{bar.label}</span>
    </li>
  );
}

/**
 * 거리 막대 그래프와 점선 평균선. 평균은 기록이 있는 막대만으로 낸다.
 * 막대를 누르면 그 칸의 이름과 거리를 위에 보여준다.
 */
export default function HistoryStatsChart({ bars }: { bars: StatsBar[] }) {
  const [selectedKey, setSelectedKey] = useState<string | null>(null);
  const maxKm = Math.max(0, ...bars.map((bar) => bar.km));
  const average = averageOfFilledBars(bars);
  const selected = bars.find((bar) => bar.key === selectedKey);
  return (
    <section aria-label={HISTORY_STATS_MESSAGES.chartLabel} className="space-y-2">
      <p className="h-5 text-sm text-muted-foreground" aria-live="polite">
        {selected ? `${selected.title} · ${formatKm(selected.km)}` : ''}
      </p>
      <div className="relative">
        {average !== null && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 border-t border-dashed border-muted-foreground"
            style={{ bottom: `calc(1.25rem + ${barHeight(average, maxKm)}px)` }}
          >
            <span className="absolute right-0 -top-5 text-xs text-muted-foreground">
              {buildAverageLabel(average.toFixed(STATS_DISTANCE_DIGITS))}
            </span>
          </div>
        )}
        <ul className="flex gap-0.5">
          {bars.map((bar) => (
            <Bar
              key={bar.key}
              bar={bar}
              maxKm={maxKm}
              selected={bar.key === selectedKey}
              onSelect={() => setSelectedKey(bar.key === selectedKey ? null : bar.key)}
            />
          ))}
        </ul>
      </div>
    </section>
  );
}
