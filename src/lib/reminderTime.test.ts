import { describe, expect, it } from 'vitest';
import { buildReminderStart, canScheduleReminder, computeSendAt, formatReminderLabel } from './reminderTime';

describe('buildReminderStart', () => {
  const now = new Date(2026, 11, 10, 15, 38, 12);

  it('오늘 시각이면 오늘 정각이다', () => {
    expect(buildReminderStart(now, 18, false)).toEqual(new Date(2026, 11, 10, 18, 0, 0));
  });

  it('내일 시각이면 다음 날 정각이다', () => {
    expect(buildReminderStart(now, 7, true)).toEqual(new Date(2026, 11, 11, 7, 0, 0));
  });

  it('연말에도 날짜가 넘어간다', () => {
    expect(buildReminderStart(new Date(2026, 11, 31, 20, 0, 0), 1, true)).toEqual(new Date(2027, 0, 1, 1, 0, 0));
  });
});

describe('computeSendAt', () => {
  it('시작 30분 전을 돌려준다', () => {
    expect(computeSendAt(new Date(2026, 11, 10, 18, 0, 0), 30)).toEqual(new Date(2026, 11, 10, 17, 30, 0));
  });
});

describe('canScheduleReminder', () => {
  const now = new Date(2026, 11, 10, 17, 0, 0);

  it('최소 여유 이상 남았으면 예약할 수 있다', () => {
    expect(canScheduleReminder(new Date(2026, 11, 10, 17, 5, 0), now, 5)).toBe(true);
  });

  it('여유가 모자라면 예약할 수 없다', () => {
    expect(canScheduleReminder(new Date(2026, 11, 10, 17, 4, 59), now, 5)).toBe(false);
  });

  it('이미 지난 시각은 예약할 수 없다', () => {
    expect(canScheduleReminder(new Date(2026, 11, 10, 16, 0, 0), now, 5)).toBe(false);
  });
});

describe('formatReminderLabel', () => {
  it('발송 시각에서 시작 날짜를 거꾸로 구해 날짜와 시각을 보여준다', () => {
    const sendAt = new Date(2026, 11, 10, 17, 30, 0).toISOString();
    expect(formatReminderLabel(sendAt, 18, 30)).toBe('12월 10일 오후 6시');
  });

  it('자정 직후 시각은 다음 날 날짜로 보여준다', () => {
    const sendAt = new Date(2026, 11, 10, 23, 40, 0).toISOString();
    expect(formatReminderLabel(sendAt, 0, 30)).toBe('12월 11일 오전 12시');
  });
});
