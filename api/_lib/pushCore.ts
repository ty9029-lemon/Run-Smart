/** 예약 시각이 이만큼(분) 넘게 지났으면 너무 늦어서 보내지 않는다 */
export const REMINDER_MAX_LATE_MINUTES = 120;

/** 한 번에 처리할 예약 수 (함수 실행 시간 제한 대비) */
export const DISPATCH_BATCH_SIZE = 200;

/** 푸시 서비스가 보관할 시간(초). 이 안에 기기가 켜지지 않으면 버려진다 */
export const PUSH_TTL_SECONDS = 30 * 60;

/** 구독이 사라졌음을 뜻하는 푸시 서비스 응답 코드 */
const STATUS_NOT_FOUND = 404;
const STATUS_GONE = 410;

const MS_PER_MINUTE = 60 * 1000;

/** 활동 id별 이름 (앱의 constants/activities.ts와 맞춘다) */
const ACTIVITY_LABELS: Record<string, string> = {
  running: '러닝',
  cycling: '자전거',
  hiking: '등산',
  walking: '산책',
};

/** 알림을 눌렀을 때 앱이 읽는 URL 쿼리 (앱의 constants/push.ts와 맞춘다) */
const OPEN_HOUR_PARAM = 'hour';
const OPEN_SOURCE_PARAM = 'source';
const OPEN_SOURCE_PUSH = 'push';

/** 발송 대기 중인 예약 한 건 */
export interface DueReminder {
  id: string;
  activity: string;
  hour: number;
  score: number;
  /** ISO 형식 발송 예정 시각 */
  send_at: string;
}

/** 기기에 보내는 알림 내용 (서비스 워커가 그대로 표시한다) */
export interface PushPayload {
  title: string;
  body: string;
  url: string;
  tag: string;
}

/** 낮 12시와 자정을 12시로 표기하는 12시간제 기준 */
const HOURS_IN_HALF_DAY = 12;
const NOON_HOUR = 12;

/**
 * 시각을 "오후 6시" 형태로 바꾼다.
 * @param hour 0~23
 */
export function formatHourLabelKo(hour: number): string {
  const period = hour < NOON_HOUR ? '오전' : '오후';
  const display = hour % HOURS_IN_HALF_DAY === 0 ? HOURS_IN_HALF_DAY : hour % HOURS_IN_HALF_DAY;
  return `${period} ${display}시`;
}

/**
 * 예약 한 건으로 알림 내용을 만든다. 분 단위 시각은 약속하지 않는다.
 * @param reminder 예약
 */
export function buildPushPayload(reminder: Pick<DueReminder, 'activity' | 'hour' | 'score'>): PushPayload {
  const activityLabel = ACTIVITY_LABELS[reminder.activity] ?? '활동';
  const params = new URLSearchParams({
    [OPEN_HOUR_PARAM]: String(reminder.hour),
    [OPEN_SOURCE_PARAM]: OPEN_SOURCE_PUSH,
  });
  return {
    title: `${formatHourLabelKo(reminder.hour)} ${activityLabel} 시간이 다가와요`,
    body: `예약할 때 추천 점수는 ${reminder.score}점이었어요. 출발 전에 최신 날씨를 확인해 보세요.`,
    url: `/?${params.toString()}`,
    tag: `reminder-${reminder.hour}`,
  };
}

/** 대기 예약을 "보낼 것"과 "너무 늦어 만료할 것"으로 나눈 결과 */
export interface DispatchPlan<T extends DueReminder> {
  toSend: T[];
  toExpire: T[];
}

/**
 * 발송 시각이 된 예약을 보낼 것과 만료할 것으로 나눈다.
 * 발송 시각이 지나치게 오래 지난 예약은 뒤늦게 보내지 않고 만료한다.
 * @param due 발송 시각이 지난 대기 예약
 * @param now 현재 시각
 */
export function planDispatch<T extends DueReminder>(due: T[], now: Date): DispatchPlan<T> {
  const toSend: T[] = [];
  const toExpire: T[] = [];
  for (const reminder of due) {
    const lateMs = now.getTime() - new Date(reminder.send_at).getTime();
    (lateMs > REMINDER_MAX_LATE_MINUTES * MS_PER_MINUTE ? toExpire : toSend).push(reminder);
  }
  return { toSend, toExpire };
}

/**
 * 푸시 서비스 오류가 "구독이 더는 유효하지 않음"인지 확인한다. (그러면 구독을 지운다)
 * @param error web-push가 던진 오류
 */
export function isExpiredSubscriptionError(error: unknown): boolean {
  if (typeof error !== 'object' || error === null) return false;
  const statusCode = (error as { statusCode?: unknown }).statusCode;
  return statusCode === STATUS_NOT_FOUND || statusCode === STATUS_GONE;
}

/**
 * 발송 API 호출이 정해진 비밀값을 담았는지 확인한다.
 * @param authHeader Authorization 헤더 값
 * @param secret 서버에 설정된 비밀값 (없으면 항상 거부)
 */
export function isAuthorizedDispatch(authHeader: string | null, secret: string | undefined): boolean {
  return Boolean(secret) && authHeader === `Bearer ${secret}`;
}
