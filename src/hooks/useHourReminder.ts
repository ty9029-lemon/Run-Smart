import { useCallback, useState } from 'react';
import { CTA_IDS } from '../constants/analytics';
import {
  PUSH_ENVIRONMENTS,
  REMINDER_LEAD_MINUTES,
  REMINDER_MIN_LEAD_MINUTES,
  REMINDER_RESULTS,
  type PushEnvironment,
  type ReminderResult,
} from '../constants/push';
import { ANALYTICS_EVENTS, trackEvent } from '../lib/analytics';
import { subscribeToPush } from '../lib/pushClient';
import { detectPushEnvironment, readPushEnvInput } from '../lib/pushEnv';
import { saveReminder } from '../lib/pushRepo';
import { buildReminderStart, canScheduleReminder, computeSendAt } from '../lib/reminderTime';
import type { Activity } from '../types';

/** 알림을 예약할 시각 정보 */
export interface ReminderRequest {
  activity: Activity;
  /** 선택한 시각 (0~23) */
  hour: number;
  isTomorrow: boolean;
  /** 그 시각의 추천 점수 */
  score: number;
  now: Date;
}

/** 진행 상태: 시도 전(null), 처리 중, 또는 시도 결과 */
export type ReminderStatus = 'working' | ReminderResult | null;

/** 환경 판별 결과를 사용자에게 보여줄 시도 결과로 바꾼다. 바로 쓸 수 있으면 null */
function environmentToResult(env: PushEnvironment): ReminderResult | null {
  switch (env) {
    case PUSH_ENVIRONMENTS.needsInstall:
      return REMINDER_RESULTS.needsInstall;
    case PUSH_ENVIRONMENTS.inApp:
      return REMINDER_RESULTS.inApp;
    case PUSH_ENVIRONMENTS.denied:
      return REMINDER_RESULTS.denied;
    case PUSH_ENVIRONMENTS.unsupported:
      return REMINDER_RESULTS.unsupported;
    default:
      return null;
  }
}

/** 권한을 받고 구독해 알림을 예약한다. */
async function schedule(request: ReminderRequest, sendAt: Date): Promise<ReminderResult> {
  const outcome = await subscribeToPush();
  trackEvent(ANALYTICS_EVENTS.pushPermissionResult, {
    result: outcome.ok ? 'granted' : outcome.reason,
  });
  if (!outcome.ok) {
    return outcome.reason === 'denied' ? REMINDER_RESULTS.denied : REMINDER_RESULTS.failed;
  }
  const saved = await saveReminder(outcome.subscription, {
    activity: request.activity,
    hour: request.hour,
    sendAt,
    score: request.score,
  });
  if (!saved) return REMINDER_RESULTS.failed;
  trackEvent(ANALYTICS_EVENTS.reminderScheduled, {
    activity: request.activity,
    hour: request.hour,
    score: request.score,
    isTomorrow: request.isTomorrow,
    leadMinutes: REMINDER_LEAD_MINUTES,
  });
  return REMINDER_RESULTS.scheduled;
}

/**
 * 선택한 시각의 알림을 예약하는 훅.
 * 결과는 시각별로 기억해, 다른 시각을 고르면 버튼이 다시 보이게 한다.
 */
export function useHourReminder() {
  const [attempt, setAttempt] = useState<{ hour: number; status: ReminderStatus } | null>(null);

  /** 알림 예약을 시도한다. (버튼을 누른 직후에 불러야 iOS가 권한 요청을 허용한다) */
  const requestReminder = useCallback(async (request: ReminderRequest) => {
    const setStatus = (status: ReminderStatus) => setAttempt({ hour: request.hour, status });
    trackEvent(ANALYTICS_EVENTS.ctaClicked, {
      cta: CTA_IDS.hourReminder,
      activity: request.activity,
      hour: request.hour,
      score: request.score,
      isTomorrow: request.isTomorrow,
    });
    const envResult = environmentToResult(detectPushEnvironment(readPushEnvInput()));
    if (envResult) {
      trackEvent(ANALYTICS_EVENTS.pushPermissionResult, { result: envResult });
      return setStatus(envResult);
    }
    const sendAt = computeSendAt(buildReminderStart(request.now, request.hour, request.isTomorrow), REMINDER_LEAD_MINUTES);
    if (!canScheduleReminder(sendAt, request.now, REMINDER_MIN_LEAD_MINUTES)) {
      return setStatus(REMINDER_RESULTS.tooSoon);
    }
    setStatus('working');
    setStatus(await schedule(request, sendAt));
  }, []);

  /** 선택한 시각에 대한 현재 상태 (다른 시각의 결과는 보이지 않는다) */
  const statusFor = (hour: number | null): ReminderStatus =>
    attempt !== null && attempt.hour === hour ? attempt.status : null;

  return { requestReminder, statusFor };
}
