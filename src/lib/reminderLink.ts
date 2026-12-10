import { REMINDER_HOUR_PARAM, REMINDER_SOURCE_PARAM, REMINDER_SOURCE_PUSH } from '../constants/push';

/** 하루 시각의 범위 */
const MIN_HOUR = 0;
const MAX_HOUR = 23;

/**
 * 알림을 눌러 연 주소에서 선택할 시각을 읽는다.
 * @param search 주소의 쿼리 문자열 (예: "?hour=18&source=push")
 * @returns 0~23 정수, 없거나 올바르지 않으면 null
 */
export function parseReminderHour(search: string): number | null {
  const raw = new URLSearchParams(search).get(REMINDER_HOUR_PARAM);
  if (raw === null || !/^\d{1,2}$/.test(raw)) return null;
  const hour = Number(raw);
  return hour >= MIN_HOUR && hour <= MAX_HOUR ? hour : null;
}

/**
 * 푸시 알림을 눌러 열었는지 확인한다.
 * @param search 주소의 쿼리 문자열
 */
export function isOpenedFromPush(search: string): boolean {
  return new URLSearchParams(search).get(REMINDER_SOURCE_PARAM) === REMINDER_SOURCE_PUSH;
}

/**
 * 알림용 쿼리(hour, source)를 뺀 쿼리 문자열을 돌려준다. (새로고침해도 다시 적용되지 않게)
 * @param search 주소의 쿼리 문자열
 */
export function stripReminderParams(search: string): string {
  const params = new URLSearchParams(search);
  params.delete(REMINDER_HOUR_PARAM);
  params.delete(REMINDER_SOURCE_PARAM);
  const rest = params.toString();
  return rest ? `?${rest}` : '';
}
