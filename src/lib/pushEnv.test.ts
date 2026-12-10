import { describe, expect, it } from 'vitest';
import { PUSH_ENVIRONMENTS } from '../constants/push';
import { detectPushEnvironment, isIosDevice, type PushEnvInput } from './pushEnv';

const IPHONE_UA =
  'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1';
const ANDROID_UA =
  'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Mobile Safari/537.36';
const KAKAO_UA = `${ANDROID_UA} KAKAOTALK/10.0.0`;

/** 푸시를 모두 지원하는 기본 환경에서 일부만 바꿔 만든다. */
function env(overrides: Partial<PushEnvInput>): PushEnvInput {
  return {
    userAgent: ANDROID_UA,
    maxTouchPoints: 5,
    isStandalone: false,
    hasServiceWorker: true,
    hasPushManager: true,
    hasNotification: true,
    permission: 'default',
    ...overrides,
  };
}

describe('detectPushEnvironment', () => {
  it('안드로이드 크롬은 설치하지 않아도 바로 쓸 수 있다', () => {
    expect(detectPushEnvironment(env({}))).toBe(PUSH_ENVIRONMENTS.ready);
  });

  it('인앱 브라우저는 다른 조건보다 먼저 안내한다', () => {
    expect(detectPushEnvironment(env({ userAgent: KAKAO_UA }))).toBe(PUSH_ENVIRONMENTS.inApp);
  });

  it('아이폰 브라우저 탭(푸시 미지원)은 홈 화면 추가를 안내한다', () => {
    const input = env({ userAgent: IPHONE_UA, hasPushManager: false, hasNotification: false, permission: null });
    expect(detectPushEnvironment(input)).toBe(PUSH_ENVIRONMENTS.needsInstall);
  });

  it('홈 화면에 추가한 아이폰 앱은 바로 쓸 수 있다', () => {
    expect(detectPushEnvironment(env({ userAgent: IPHONE_UA, isStandalone: true }))).toBe(
      PUSH_ENVIRONMENTS.ready,
    );
  });

  it('푸시를 지원하지 않는 일반 브라우저는 미지원이다', () => {
    expect(detectPushEnvironment(env({ hasServiceWorker: false }))).toBe(PUSH_ENVIRONMENTS.unsupported);
  });

  it('권한이 거부되어 있으면 거부 상태다', () => {
    expect(detectPushEnvironment(env({ permission: 'denied' }))).toBe(PUSH_ENVIRONMENTS.denied);
  });

  it('이미 허용된 상태도 사용할 수 있다', () => {
    expect(detectPushEnvironment(env({ permission: 'granted' }))).toBe(PUSH_ENVIRONMENTS.ready);
  });
});

describe('isIosDevice', () => {
  it('아이폰·아이패드 UA를 알아본다', () => {
    expect(isIosDevice(IPHONE_UA, 5)).toBe(true);
  });

  it('맥으로 위장한 아이패드는 터치 지점으로 구분한다', () => {
    const macUa = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 Version/17.0 Safari/605.1.15';
    expect(isIosDevice(macUa, 5)).toBe(true);
    expect(isIosDevice(macUa, 0)).toBe(false);
  });

  it('안드로이드는 아니다', () => {
    expect(isIosDevice(ANDROID_UA, 5)).toBe(false);
  });
});
