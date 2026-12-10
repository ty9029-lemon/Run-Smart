import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { getActivityMeta } from '../constants/activities';
import { REMINDER_LEAD_MINUTES } from '../constants/push';
import { cancelReminder, fetchPendingReminders, type PendingReminder } from '../lib/pushRepo';
import { formatReminderLabel } from '../lib/reminderTime';

/** 설정 화면의 "예약된 알림" 목록. 예약이 없으면 아무것도 그리지 않는다. */
export default function ReminderList() {
  const [items, setItems] = useState<PendingReminder[]>([]);

  useEffect(() => {
    let isActive = true;
    void fetchPendingReminders().then((reminders) => {
      if (isActive) setItems(reminders);
    });
    return () => {
      isActive = false;
    };
  }, []);

  /** 예약을 취소하고 성공하면 목록에서 뺀다. */
  const handleCancel = async (id: string) => {
    if (await cancelReminder(id)) setItems((prev) => prev.filter((item) => item.id !== id));
  };

  if (items.length === 0) return null;
  return (
    <section className="rounded-panel bg-card p-6">
      <h2 className="mb-3 text-base font-bold">예약된 알림</h2>
      <ul className="space-y-2">
        {items.map((item) => (
          <li key={item.id} className="flex items-center justify-between gap-3">
            <span className="text-sm">
              {formatReminderLabel(item.sendAt, item.hour, REMINDER_LEAD_MINUTES)} {getActivityMeta(item.activity).label}
            </span>
            <Button type="button" variant="outline" size="sm" onClick={() => void handleCancel(item.id)}>
              취소
            </Button>
          </li>
        ))}
      </ul>
    </section>
  );
}
