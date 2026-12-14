import { describe, expect, it } from 'vitest';
import type { HistoryEntry } from '../types';
import {
  averageOfFilledBars,
  buildBars,
  filterByPeriod,
  formatPeriodTitle,
  isPeriodInRange,
  pickCompletedRuns,
  shiftAnchor,
  startOfWeek,
  summarize,
} from './historyStats';

/** 2026-12-16(수) 정오를 현재로 쓴다. 같은 주는 12/13(일)~12/19(토) */
const NOW = new Date(2026, 11, 16, 12);

/** 테스트용 기록 */
function run(id: string, date: Date, extra: Partial<HistoryEntry> = {}): HistoryEntry {
  return {
    id,
    date: date.toISOString(),
    activity: 'running',
    decision: 'go',
    weatherSummary: '',
    guide: {
      guideMessage: '',
      activityTips: [],
      warningLevel: 'good',
      goOrNotEmoji: '',
      detailedReason: '',
    },
    ...extra,
  };
}

describe('pickCompletedRuns', () => {
  it('활동 시간이 없는 기록(진행 중·종료 안 함)은 뺀다', () => {
    const entries = [run('a', NOW, { durationSec: 600 }), run('b', NOW)];
    expect(pickCompletedRuns(entries).map((e) => e.id)).toEqual(['a']);
  });
});

describe('summarize', () => {
  it('거리 합, 횟수, 시간 합을 구하고 거리 미입력 기록 수를 센다', () => {
    const result = summarize([
      run('a', NOW, { durationSec: 1800, distanceKm: 5 }),
      run('b', NOW, { durationSec: 600 }),
    ]);
    expect(result.runCount).toBe(2);
    expect(result.totalDistanceKm).toBe(5);
    expect(result.missingDistanceCount).toBe(1);
    expect(result.totalDurationSec).toBe(2400);
  });

  it('평균 페이스는 거리가 있는 기록의 시간 합 ÷ 거리 합이다 (거리 없는 기록 시간은 빠진다)', () => {
    const result = summarize([
      run('a', NOW, { durationSec: 1800, distanceKm: 5 }),
      run('b', NOW, { durationSec: 1200, distanceKm: 3 }),
      run('c', NOW, { durationSec: 9999 }),
    ]);
    expect(result.avgPaceSecPerKm).toBe(3000 / 8);
  });

  it('거리 기록이 하나도 없으면 총 거리와 페이스는 null이다', () => {
    const result = summarize([run('a', NOW, { durationSec: 600 })]);
    expect(result.totalDistanceKm).toBeNull();
    expect(result.avgPaceSecPerKm).toBeNull();
  });

  it('기록이 없으면 모두 0이거나 null이다', () => {
    expect(summarize([])).toEqual({
      runCount: 0,
      totalDistanceKm: null,
      missingDistanceCount: 0,
      totalDurationSec: 0,
      avgPaceSecPerKm: null,
    });
  });
});

describe('filterByPeriod', () => {
  const inWeek = run('w', new Date(2026, 11, 14, 8), { durationSec: 600 });
  const inMonth = run('m', new Date(2026, 11, 2, 8), { durationSec: 600 });
  const lastMonth = run('l', new Date(2026, 10, 30, 8), { durationSec: 600 });
  const all = [inWeek, inMonth, lastMonth];

  it('주는 일요일부터 토요일까지만 고른다', () => {
    expect(filterByPeriod(all, 'week', NOW).map((e) => e.id)).toEqual(['w']);
  });

  it('월은 그 달 기록만 고른다', () => {
    expect(filterByPeriod(all, 'month', NOW).map((e) => e.id)).toEqual(['w', 'm']);
  });

  it('전체는 모두 고른다', () => {
    expect(filterByPeriod(all, 'all', NOW)).toHaveLength(3);
  });
});

