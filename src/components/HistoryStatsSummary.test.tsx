import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { HISTORY_STATS_MESSAGES } from '../constants/historyStats';
import type { StatsSummary } from '../lib/historyStats';
import HistoryStatsSummary from './HistoryStatsSummary';

/** 테스트용 합계 (필요한 값만 덮어쓴다) */
function summaryWith(overrides: Partial<StatsSummary> = {}): StatsSummary {
  return {
    runCount: 4,
    totalDistanceKm: 14.03,
    missingDistanceCount: 0,
    totalDurationSec: 6300,
    avgPaceSecPerKm: 385,
    ...overrides,
  };
}

describe('HistoryStatsSummary', () => {
  it('총 거리를 소수 첫째 자리까지, 횟수·페이스·시간을 함께 보여준다', () => {
    const html = renderToStaticMarkup(<HistoryStatsSummary summary={summaryWith()} />);
    expect(html).toContain('14.0');
    expect(html).toContain('6′25″');
    expect(html).toContain('1:45:00');
    expect(html).not.toContain('role="note"');
  });

  it('거리 미입력 기록이 있으면 합계에서 빠졌다고 알린다', () => {
    const html = renderToStaticMarkup(
      <HistoryStatsSummary summary={summaryWith({ missingDistanceCount: 2 })} />,
    );
    expect(html).toContain('거리 미입력 2건은 합계에서 빠졌어요.');
  });

  it('거리 기록이 없으면 거리와 페이스는 -로 두고 횟수·시간은 보여준다', () => {
    const html = renderToStaticMarkup(
      <HistoryStatsSummary
        summary={summaryWith({ totalDistanceKm: null, avgPaceSecPerKm: null, runCount: 1 })}
      />,
    );
    expect(html.match(new RegExp(`>${HISTORY_STATS_MESSAGES.noValue}<`, 'g'))).toHaveLength(2);
    expect(html).toContain('1:45:00');
  });
});
