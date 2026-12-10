/** 서비스 워커 파일 경로 (public/sw.js) */
export const SERVICE_WORKER_PATH = '/sw.js';

/** 선택한 시각 몇 분 전에 알림을 보낼지 */
export const REMINDER_LEAD_MINUTES = 30;

/** 알림 예약을 받을 수 있는 최소 여유(분). 발송 시각이 이보다 가까우면 예약하지 않는다 */
export const REMINDER_MIN_LEAD_MINUTES = 5;

/** 알림을 눌러 앱을 열 때 선택할 시각을 전달하는 URL 쿼리 이름 (예: /?hour=18) */
export const REMINDER_HOUR_PARAM = 'hour';

/** 알림을 눌러 열었다는 표시용 URL 쿼리 이름과 값 */
export const REMINDER_SOURCE_PARAM = 'source';
export const REMINDER_SOURCE_PUSH = 'push';

/** 알림 예약 상태 (서버 reminders.status와 같은 값) */
export const REMINDER_STATUS = {
  pending: 'pending',
  sent: 'sent',
} as const;

/** 푸시 알림을 쓸 수 있는 환경 구분 */
export const PUSH_ENVIRONMENTS = {
  /** 바로 권한을 요청할 수 있음 */
  ready: 'ready',
  /** iPhone 브라우저 탭: 홈 화면에 추가해야 함 */
  needsInstall: 'needs_install',
  /** SNS·메신저 앱 안의 브라우저 */
  inApp: 'in_app',
  /** 알림 권한이 꺼져 있음 */
  denied: 'denied',
  /** 이 브라우저는 푸시를 지원하지 않음 */
  unsupported: 'unsupported',
} as const;

export type PushEnvironment = (typeof PUSH_ENVIRONMENTS)[keyof typeof PUSH_ENVIRONMENTS];

/** 알림 예약 시도 결과 */
export const REMINDER_RESULTS = {
  scheduled: 'scheduled',
  tooSoon: 'too_soon',
  needsInstall: 'needs_install',
  inApp: 'in_app',
  denied: 'denied',
  unsupported: 'unsupported',
  failed: 'failed',
} as const;

export type ReminderResult = (typeof REMINDER_RESULTS)[keyof typeof REMINDER_RESULTS];
