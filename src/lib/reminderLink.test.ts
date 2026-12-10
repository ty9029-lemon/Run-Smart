import { describe, expect, it } from 'vitest';
import { isOpenedFromPush, parseReminderHour, stripReminderParams } from './reminderLink';

describe('parseReminderHour', () => {
  it('hour 쿼리를 읽는다', () => {
    expect(parseReminderHour('?hour=18&source=push')).toBe(18);
    expect(parseReminderHour('?hour=0')).toBe(0);
  });

  it('없거나 올바르지 않으면 null이다', () => {
    expect(parseReminderHour('')).toBeNull();
    expect(parseReminderHour('?hour=24')).toBeNull();
    expect(parseReminderHour('?hour=-1')).toBeNull();
    expect(parseReminderHour('?hour=abc')).toBeNull();
    expect(parseReminderHour('?hour=7.5')).toBeNull();
  });
});

describe('isOpenedFromPush', () => {
  it('source=push일 때만 true다', () => {
    expect(isOpenedFromPush('?hour=18&source=push')).toBe(true);
    expect(isOpenedFromPush('?source=email')).toBe(false);
    expect(isOpenedFromPush('')).toBe(false);
  });
});

describe('stripReminderParams', () => {
  it('알림용 쿼리만 지우고 다른 쿼리는 남긴다', () => {
    expect(stripReminderParams('?pid=P01&hour=18&source=push')).toBe('?pid=P01');
  });

  it('남는 쿼리가 없으면 빈 문자열이다', () => {
    expect(stripReminderParams('?hour=18&source=push')).toBe('');
  });
});
