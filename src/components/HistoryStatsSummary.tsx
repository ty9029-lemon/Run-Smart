import {
  buildMissingDistanceNotice,
  HISTORY_STATS_MESSAGES,
  STATS_DISTANCE_DIGITS,
} from '../constants/historyStats';
import { MS_PER_SECOND } from '../constants/thresholds';
import { formatElapsed } from '../lib/formatElapsed';
import { formatPace } from '../lib/pace';
import type { StatsSummary } from '../lib/historyStats';

/** 총 거리를 큰 숫자 글자로 바꾼다. 거리 기록이 없으면 '-' */
function formatTotalDistance(km: number | null): string {
  return km === null ? HISTORY_STATS_MESSAGES.noValue : km.toFixed(STATS_DISTANCE_DIGITS);
}

/** 합계 아래 칸 하나 (이름은 읽을 때 먼저 오도록 DOM 순서가 앞이다) */
function StatCell({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-col-reverse">
      <dt className="text-sm text-muted-foreground">{label}</dt>
      <dd className="text-2xl font-bold leading-tight tabular-nums">{value}</dd>
    </div>
  );
}

/**
 * 기간 합계: 총 거리를 큰 숫자로, 그 아래에 러닝 횟수·평균 페이스·시간을 나란히 보여준다.
 * 거리를 입력하지 않은 기록이 있으면 합계에서 빠졌다고 알린다.
 */
export default function HistoryStatsSummary({ summary }: { summary: StatsSummary }) {
  const { runCount, totalDistanceKm, missingDistanceCount, totalDurationSec, avgPaceSecPerKm } =
    summary;
  const pace =
    avgPaceSecPerKm === null ? HISTORY_STATS_MESSAGES.noValue : formatPace(avgPaceSecPerKm);
  return (
    <section className="space-y-5">
      <p>
        <span className="block text-5xl font-bold leading-tight tabular-nums">
          {formatTotalDistance(totalDistanceKm)}
        </span>
        <span className="text-sm text-muted-foreground">{HISTORY_STATS_MESSAGES.distanceUnit}</span>
      </p>
      <dl className="grid auto-cols-fr grid-flow-col gap-3">
        <StatCell label={HISTORY_STATS_MESSAGES.runCountLabel} value={String(runCount)} />
        <StatCell label={HISTORY_STATS_MESSAGES.paceLabel} value={pace} />
        <StatCell
          label={HISTORY_STATS_MESSAGES.durationLabel}
          value={formatElapsed(totalDurationSec * MS_PER_SECOND)}
        />
      </dl>
      {missingDistanceCount > 0 && (
        <p role="note" className="text-sm text-muted-foreground">
          {buildMissingDistanceNotice(missingDistanceCount)}
        </p>
      )}
    </section>
  );
}
