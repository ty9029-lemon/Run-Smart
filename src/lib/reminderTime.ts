import { MS_PER_MINUTE } from '../constants/thresholds';
import { formatHourLabel } from './formatTime';

/**
 * 선택한 시각의 시작 시각(기기 현지 정각)을 만든다.
 * @param now 현재 시각
 * @param hour 선택한 시각 (0~23)
 * @param isTomorrow 내일 시각이면 true
 */
export function buildReminderStart(now: Date, hour: number, isTomorrow: boolean): Date {
  return new Date(now.getFullYear(), now.getMonth(), now.getDate() + (isTomorrow ? 1 : 0), hour, 0, 0);
}

/**
 * 알림을 보낼 시각을 구한다. (시작 시각의 leadMinutes분 전)
 * @param start 선택한 시각의 시작
 * @param leadMinutes 몇 분 전에 알릴지
 */
export function computeSendAt(start: Date, leadMinutes: number): Date {
  return new Date(start.getTime() - leadMinutes * MS_PER_MINUTE);
}

/**
 * 지금 예약해도 알림이 제때 가는지 확인한다. 발송 시각이 너무 가깝거나 지났으면 false.
 * @param sendAt 알림을 보낼 시각
 * @param now 현재 시각
 * @param minLeadMinutes 발송까지 필요한 최소 여유(분)
 */
export function canScheduleReminder(sendAt: Date, now: Date, minLeadMinutes: number): boolean {
  return sendAt.getTime() - now.getTime() >= minLeadMinutes * MS_PER_MINUTE;
}

/**
 * 예약 목록에 보여줄 라벨을 만든다. (예: "12월 10일 오후 6시")
 * @param sendAtIso 알림을 보낼 시각(ISO)
 * @param hour 선택한 시각 (0~23)
 * @param leadMinutes 시작 몇 분 전에 알리도록 예약했는지
 */
export function formatReminderLabel(sendAtIso: string, hour: number, leadMinutes: number): string {
  const start = new Date(new Date(sendAtIso).getTime() + leadMinutes * MS_PER_MINUTE);
  const day = start.toLocaleDateString('ko-KR', { month: 'long', day: 'numeric' });
  return `${day} ${formatHourLabel(hour)}`;
}
