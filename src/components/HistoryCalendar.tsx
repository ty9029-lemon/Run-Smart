import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { getActivityMeta } from '../constants/activities';
import {
  buildMonthGrid,
  dayKey,
  isMonthInRange,
  shiftMonth,
  type YearMonth,
} from '../lib/historyCalendar';
import type { HistoryEntry } from '../types';

/** 요일 머리글 (일요일 시작) */
const WEEKDAY_LABELS = ['일', '월', '화', '수', '목', '금', '토'];

interface HistoryCalendarProps {
  /** 보고 있는 달 */
  viewMonth: YearMonth;
  /** 선택한 날 */
  selected: Date;
  /** 오늘 */
  today: Date;
  /** 날짜별 기록 (dayKey 기준) */
  entriesByDay: Map<string, HistoryEntry[]>;
  onSelect: (date: Date) => void;
  onChangeMonth: (month: YearMonth) => void;
}

/** 셀 접근성 라벨 (예: 10월 7일, 활동 1건) */
function buildCellLabel(date: Date, entries: HistoryEntry[]): string {
  const dateText = `${date.getMonth() + 1}월 ${date.getDate()}일`;
  if (entries.length === 0) return `${dateText}, 기록 없음`;
  return `${dateText}, 활동 ${entries.length}건`;
}

/** 날짜 아래에 그리는 활동 점의 최대 개수 (칸이 좁아 3개까지만 보여준다) */
const MAX_CALENDAR_DOTS = 3;

/** 날짜 아래 활동 점: 기록 수만큼(최대 3개) 각 활동의 색으로 작게 표시한다. 기록이 없으면 그리지 않는다. */
function DayDot({ entries }: { entries: HistoryEntry[] }) {
  if (entries.length === 0) return null;
  return (
    <span aria-hidden="true" className="flex gap-0.5">
      {entries.slice(0, MAX_CALENDAR_DOTS).map((entry) => (
        <span
          key={entry.id}
          className={`size-2 rounded-full ${getActivityMeta(entry.activity).calendarDot}`}
        />
      ))}
    </span>
  );
}

interface DayCellProps {
  date: Date;
  entries: HistoryEntry[];
  isToday: boolean;
  isSelected: boolean;
  isFuture: boolean;
  onSelect: (date: Date) => void;
}

/** 날짜 숫자 스타일: 선택한 날은 반전색 원 배경(오늘이면 라임 원 배경), 오늘은 강조색 숫자 */
function getNumberStyle(isToday: boolean, isSelected: boolean): string {
  if (isSelected && isToday) return 'bg-primary font-bold text-primary-foreground';
  if (isSelected) return 'bg-foreground font-bold text-background';
  if (isToday) return 'font-bold text-highlight';
  return 'text-foreground';
}

/** 달력의 하루 칸: 날짜 숫자와 그날의 활동 점 */
function DayCell({ date, entries, isToday, isSelected, isFuture, onSelect }: DayCellProps) {
  return (
    <button
      type="button"
      disabled={isFuture}
      aria-pressed={isSelected}
      aria-label={buildCellLabel(date, entries)}
      onClick={() => onSelect(date)}
      className="flex min-h-14 w-full flex-col items-center gap-1 rounded-xl p-1 text-base disabled:opacity-30"
    >
      <span
        className={`flex size-8 items-center justify-center rounded-full ${getNumberStyle(isToday, isSelected)}`}
      >
        {date.getDate()}
      </span>
      <DayDot entries={entries} />
    </button>
  );
}

/** 달력 머리글: 연·월과 이전/다음 달 이동 버튼 */
function MonthHeader({
  viewMonth,
  today,
  onChangeMonth,
}: Pick<HistoryCalendarProps, 'viewMonth' | 'today' | 'onChangeMonth'>) {
  const prev = shiftMonth(viewMonth, -1);
  const next = shiftMonth(viewMonth, 1);
  return (
    <div className="flex items-center justify-between">
      <Button
        variant="ghost"
        size="icon"
        aria-label="이전 달"
        disabled={!isMonthInRange(prev, today)}
        onClick={() => onChangeMonth(prev)}
      >
        <ChevronLeft />
      </Button>
      <h2 className="text-subheading-sm font-bold">
        {viewMonth.year}년 {viewMonth.month + 1}월
      </h2>
      <Button
        variant="ghost"
        size="icon"
        aria-label="다음 달"
        disabled={!isMonthInRange(next, today)}
        onClick={() => onChangeMonth(next)}
      >
        <ChevronRight />
      </Button>
    </div>
  );
}

/** 월 단위 활동 기록 달력 */
export default function HistoryCalendar({
  viewMonth,
  selected,
  today,
  entriesByDay,
  onSelect,
  onChangeMonth,
}: HistoryCalendarProps) {
  const weeks = buildMonthGrid(viewMonth.year, viewMonth.month);
  return (
    <section className="space-y-3 rounded-panel bg-card p-4">
      <MonthHeader viewMonth={viewMonth} today={today} onChangeMonth={onChangeMonth} />
      <div className="grid grid-cols-7 text-center text-sm text-muted-foreground">
        {WEEKDAY_LABELS.map((label) => (
          <span key={label}>{label}</span>
        ))}
      </div>
      <div className="grid grid-cols-7 gap-y-1">
        {weeks.flat().map((date, index) =>
          date ? (
            <DayCell
              key={dayKey(date)}
              date={date}
              entries={entriesByDay.get(dayKey(date)) ?? []}
              isToday={dayKey(date) === dayKey(today)}
              isSelected={dayKey(date) === dayKey(selected)}
              isFuture={date.getTime() > today.getTime() && dayKey(date) !== dayKey(today)}
              onSelect={onSelect}
            />
          ) : (
            <span key={`blank-${index}`} aria-hidden="true" />
          ),
        )}
      </div>
    </section>
  );
}