describe('buildBars', () => {
  it('주는 일~토 7개 막대에 날짜별 거리를 담는다', () => {
    const entries = [run('a', new Date(2026, 11, 14, 8), { durationSec: 60, distanceKm: 4 })];
    const bars = buildBars(entries, 'week', NOW, NOW);
    expect(bars).toHaveLength(7);
    expect(bars[1].km).toBe(4);
    expect(bars[1].title).toBe('12월 14일 (월)');
    expect(bars[0].km).toBe(0);
  });

  it('월은 날짜 수만큼 막대를 만들고 1·8·15·22·29일에만 라벨을 둔다', () => {
    const bars = buildBars([], 'month', NOW, NOW);
    expect(bars).toHaveLength(31);
    expect(bars.filter((b) => b.label).map((b) => b.label)).toEqual(['1', '8', '15', '22', '29']);
  });

  it('같은 날 여러 번 달리면 거리를 합친다', () => {
    const entries = [
      run('a', new Date(2026, 11, 3, 7), { durationSec: 60, distanceKm: 3 }),
      run('b', new Date(2026, 11, 3, 19), { durationSec: 60, distanceKm: 2.5 }),
    ];
    expect(buildBars(entries, 'month', NOW, NOW)[2].km).toBe(5.5);
  });

  it('전체는 가장 이른 기록의 달부터 이번 달까지 월별로 만든다', () => {
    const entries = [
      run('a', new Date(2026, 9, 5, 7), { durationSec: 60, distanceKm: 3 }),
      run('b', new Date(2026, 11, 3, 7), { durationSec: 60, distanceKm: 6 }),
    ];
    const bars = buildBars(entries, 'all', NOW, NOW);
    expect(bars.map((b) => b.label)).toEqual(['10월', '11월', '12월']);
    expect(bars.map((b) => b.km)).toEqual([3, 0, 6]);
  });

  it('전체에 기록이 없으면 이번 달 막대 하나만 만든다', () => {
    expect(buildBars([], 'all', NOW, NOW)).toHaveLength(1);
  });
});

describe('averageOfFilledBars', () => {
  it('기록이 있는 막대만으로 평균을 낸다 (46.5 ÷ 4 = 11.625)', () => {
    const bars = [24, 0, 4.5, 0, 0, 3, 15, 0].map((km, i) => ({
      key: `${i}`,
      label: '',
      title: '',
      km,
    }));
    expect(averageOfFilledBars(bars)).toBeCloseTo(46.5 / 4);
  });

  it('기록이 있는 막대가 없으면 null이다', () => {
    expect(averageOfFilledBars([{ key: 'a', label: '', title: '', km: 0 }])).toBeNull();
  });
});

describe('기간 이동', () => {
  it('주는 7일씩, 월은 한 달씩 옮긴다', () => {
    expect(shiftAnchor('week', NOW, -1).getDate()).toBe(9);
    expect(shiftAnchor('month', NOW, -1).getMonth()).toBe(10);
  });

  it('전체는 옮기지 않는다', () => {
    expect(shiftAnchor('all', NOW, 1)).toBe(NOW);
  });

  it('보관 범위 밖(1년 넘게 전, 미래)은 갈 수 없다', () => {
    expect(isPeriodInRange('week', shiftAnchor('week', NOW, 1), NOW)).toBe(false);
    expect(isPeriodInRange('week', new Date(2025, 10, 1), NOW)).toBe(false);
    expect(isPeriodInRange('month', new Date(2026, 0, 1), NOW)).toBe(true);
    expect(isPeriodInRange('month', new Date(2027, 0, 1), NOW)).toBe(false);
  });
});

describe('formatPeriodTitle', () => {
  it('월·주·전체의 머리글을 만든다', () => {
    expect(formatPeriodTitle('month', NOW)).toBe('2026년 12월');
    expect(formatPeriodTitle('week', NOW)).toBe('12월 13일 ~ 19일');
    expect(formatPeriodTitle('all', NOW)).toBe('전체');
  });

  it('달을 넘나드는 주는 끝 달도 적는다', () => {
    expect(formatPeriodTitle('week', new Date(2026, 11, 30))).toBe('12월 27일 ~ 1월 2일');
  });
});

describe('startOfWeek', () => {
  it('수요일의 주 시작은 그 주 일요일이다', () => {
    expect(startOfWeek(NOW).getDate()).toBe(13);
  });
});
