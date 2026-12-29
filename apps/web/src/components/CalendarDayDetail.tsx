import { CalendarOff, Moon, StickyNote } from 'lucide-react';
import {
  calcMonthlySalary,
  parseShiftDate,
  WEEKDAY_LABELS,
  type CalendarShift,
  type SalarySettings,
} from '@rakushifu/core';
import { formatEnd, formatHours } from '../lib/shiftDisplay';
import { Separator } from './ui/separator';
import { Skeleton, SkeletonGroup } from './ui/skeleton';

interface CalendarDayDetailProps {
  date: string;
  shifts: CalendarShift[];
  loading: boolean;
  settings: SalarySettings;
}

export const CALENDAR_DAY_DETAIL_HEADING_ID = 'calendar-day-detail-heading';

export function CalendarDayDetail({ date, shifts, loading, settings }: CalendarDayDetailProps) {
  const day = parseShiftDate(date);
  return (
    <div className="tabular space-y-4" aria-live="polite" aria-busy={loading}>
      <h3 id={CALENDAR_DAY_DETAIL_HEADING_ID} className="text-base font-semibold">
        {day.getMonth() + 1}月{day.getDate()}日（{WEEKDAY_LABELS[day.getDay()]}）
      </h3>
      {loading ? (
        <SkeletonGroup label="シフトデータを取得中" className="space-y-4">
          <Skeleton className="h-9 w-3/4" />
          <Skeleton className="h-4 w-1/2" />
          <Skeleton className="h-32 w-full" />
        </SkeletonGroup>
      ) : shifts.length === 0 ? (
        <p className="text-muted-foreground flex min-h-32 flex-col items-center justify-center gap-2 text-sm">
          <CalendarOff className="size-6" aria-hidden="true" />
          この日のシフトはありません
        </p>
      ) : (
        shifts.map(({ schedule, detail }, index) => {
          const memo = schedule.memo_text?.trim();
          return (
            <div key={`${schedule.id}-${index}`} className="space-y-4">
              {index > 0 && <Separator />}
              {detail.isOff ? (
                <p className="text-muted-foreground flex items-center gap-2">
                  <Moon className="size-4" aria-hidden="true" />
                  休み
                </p>
              ) : (
                <>
                  <div className="space-y-2">
                    <p className="text-2xl font-semibold tracking-tight sm:text-3xl">
                      {detail.startTime}
                      <span className="font-normal">〜</span>
                      {formatEnd(detail)}
                    </p>
                    {schedule.attending_store_id > 0 && (
                      <p className="text-muted-foreground text-sm">
                        勤務店舗 ID {schedule.attending_store_id}
                      </p>
                    )}
                  </div>
                  <Separator />
                  <dl className="grid grid-cols-[auto_minmax(0,1fr)] items-baseline gap-x-3 gap-y-2 text-sm [&_dd]:text-right">
                    <dt>勤務時間</dt>
                    <dd className="font-semibold">{formatHours(detail.totalHours)}</dd>
                    <dt className="text-muted-foreground pl-3">通常</dt>
                    <dd className="text-muted-foreground">{formatHours(detail.normalHours)}</dd>
                    <dt className="text-muted-foreground pl-3">
                      深夜{detail.lateNightHours > 0 && '（×1.25）'}
                    </dt>
                    <dd className="text-muted-foreground">
                      {detail.lateNightHours ? formatHours(detail.lateNightHours) : 'なし'}
                    </dd>
                    <dt className="pt-1">見込み給与</dt>
                    <dd className="text-base font-semibold wrap-anywhere">
                      {calcMonthlySalary([schedule], settings).totalPay.toLocaleString('ja-JP')}円
                    </dd>
                  </dl>
                </>
              )}
              {memo && (
                <p className="text-muted-foreground flex items-start gap-2 text-sm whitespace-pre-wrap wrap-anywhere">
                  <StickyNote className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                  {memo}
                </p>
              )}
            </div>
          );
        })
      )}
    </div>
  );
}
