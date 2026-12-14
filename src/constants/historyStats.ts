/** 기록 통계 화면에서 고를 수 있는 기간 */
export const STATS_PERIODS = ['week', 'month', 'all'] as const;

/** 기록 통계 기간 */
export type StatsPeriod = (typeof STATS_PERIODS)[number];

/** 처음 보여주는 기간 */
export const DEFAULT_STATS_PERIOD: StatsPeriod = 'month';

/** 합계 거리를 보여줄 소수 자릿수 */
export const STATS_DISTANCE_DIGITS = 1;

/** 월 보기에서 날짜 라벨을 몇 칸마다 보여줄지 (1, 8, 15, 22, 29일) */
export const MONTH_LABEL_STEP_DAYS = 7;

/** 1년의 개월 수 */
export const MONTHS_PER_YEAR = 12;

/** 막대 영역 높이(px) */
export const STATS_BAR_AREA_HEIGHT = 120;

/** 값이 있는 막대의 최소 높이(px). 아주 짧은 거리도 보이게 한다. */
export const STATS_MIN_BAR_HEIGHT = 4;

/** 합계 화면의 문구 */
export const HISTORY_STATS_MESSAGES = {
  viewRecords: '기록',
  viewStats: '통계',
  viewGroupLabel: '기록 보기 방식',
  periodLabels: { week: '주', month: '월', all: '전체' },
  periodGroupLabel: '통계 기간',
  weekdays: ['일', '월', '화', '수', '목', '금', '토'],
  prev: '이전 기간',
  next: '다음 기간',
  distanceUnit: '킬로미터',
  runCountLabel: '러닝',
  paceLabel: '평균 페이스',
  durationLabel: '시간',
  empty: '이 기간엔 기록이 없어요.',
  noValue: '-',
  chartLabel: '거리 막대 그래프',
} as const;

/**
 * 거리를 입력하지 않은 기록 안내 문구를 만든다.
 * @param count 거리를 입력하지 않은 기록 수
 */
export function buildMissingDistanceNotice(count: number): string {
  return `거리 미입력 ${count}건은 합계에서 빠졌어요.`;
}

/**
 * 평균선 라벨을 만든다.
 * @param averageKm 기록이 있는 막대의 평균 거리(km)
 */
export function buildAverageLabel(averageKm: string): string {
  return `평균 ${averageKm}km`;
}
