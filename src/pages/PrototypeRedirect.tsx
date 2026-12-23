import { useEffect, useRef } from 'react';
import { PROTOTYPE_URL, REDIRECT_TIMEOUT_MS } from '@/constants/prototype';
import { ANALYTICS_EVENTS, initAnalytics, trackEventBeforeLeave } from '@/lib/analytics';

/** 접속 이벤트를 보낸 뒤(또는 제한 시간이 지나면) Figma 프로토타입으로 이동한다. */
async function recordAndRedirect(): Promise<void> {
  initAnalytics();
  const timeout = new Promise((resolve) => setTimeout(resolve, REDIRECT_TIMEOUT_MS));
  await Promise.race([trackEventBeforeLeave(ANALYTICS_EVENTS.prototypeLinkOpened), timeout]);
  // replace: 뒤로 가기를 눌렀을 때 이 페이지로 돌아와 다시 이동하지 않게 한다
  window.location.replace(PROTOTYPE_URL);
}

/** Figma 프로토타입 접속 수를 세는 중간 페이지 */
export default function PrototypeRedirect() {
  // StrictMode에서 effect가 두 번 실행돼도 이벤트는 한 번만 보낸다
  const hasStarted = useRef(false);

  useEffect(() => {
    if (hasStarted.current) return;
    hasStarted.current = true;
    void recordAndRedirect();
  }, []);

  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-3 p-6 text-center">
      <p>프로토타입으로 이동하고 있어요.</p>
      <a className="underline" href={PROTOTYPE_URL}>
        이동하지 않으면 여기를 눌러주세요
      </a>
    </main>
  );
}
