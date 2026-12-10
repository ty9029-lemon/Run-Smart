import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import webpush from 'web-push';
import {
  buildPushPayload,
  DISPATCH_BATCH_SIZE,
  isAuthorizedDispatch,
  isExpiredSubscriptionError,
  planDispatch,
  PUSH_TTL_SECONDS,
  type DueReminder,
} from './_lib/pushCore.js';
import { logServerError } from './_lib/serverLog.js';

const STATUS_UNAUTHORIZED = 401;
const STATUS_SERVER_ERROR = 500;

const REMINDER_TABLE = 'reminders';
const SUBSCRIPTION_TABLE = 'push_subscriptions';

/** 예약 상태 (supabase/migrations/0005_push_reminders.sql의 status와 같다) */
const STATUS = { pending: 'pending', sending: 'sending', sent: 'sent', failed: 'failed', expired: 'expired' } as const;

/** 발송 대상 예약 한 건 (사용자·기기 정보 포함) */
interface DueRow extends DueReminder {
  user_id: string;
  endpoint: string;
}

/** 서버 설정 (환경변수) */
interface DispatchConfig {
  supabaseUrl: string;
  serviceRoleKey: string;
  vapidSubject: string;
  vapidPublicKey: string;
  vapidPrivateKey: string;
  secret: string;
}

/** JSON 응답을 만든다. 발송 결과는 캐시하지 않는다. */
function json(body: unknown, status = 200): Response {
  return Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } });
}

/** 환경변수에서 설정을 읽는다. 하나라도 없으면 null */
function readConfig(): DispatchConfig | null {
  const env = process.env;
  const supabaseUrl = env.SUPABASE_URL ?? env.VITE_SUPABASE_URL;
  const config = {
    supabaseUrl,
    serviceRoleKey: env.SUPABASE_SERVICE_ROLE_KEY,
    vapidSubject: env.VAPID_SUBJECT,
    vapidPublicKey: env.VAPID_PUBLIC_KEY,
    vapidPrivateKey: env.VAPID_PRIVATE_KEY,
    secret: env.PUSH_DISPATCH_SECRET,
  };
  return Object.values(config).every(Boolean) ? (config as DispatchConfig) : null;
}

/** 발송 시각이 지난 대기 예약을 시각순으로 가져온다. */
async function fetchDue(client: SupabaseClient, now: Date): Promise<DueRow[]> {
  const { data, error } = await client
    .from(REMINDER_TABLE)
    .select('id, user_id, endpoint, activity, hour, score, send_at')
    .eq('status', STATUS.pending)
    .lte('send_at', now.toISOString())
    .order('send_at', { ascending: true })
    .limit(DISPATCH_BATCH_SIZE);
  if (error) throw new Error(error.message);
  return data as DueRow[];
}

/** 예약 상태를 바꾼다. 조건(from)이 맞는 행만 바꾸고, 바뀐 행이 있으면 true */
async function transition(client: SupabaseClient, ids: string[], from: string, to: string): Promise<boolean> {
  if (ids.length === 0) return false;
  const { data, error } = await client.from(REMINDER_TABLE).update({ status: to }).in('id', ids).eq('status', from).select('id');
  if (error) throw new Error(error.message);
  return (data?.length ?? 0) > 0;
}

/** 기기 구독을 찾는다. 없으면 null */
async function findSubscription(client: SupabaseClient, row: DueRow): Promise<webpush.PushSubscription | null> {
  const { data } = await client
    .from(SUBSCRIPTION_TABLE)
    .select('p256dh_key, auth_key')
    .eq('user_id', row.user_id)
    .eq('endpoint', row.endpoint)
    .maybeSingle();
  if (!data) return null;
  return { endpoint: row.endpoint, keys: { p256dh: data.p256dh_key as string, auth: data.auth_key as string } };
}

/** 만료된 기기 구독을 지운다. (예약은 외래키로 함께 지워진다) */
async function deleteSubscription(client: SupabaseClient, row: DueRow): Promise<void> {
  await client.from(SUBSCRIPTION_TABLE).delete().eq('user_id', row.user_id).eq('endpoint', row.endpoint);
}

/** 예약 한 건을 보낸다. 다른 실행이 이미 가져갔으면 건너뛴다. 결과: sent | failed | skipped */
async function sendOne(client: SupabaseClient, row: DueRow): Promise<'sent' | 'failed' | 'skipped'> {
  // 먼저 sending으로 선점해 같은 예약이 두 번 나가지 않게 한다
  if (!(await transition(client, [row.id], STATUS.pending, STATUS.sending))) return 'skipped';
  const subscription = await findSubscription(client, row);
  if (!subscription) {
    await transition(client, [row.id], STATUS.sending, STATUS.failed);
    return 'failed';
  }
  try {
    await webpush.sendNotification(subscription, JSON.stringify(buildPushPayload(row)), { TTL: PUSH_TTL_SECONDS });
    await transition(client, [row.id], STATUS.sending, STATUS.sent);
    return 'sent';
  } catch (e) {
    logServerError('푸시 발송 실패', e);
    if (isExpiredSubscriptionError(e)) await deleteSubscription(client, row);
    else await transition(client, [row.id], STATUS.sending, STATUS.failed);
    return 'failed';
  }
}

/** POST /api/push-dispatch : 발송 시각이 된 알림 예약을 보낸다. (GitHub Actions가 주기적으로 호출) */
export async function POST(request: Request): Promise<Response> {
  const config = readConfig();
  if (!config) return json({ error: 'server_not_configured' }, STATUS_SERVER_ERROR);
  if (!isAuthorizedDispatch(request.headers.get('authorization'), config.secret)) {
    return json({ error: 'unauthorized' }, STATUS_UNAUTHORIZED);
  }
  try {
    webpush.setVapidDetails(config.vapidSubject, config.vapidPublicKey, config.vapidPrivateKey);
    const client = createClient(config.supabaseUrl, config.serviceRoleKey, { auth: { persistSession: false } });
    const { toSend, toExpire } = planDispatch(await fetchDue(client, new Date()), new Date());
    await transition(client, toExpire.map((r) => r.id), STATUS.pending, STATUS.expired);
    const results = await Promise.all(toSend.map((row) => sendOne(client, row)));
    const count = (kind: string) => results.filter((r) => r === kind).length;
    return json({ sent: count('sent'), failed: count('failed'), skipped: count('skipped'), expired: toExpire.length });
  } catch (e) {
    logServerError('푸시 발송 처리 실패', e);
    return json({ error: 'dispatch_failed' }, STATUS_SERVER_ERROR);
  }
}
