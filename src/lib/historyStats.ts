import {
  HISTORY_STATS_MESSAGES,
  MONTH_LABEL_STEP_DAYS,
  MONTHS_PER_YEAR,
  type StatsPeriod,
} from '../constants/historyStats';
import { DAYS_PER_WEEK, HISTORY_DAYS, MS_PER_DAY } from '../constants/thresholds';
import type { HistoryEntry } from '../types';
import { dayKey, isMonthInRange } from './historyCalendar';

/** 통계 합계 */
export interface StatsSummary {
  /** 종료 버튼으로 마친 러닝 수 */
  runCount: number;
  /** 거리를 입력한 기록의 거리 합(km). 입력한 기록이 없으면 null */
  totalDistanceKm: number | null;
  /** 거리를 입력하지 않은 기록 수 */
  missingDistanceCount: number;
  /** 활동 시간 합(초) */
  totalDurationSec: number;
  /** 평균 페이스(초/km). 거리와 시간이 모두 있는 기록이 없으면 null */
  avgPaceSecPerKm: number | null;
}

/** 막대 그래프의 막대 하나 */
export interface StatsBar {
  key: string;
  /** 막대 아래에 보여줄 라벨 (보여주지 않는 칸은 빈 문자열) */
  label: string;
  /** 선택했을 때 보여줄 이름 (예: 12월 3일) */
  title: string;
  /** 그 칸의 거리 합(km) */
  km: number;
}

/**
 * 종료 버튼으로 마친 기록만 고른다. (진행 중이거나 종료하지 않은 기록은 뺀다)
 * @param entries 히스토리 기록
 */
export function pickCompletedRuns(entries: HistoryEntry[]): HistoryEntry[] {
  return entries.filter((e) => e.durationSec !== undefined);
}

/**
 * 기준일이 속한 주의 시작일(일요일 0시)을 구한다.
 * @param date 기준일
 */
export function startOfWeek(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() - date.getDay());
}

/**
 * 기간에 해당하는 기록만 고른다. 전체는 보관 중인 기록 전부다.
 * @param entries 마친 기록
 * @param period 기간
 * @param anchor 주·월 기간을 정하는 기준일
 */
export function filterByPeriod(
  entries: HistoryEntry[],
  period: StatsPeriod,
  anchor: Date,
): HistoryEntry[] {
  if (period === 'all') return entries;
  const start =
    period === 'week' ? startOfWeek(anchor) : new Date(anchor.getFullYear(), anchor.getMonth(), 1);
  const end =
    period === 'week'
      ? new Date(start.getFullYear(), start.getMonth(), start.getDate() + DAYS_PER_WEEK)
      : new Date(anchor.getFullYear(), anchor.getMonth() + 1, 1);
  return entries.filter((e) => {
    const time = new Date(e.date).getTime();
    return time >= start.getTime() && time < end.getTime();
  });
}

/**
 * 합계를 계산한다. 평균 페이스는 거리와 시간이 모두 있는 기록만 모아 (시간 합 ÷ 거리 합)으로 구한다.
 * @param entries 기간 안의 마친 기록
 */
export function summarize(entries: HistoryEntry[]): StatsSummary {
  const withDistance = entries.filter((e) => e.distanceKm !== undefined);
  const distanceSum = withDistance.reduce((sum, e) => sum + (e.distanceKm ?? 0), 0);
  const durationOfDistanceRuns = withDistance.reduce((sum, e) => sum + (e.durationSec ?? 0), 0);
  return {
    runCount: entries.length,
    totalDistanceKm: withDistance.length > 0 ? distanceSum : null,
    missingDistanceCount: entries.length - withDistance.length,
    totalDurationSec: entries.reduce((sum, e) => sum + (e.durationSec ?? 0), 0),
    avgPaceSecPerKm: distanceSum > 0 ? durationOfDistanceRuns / distanceSum : null,
  };
}

/** 날짜별 거리 합(km) 표 (dayKey 기준) */
function sumKmByDay(entries: HistoryEntry[]): Map<string, number> {
  const byDay = new Map<string, number>();
  for (const e of entries) {
    if (e.distanceKm === undefined) continue;
    const key = dayKey(new Date(e.date));
    byDay.set(key, (byDay.get(key) ?? 0) + e.distanceKm);
  }
  return byDay;
}

/** 한 주의 요일별 막대 */
function buildWeekBars(byDay: Map<string, number>, anchor: Date): StatsBar[] {
  const start = startOfWeek(anchor);
  return HISTORY_STATS_MESSAGES.weekdays.map((weekday, i) => {
    const day = new Date(start.getFullYear(), start.getMonth(), start.getDate() + i);
    const title = `${day.getMonth() + 1}월 ${day.getDate()}일 (${weekday})`;
    return {
      key: dayKey(day),
      label: weekday,
      title,
      km: byDay.get(dayKey(day)) ?? 0,
    };
  });
}

