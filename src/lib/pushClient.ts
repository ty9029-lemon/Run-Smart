import { SERVICE_WORKER_PATH } from '../constants/push';
import { logger } from './logger';
import { urlBase64ToUint8Array } from './pushKeys';

const VAPID_PUBLIC_KEY = import.meta.env.VITE_VAPID_PUBLIC_KEY as string | undefined;

/** 푸시 구독 시도 결과 */
export type SubscribeOutcome =
  | { ok: true; subscription: PushSubscriptionJSON }
  | { ok: false; reason: 'denied' | 'failed' };

/**
 * 알림 권한을 요청하고 이 기기의 푸시 구독을 만든다. (사용자가 버튼을 누른 직후에 불러야 한다)
 * iOS는 권한 요청이 클릭 직후여야 해서, 비동기 작업(서비스 워커 등록)보다 먼저 요청한다.
 */
export async function subscribeToPush(): Promise<SubscribeOutcome> {
  if (!VAPID_PUBLIC_KEY) {
    logger.warn('VAPID 공개키(VITE_VAPID_PUBLIC_KEY)가 없어 푸시를 구독할 수 없다');
    return { ok: false, reason: 'failed' };
  }
  try {
    const permission = await Notification.requestPermission();
    if (permission !== 'granted') return { ok: false, reason: 'denied' };
    await navigator.serviceWorker.register(SERVICE_WORKER_PATH);
    const registration = await navigator.serviceWorker.ready;
    const subscription =
      (await registration.pushManager.getSubscription()) ??
      (await registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(VAPID_PUBLIC_KEY),
      }));
    return { ok: true, subscription: subscription.toJSON() };
  } catch (error) {
    logger.warn('푸시 구독 실패', error);
    return { ok: false, reason: 'failed' };
  }
}
