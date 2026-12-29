import { useState } from 'react';
import { AlertCircle } from 'lucide-react';
import {
  buildMonthGrid,
  buildShiftsByDate,
  calcMonthlySalary,
  defaultSelectedDate,
  parseShiftDate,
  shiftMonth,
  toDateString,
  type SalaryResult,
} from '@rakushifu/core';
import { useMonthShifts } from '../hooks/useShifts';
import { readSalarySettings } from '../lib/salarySettings';
import { formatHours } from '../lib/shiftDisplay';
import { CalendarGrid } from '../components/CalendarGrid';
import { CalendarDayDetail, CALENDAR_DAY_DETAIL_HEADING_ID } from '../components/CalendarDayDetail';
import { MonthNav } from '../components/MonthNav';
import { DayOverlap } from '../components/DayOverlap';
import { Card, CardContent } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Alert, AlertDescription } from '../components/ui/alert';
import { Skeleton, SkeletonGroup } from '../components/ui/skeleton';

function MonthSummary({ total }: { total: SalaryResult }) {
  return (
    <dl className="tabular flex flex-wrap items-center justify-between gap-3 sm:gap-6 lg:justify-end">
      {[
        ['出勤', `${total.totalWorkDays}日`],
        ['勤務', formatHours(total.totalHours)],
        ['見込み給与', `${total.totalPay.toLocaleString('ja-JP')}円`],
      ].map(([label, value]) => (
        <div
          key={label}
          className="group flex flex-col gap-0.5 sm:flex-row sm:items-baseline sm:gap-2"
        >
          <dt className="text-muted-foreground text-xs sm:text-sm">{label}</dt>
          <dd className="text-sm font-medium sm:text-base group-last:font-semibold">{value}</dd>
        </div>
      ))}
    </dl>
  );
}

export function ShiftCalendar({ onSessionExpired }: { onSessionExpired: () => void }) {
  const [selectedDate, selectDate] = useState(() => toDateString(new Date()));
  const [settings] = useState(readSalarySettings);
  const selected = parseShiftDate(selectedDate);
  const year = selected.getFullYear();
  const month = selected.getMonth() + 1;
  const { schedules, loading, error, retry } = useMonthShifts(year, month, onSessionExpired);
  const byDate = buildShiftsByDate(schedules);
  const shifts = byDate.get(selectedDate) ?? [];
  const workShift = shifts.find((entry) => !entry.detail.isOff);

  function move(delta: number) {
    const next = shiftMonth(year, month, delta);
    selectDate(defaultSelectedDate(next.year, next.month, new Date()));
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <MonthNav
          year={year}
          month={month}
          onPrev={() => move(-1)}
          onNext={() => move(1)}
          onToday={() => selectDate(toDateString(new Date()))}
        />
        {loading ? (
          <SkeletonGroup label="月間集計を取得中">
            <Skeleton className="h-10 w-full sm:h-6 sm:w-96" />
          </SkeletonGroup>
        ) : (
          !error && <MonthSummary total={calcMonthlySalary(schedules, settings)} />
        )}
      </div>
      {error ? (
        <Alert variant="destructive">
          <AlertCircle aria-hidden="true" />
          <AlertDescription className="gap-3">
            <p>{error}</p>
            <Button variant="outline" size="sm" className="text-foreground" onClick={retry}>
              再試行
            </Button>
          </AlertDescription>
        </Alert>
      ) : (
        <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_21rem] xl:grid-cols-[minmax(0,1fr)_23rem]">
          <Card className="overflow-hidden" aria-busy={loading}>
            <CardContent padding="none">
              {loading ? (
                <SkeletonGroup label="カレンダーを取得中" className="grid grid-cols-7 gap-px">
                  <Skeleton className="col-span-7 h-9 rounded-none sm:h-11" />
                  {buildMonthGrid(year, month)
                    .flat()
                    .map((_, i) => (
                      <Skeleton key={i} className="h-16 rounded-none sm:h-24 xl:h-[6.75rem]" />
                    ))}
                </SkeletonGroup>
              ) : (
                <CalendarGrid
                  year={year}
                  month={month}
                  shiftsByDate={byDate}
                  selectedDate={selectedDate}
                  todayDate={toDateString(new Date())}
                  onSelectDate={selectDate}
                />
              )}
            </CardContent>
          </Card>
          <section aria-labelledby={CALENDAR_DAY_DETAIL_HEADING_ID}>
            <Card>
              <CardContent>
                <CalendarDayDetail
                  date={selectedDate}
                  shifts={shifts}
                  loading={loading}
                  settings={settings}
                />
                <DayOverlap
                  date={selectedDate}
                  storeId={workShift?.schedule.attending_store_id ?? null}
                  onSessionExpired={onSessionExpired}
                />
              </CardContent>
            </Card>
          </section>
        </div>
      )}
    </div>
  );
}
