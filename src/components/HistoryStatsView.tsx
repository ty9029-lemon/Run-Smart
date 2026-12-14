import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Chip } from '@/components/ui/chip';
import {
  DEFAULT_STATS_PERIOD,
  HISTORY_STATS_MESSAGES,
  STATS_PERIODS,
  type StatsPeriod,
} from '../constants/historyStats';
import { ANALYTICS_EVENTS, trackEvent } from '../lib/analytics';
import {
  buildBars,
  filterByPeriod,
  formatPeriodTitle,
  isPeriodInRange,
  pickCompletedRuns,
  shiftAnchor,
  summarize,
} from '../lib/historyStats';
import type { HistoryEntry } from '../types';
import HistoryStatsChart from './HistoryStatsChart';
import HistoryStatsSummary from './HistoryStatsSummary';

/** 기간 탭 (주 | 월 | 전체) */
function PeriodTabs({
  period,
  onChange,
}: {
  period: StatsPeriod;
  onChange: (period: StatsPeriod) => void;
}) {
  return (
    <div role="group" aria-label={HISTORY_STATS_MESSAGES.periodGroupLabel} className="flex gap-2">
      {STATS_PERIODS.map((value) => (
        <Chip key={value} selected={period === value} onClick={() => onChange(value)}>
          {HISTORY_STATS_MESSAGES.periodLabels[value]}
        </Chip>
      ))}
    </div>
  );
}

/** 기간 머리글과 이전/다음 이동 버튼. 전체는 이동 버튼이 없다. */
function PeriodNav({
  title,
  showArrows,
  canPrev,
  canNext,
  onMove,
}: {
  title: string;
  showArrows: boolean;
  canPrev: boolean;
  canNext: boolean;
  onMove: (delta: 1 | -1) => void;
}) {
  return (
    <div className="flex items-center justify-between">
      <h2 className="text-subheading-sm font-bold">{title}</h2>
      {showArrows && (
        <div className="flex">
          <Button
            variant="ghost"
            size="icon"
            aria-label={HISTORY_STATS_MESSAGES.prev}
            disabled={!canPrev}
            onClick={() => onMove(-1)}
          >
            <ChevronLeft />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            aria-label={HISTORY_STATS_MESSAGES.next}
            disabled={!canNext}
            onClick={() => onMove(1)}
          >
            <ChevronRight />
          </Button>
        </div>
      )}
    </div>
  );
}

/** 기록 탭의 통계 화면: 기간 탭, 합계, 거리 막대 그래프 */
export default function HistoryStatsView({ entries }: { entries: HistoryEntry[] }) {
  const [now] = useState(() => new Date());
  const [period, setPeriod] = useState<StatsPeriod>(DEFAULT_STATS_PERIOD);
  const [anchor, setAnchor] = useState(now);
  const completed = useMemo(() => pickCompletedRuns(entries), [entries]);
  const inPeriod = filterByPeriod(completed, period, anchor);
  const bars = buildBars(inPeriod, period, anchor, now);

  // 기간을 바꾸거나 통계 화면을 열 때 한 번 보낸다.
  useEffect(() => {
    trackEvent(ANALYTICS_EVENTS.historyStatsViewed, { period });
  }, [period]);

  /** 기간을 바꾸면 오늘이 속한 기간으로 돌아온다. */
  const handleChangePeriod = (next: StatsPeriod) => {
    setPeriod(next);
    setAnchor(now);
  };

  const canMove = (delta: 1 | -1) =>
    isPeriodInRange(period, shiftAnchor(period, anchor, delta), now);

  return (
    <div className="space-y-5">
      <PeriodTabs period={period} onChange={handleChangePeriod} />
      <PeriodNav
        title={formatPeriodTitle(period, anchor)}
        showArrows={period !== 'all'}
        canPrev={canMove(-1)}
        canNext={canMove(1)}
        onMove={(delta) => setAnchor(shiftAnchor(period, anchor, delta))}
      />
      {inPeriod.length === 0 ? (
        <p className="text-sm text-muted-foreground">{HISTORY_STATS_MESSAGES.empty}</p>
      ) : (
        <>
          <HistoryStatsSummary summary={summarize(inPeriod)} />
          <HistoryStatsChart key={`${period}-${formatPeriodTitle(period, anchor)}`} bars={bars} />
        </>
      )}
    </div>
  );
}
