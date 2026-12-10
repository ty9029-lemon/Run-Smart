import { PUSH_ENVIRONMENTS, type PushEnvironment } from '../constants/push';
import { detectInAppBrowser } from './inAppBrowser';

/** 환경 판별에 필요한 브라우저 정보 */
export interface PushEnvInput {
  userAgent: string;
  /** 터치 지점 수 (아이패드가 맥으로 위장할 때 구분용) */
  maxTouchPoints: number;
  /** 홈 화면에 추가해 독립 창으로 열렸는지 */
  isStandalone: boolean;
  hasServiceWorker: boolean;
  hasPushManager: boolean;
  hasNotification: boolean;
  /** Notification.permission 값 (Notification이 없으면 null) */
  permission: NotificationPermission | null;
}

/** 아이패드가 맥 Safari로 위장할 때 터치 지점이 이 값보다 많으면 아이패드로 본다 */
const IPAD_MIN_TOUCH_POINTS = 1;

/** iPhone·iPad(아이패드OS 포함)인지 판별한다. */
export function isIosDevice(userAgent: string, maxTouchPoints: number): boolean {
  if (/iPhone|iPad|iPod/i.test(userAgent)) return true;
  return /Macintosh/i.test(userAgent) && maxTouchPoints > IPAD_MIN_TOUCH_POINTS;
}

/**
 * 이 환경에서 푸시 알림을 어떻게 받을 수 있는지 판별한다.
 * 인앱 브라우저 → iPhone 미설치 → 미지원 → 권한 거부 → 사용 가능 순으로 본다.
 * @param input 브라우저 정보
 */
export function detectPushEnvironment(input: PushEnvInput): PushEnvironment {
  if (detectInAppBrowser(input.userAgent).isInAppBrowser) return PUSH_ENVIRONMENTS.inApp;
  const supported = input.hasServiceWorker && input.hasPushManager && input.hasNotification;
  if (!supported) {
    const needsInstall = isIosDevice(input.userAgent, input.maxTouchPoints) && !input.isStandalone;
    return needsInstall ? PUSH_ENVIRONMENTS.needsInstall : PUSH_ENVIRONMENTS.unsupported;
  }
  return input.permission === 'denied' ? PUSH_ENVIRONMENTS.denied : PUSH_ENVIRONMENTS.ready;
}

/** 현재 브라우저의 정보를 모은다. (브라우저 전용) */
export function readPushEnvInput(): PushEnvInput {
  const standaloneNavigator = navigator as Navigator & { standalone?: boolean };
  return {
    userAgent: navigator.userAgent,
    maxTouchPoints: navigator.maxTouchPoints,
    isStandalone:
      window.matchMedia('(display-mode: standalone)').matches || standaloneNavigator.standalone === true,
    hasServiceWorker: 'serviceWorker' in navigator,
    hasPushManager: 'PushManager' in window,
    hasNotification: 'Notification' in window,
    permission: 'Notification' in window ? Notification.permission : null,
  };
}
