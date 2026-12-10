import type { Activity } from '../types';
import { REMINDER_STATUS } from '../constants/push';
import { logger } from './logger';
import { ensureUserId, supabase } from './supabase';

const SUBSCRIPTION_TABLE = 'push_subscriptions';
const REMINDER_TABLE = 'reminders';

/** 새로 예약할 알림 */
export interface NewReminder {
  activity: Activity;
  /** 선택한 시각 (0~23) */
  hour: number;
  /** 알림을 보낼 시각 */
  sendAt: Date;
  /** 예약할 때 그 시각의 추천 점수 */
  score: number;
}

/** 예약된 알림 (화면 표시용) */
export interface PendingReminder {
  id: string;
  activity: Activity;
  hour: number;
  sendAt: string;
}

/** reminders 테이블 한 행 (필요한 열만) */
interface ReminderRow {
  id: string;
  activity: Activity;
  hour: number;
  send_at: string;
}

/**
 * 푸시 구독을 저장하고 알림을 예약한다. 같은 시각을 다시 예약해도 중복되지 않는다.
 * @returns 저장에 성공했는지
 */
export async function saveReminder(subscription: PushSubscriptionJSON, reminder: NewReminder): Promise<boolean> {
  const userId = await ensureUserId();
  const keys = subscription.keys;
  if (!supabase || !userId || !subscription.endpoint || !keys?.p256dh || !keys.auth) return false;

  const { error: subError } = await supabase.from(SUBSCRIPTION_TABLE).upsert({
    user_id: userId,
    endpoint: subscription.endpoint,
    p256dh_key: keys.p256dh,
    auth_key: keys.auth,
  });
  if (subError) {
    logger.warn('푸시 구독 저장 실패', subError);
    return false;
  }
  const { error } = await supabase.from(REMINDER_TABLE).upsert(
    {
      user_id: userId,
      endpoint: subscription.endpoint,
      activity: reminder.activity,
      hour: reminder.hour,
      send_at: reminder.sendAt.toISOString(),
      score: reminder.score,
      status: REMINDER_STATUS.pending,
    },
    { onConflict: 'user_id,endpoint,send_at', ignoreDuplicates: true },
  );
  if (error) logger.warn('알림 예약 저장 실패', error);
  return !error;
}

/** 아직 보내지 않은 내 알림 예약을 시각순으로 불러온다. 실패하면 빈 목록 */
export async function fetchPendingReminders(): Promise<PendingReminder[]> {
  const userId = await ensureUserId();
  if (!supabase || !userId) return [];
  const { data, error } = await supabase
    .from(REMINDER_TABLE)
    .select('id, activity, hour, send_at')
    .eq('status', REMINDER_STATUS.pending)
    .order('send_at', { ascending: true });
  if (error) {
    logger.warn('알림 예약 조회 실패', error);
    return [];
  }
  return (data as ReminderRow[]).map((r) => ({ id: r.id, activity: r.activity, hour: r.hour, sendAt: r.send_at }));
}

/** 알림 예약 하나를 취소한다. 실패하면 false */
export async function cancelReminder(id: string): Promise<boolean> {
  if (!supabase) return false;
  const { error } = await supabase.from(REMINDER_TABLE).delete().eq('id', id);
  if (error) logger.warn('알림 예약 취소 실패', error);
  return !error;
}
