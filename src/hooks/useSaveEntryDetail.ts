import { ANALYTICS_EVENTS, trackEvent } from '../lib/analytics';
import { useHistoryStore } from '../store/historyStore';
import type { FeedbackDetail, HistoryEntry } from '../types';

/**
 * 기록의 거리·실제 복장을 저장하는 함수를 돌려준다. (⋮ 메뉴와 거리 안내 배너가 함께 쓴다)
 * @param entry 수정할 기록
 * @param onSaved 저장한 뒤 실행할 콜백 (예: 시트 닫기)
 */
export function useSaveEntryDetail(entry: HistoryEntry, onSaved: () => void) {
  const updateEntryDetail = useHistoryStore((s) => s.updateEntryDetail);

  return (detail: FeedbackDetail) => {
    updateEntryDetail(entry.id, detail);
    trackEvent(ANALYTICS_EVENTS.historyEntryEdited, {
      activity: entry.activity,
      hasDistance: detail.distanceKm !== undefined,
      hasActualOutfit: detail.actualOutfit !== undefined,
    });
    onSaved();
  };
}
