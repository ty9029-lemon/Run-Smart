import { describe, expect, it } from 'vitest';
import {
  buildPushPayload,
  formatHourLabelKo,
  isAuthorizedDispatch,
  isExpiredSubscriptionError,
  planDispatch,
  type DueReminder,
} from './pushCore.js';

/** 시험용 예약을 만든다. */
function reminder(id: string, sendAt: string): DueReminder {
  return { id, activity: 'running', hour: 18, score: 79, send_at: sendAt };
}

describe('formatHourLabelKo', () => {
  it('오전·오후와 12시간제로 표기한다', () => {
    expect(formatHourLabelKo(7)).toBe('오전 7시');
    expect(formatHourLabelKo(18)).toBe('오후 6시');
  });

  it('자정과 정오는 12시로 표기한다', () => {
    expect(formatHourLabelKo(0)).toBe('오전 12시');
    expect(formatHourLabelKo(12)).toBe('오후 12시');
  });
});

describe('buildPushPayload', () => {
  const payload = buildPushPayload({ activity: 'running', hour: 18, score: 79 });

  it('시각과 활동 이름이 제목에 들어간다', () => {
    expect(payload.title).toBe('오후 6시 러닝 시간이 다가와요');
  });

  it('점수와 최신 날씨 확인 안내가 본문에 들어간다', () => {
    expect(payload.body).toContain('79점');
    expect(payload.body).toContain('최신 날씨');
  });

  it('알림을 누르면 해당 시각이 선택되는 주소로 연다', () => {
    expect(payload.url).toBe('/?hour=18&source=push');
  });

  it('알 수 없는 활동은 일반 표현으로 쓴다', () => {
    expect(buildPushPayload({ activity: 'x', hour: 7, score: 70 }).title).toBe('오전 7시 활동 시간이 다가와요');
  });
});

describe('planDispatch', () => {
  const now = new Date('2026-12-10T08:00:00Z');

  it('발송 시각이 막 지난 예약은 보낸다', () => {
    const plan = planDispatch([reminder('a', '2026-12-10T07:50:00Z')], now);
    expect(plan.toSend.map((r) => r.id)).toEqual(['a']);
    expect(plan.toExpire).toEqual([]);
  });

  it('2시간을 넘게 지난 예약은 만료한다', () => {
    const plan = planDispatch([reminder('old', '2026-12-10T05:59:00Z')], now);
    expect(plan.toSend).toEqual([]);
    expect(plan.toExpire.map((r) => r.id)).toEqual(['old']);
  });

  it('정확히 2시간 지난 예약은 아직 보낸다', () => {
    const plan = planDispatch([reminder('edge', '2026-12-10T06:00:00Z')], now);
    expect(plan.toSend.map((r) => r.id)).toEqual(['edge']);
  });
});

describe('isExpiredSubscriptionError', () => {
  it('404와 410은 만료된 구독이다', () => {
    expect(isExpiredSubscriptionError({ statusCode: 410 })).toBe(true);
    expect(isExpiredSubscriptionError({ statusCode: 404 })).toBe(true);
  });

  it('그 밖의 오류는 구독을 지우지 않는다', () => {
    expect(isExpiredSubscriptionError({ statusCode: 500 })).toBe(false);
    expect(isExpiredSubscriptionError(new Error('timeout'))).toBe(false);
    expect(isExpiredSubscriptionError(null)).toBe(false);
  });
});

describe('isAuthorizedDispatch', () => {
  it('비밀값이 맞으면 허용한다', () => {
    expect(isAuthorizedDispatch('Bearer s3cret', 's3cret')).toBe(true);
  });

  it('비밀값이 틀리거나 헤더가 없으면 거부한다', () => {
    expect(isAuthorizedDispatch('Bearer nope', 's3cret')).toBe(false);
    expect(isAuthorizedDispatch(null, 's3cret')).toBe(false);
  });

  it('서버에 비밀값이 없으면 어떤 요청도 거부한다', () => {
    expect(isAuthorizedDispatch('Bearer undefined', undefined)).toBe(false);
    expect(isAuthorizedDispatch('Bearer ', '')).toBe(false);
  });
});
