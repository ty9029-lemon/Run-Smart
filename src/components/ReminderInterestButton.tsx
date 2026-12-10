import { BellRing } from 'lucide-react';
import { useRef } from 'react';
import { Button } from '@/components/ui/button';
import { ACTIVITY_SCREENS, SECTION_IDS } from '../constants/analytics';
import { REMINDER_RESULTS } from '../constants/push';
import { REMINDER_MESSAGES } from '../constants/messages';
import type { ReminderStatus } from '../hooks/useHourReminder';
import { useSectionViewed } from '../hooks/useSectionViewed';
import type { Activity } from '../types';

interface ReminderInterestButtonProps {
  /** 선택한 시각 라벨 (예: "오후 6시", "내일 오전 7시") */
  hourLabel: string;
  /** 이 시각의 알림 예약 진행 상태 (시도 전이면 null) */
  status: ReminderStatus;
  /** 버튼을 눌렀을 때 */
  onRequest: () => void;
  /** 현재 선택한 활동 (노출 이벤트 속성) */
  activity: Activity;
}

/** 안내 문구가 필요한 시도 결과별 문구. 예약 성공은 별도로 그린다 */
function messageFor(status: ReminderStatus, hourLabel: string): string | null {
  switch (status) {
    case 'working':
      return REMINDER_MESSAGES.working;
    case REMINDER_RESULTS.tooSoon:
      return REMINDER_MESSAGES.tooSoon;
    case REMINDER_RESULTS.needsInstall:
      return REMINDER_MESSAGES.needsInstall;
    case REMINDER_RESULTS.inApp:
      return REMINDER_MESSAGES.inApp;
    case REMINDER_RESULTS.denied:
      return REMINDER_MESSAGES.denied;
    case REMINDER_RESULTS.unsupported:
      return REMINDER_MESSAGES.unsupported;
    case REMINDER_RESULTS.failed:
      return REMINDER_MESSAGES.failed;
    default:
      return status === REMINDER_RESULTS.scheduled ? REMINDER_MESSAGES.scheduled(hourLabel) : null;
  }
}

/**
 * 선택한 시간대의 러닝 알림을 예약하는 버튼.
 * 예약에 성공하면 버튼 대신 안내 문구를 보여주고, 실패하면 이유를 알리고 버튼을 그대로 둔다.
 */
export default function ReminderInterestButton({ hourLabel, status, onRequest, activity }: ReminderInterestButtonProps) {
  if (status === REMINDER_RESULTS.scheduled) {
    return (
      <p role="status" className="rounded-[12px] bg-card p-3 text-sm text-muted-foreground">
        {messageFor(status, hourLabel)}
      </p>
    );
  }
  const message = messageFor(status, hourLabel);
  return (
    <RequestButton hourLabel={hourLabel} onRequest={onRequest} activity={activity} isWorking={status === 'working'}>
      {message && (
        <p role="status" className="rounded-[12px] bg-card p-3 text-sm text-muted-foreground">
          {message}
        </p>
      )}
    </RequestButton>
  );
}

/** 알림 받기 버튼. 일정 비율·시간 이상 보이면 노출 이벤트를 한 번 보낸다. (클릭률의 분모) */
function RequestButton({
  hourLabel,
  onRequest,
  activity,
  isWorking,
  children,
}: Pick<ReminderInterestButtonProps, 'hourLabel' | 'onRequest' | 'activity'> & {
  isWorking: boolean;
  children: React.ReactNode;
}) {
  // Button은 ref를 전달하지 않으므로(React 18) 감싼 div로 노출을 관찰한다
  const wrapperRef = useRef<HTMLDivElement>(null);
  useSectionViewed(wrapperRef, SECTION_IDS.hourReminder, {
    screen: ACTIVITY_SCREENS.home,
    activity,
  });
  return (
    <div className="space-y-2">
      {children}
      <div ref={wrapperRef}>
        <Button type="button" variant="outline" size="lg" className="w-full" disabled={isWorking} onClick={onRequest}>
          <BellRing aria-hidden="true" />
          {REMINDER_MESSAGES.button(hourLabel)}
        </Button>
      </div>
    </div>
  );
}