/** 한 달의 일별 막대 (1, 8, 15, 22, 29일에만 라벨을 보여준다) */
function buildMonthBars(byDay: Map<string, number>, anchor: Date): StatsBar[] {
  const lastDay = new Date(anchor.getFullYear(), anchor.getMonth() + 1, 0).getDate();
  return Array.from({ length: lastDay }, (_, i) => {
    const day = new Date(anchor.getFullYear(), anchor.getMonth(), i + 1);
    const label = i % MONTH_LABEL_STEP_DAYS === 0 ? String(i + 1) : '';
    const title = `${day.getMonth() + 1}월 ${i + 1}일`;
    return { key: dayKey(day), label, title, km: byDay.get(dayKey(day)) ?? 0 };
  });
}

/** 가장 이른 기록의 달부터 이번 달까지의 월별 막대 */
function buildAllBars(entries: HistoryEntry[], now: Date): StatsBar[] {
  const times = entries.map((e) => new Date(e.date).getTime());
  const first = new Date(Math.min(now.getTime(), ...times));
  const monthCount =
    (now.getFullYear() - first.getFullYear()) * MONTHS_PER_YEAR +
    now.getMonth() -
    first.getMonth() +
    1;
  return Array.from({ length: monthCount }, (_, i) => {
    const month = new Date(first.getFullYear(), first.getMonth() + i, 1);
    const km = entries
      .filter((e) => {
        const d = new Date(e.date);
        return d.getFullYear() === month.getFullYear() && d.getMonth() === month.getMonth();
      })
      .reduce((sum, e) => sum + (e.distanceKm ?? 0), 0);
    const label = `${month.getMonth() + 1}월`;
    return {
      key: `${month.getFullYear()}-${month.getMonth()}`,
      label,
      title: label,
      km,
    };
  });
}

/**
 * 막대 그래프 데이터를 만든다. 주는 요일 7개, 월은 일별, 전체는 월별이다.
 * @param entries 기간 안의 마친 기록
 * @param period 기간
 * @param anchor 주·월 기간을 정하는 기준일
 * @param now 현재 시각 (전체 보기의 끝 달)
 */
export function buildBars(
  entries: HistoryEntry[],
  period: StatsPeriod,
  anchor: Date,
  now: Date,
): StatsBar[] {
  if (period === 'all') return buildAllBars(entries, now);
  const byDay = sumKmByDay(entries);
  return period === 'week' ? buildWeekBars(byDay, anchor) : buildMonthBars(byDay, anchor);
}

/**
 * 기록이 있는 막대만의 평균 거리(km)를 구한다.
 * @param bars 막대 목록
 * @returns 기록이 있는 막대가 없으면 null
 */
export function averageOfFilledBars(bars: StatsBar[]): number | null {
  const filled = bars.filter((bar) => bar.km > 0);
  if (filled.length === 0) return null;
  return filled.reduce((sum, bar) => sum + bar.km, 0) / filled.length;
}

/**
 * 기준일을 이전/다음 기간으로 옮긴다. 전체는 옮기지 않는다.
 * @param period 기간
 * @param anchor 기준일
 * @param delta 1이면 다음, -1이면 이전
 */
export function shiftAnchor(period: StatsPeriod, anchor: Date, delta: 1 | -1): Date {
  if (period === 'week') {
    return new Date(
      anchor.getFullYear(),
      anchor.getMonth(),
      anchor.getDate() + delta * DAYS_PER_WEEK,
    );
  }
  if (period === 'month') return new Date(anchor.getFullYear(), anchor.getMonth() + delta, 1);
  return anchor;
}

/**
 * 해당 기간이 보관 범위(최대 1년) 안에 있는지 확인한다.
 * @param period 기간
 * @param anchor 확인할 기준일
 * @param now 현재 시각
 */
export function isPeriodInRange(period: StatsPeriod, anchor: Date, now: Date): boolean {
  if (period === 'month') {
    return isMonthInRange({ year: anchor.getFullYear(), month: anchor.getMonth() }, now);
  }
  if (period === 'all') return true;
  const weekStart = startOfWeek(anchor).getTime();
  const weekEnd = weekStart + DAYS_PER_WEEK * MS_PER_DAY;
  return weekEnd > now.getTime() - HISTORY_DAYS * MS_PER_DAY && weekStart <= now.getTime();
}

/**
 * 기간 머리글 글자를 만든다. (예: 2026년 12월 / 12월 7일 ~ 13일 / 전체)
 * @param period 기간
 * @param anchor 기준일
 */
export function formatPeriodTitle(period: StatsPeriod, anchor: Date): string {
  if (period === 'all') return HISTORY_STATS_MESSAGES.periodLabels.all;
  if (period === 'month') return `${anchor.getFullYear()}년 ${anchor.getMonth() + 1}월`;
  const start = startOfWeek(anchor);
  const end = new Date(start.getFullYear(), start.getMonth(), start.getDate() + DAYS_PER_WEEK - 1);
  const endText =
    end.getMonth() === start.getMonth()
      ? `${end.getDate()}일`
      : `${end.getMonth() + 1}월 ${end.getDate()}일`;
  return `${start.getMonth() + 1}월 ${start.getDate()}일 ~ ${endText}`;
}
