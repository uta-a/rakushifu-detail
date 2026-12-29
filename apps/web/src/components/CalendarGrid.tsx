import { buildMonthGrid, getDayMark, WEEKDAY_LABELS, type CalendarShift } from '@rakushifu/core';
import { cn } from '../lib/cn';
import { formatEnd } from '../lib/shiftDisplay';

interface CalendarGridProps {
  year: number;
  month: number;
  shiftsByDate: Map<string, CalendarShift[]>;
  selectedDate: string;
  todayDate: string;
  onSelectDate: (date: string) => void;
}

function weekend(day: number) {
  if (day === 0) return 'text-sunday';
  if (day === 6) return 'text-saturday';
}

export function CalendarGrid({
  year,
  month,
  shiftsByDate,
  selectedDate,
  todayDate,
  onSelectDate,
}: CalendarGridProps) {
  return (
    <table className="tabular w-full table-fixed border-collapse">
      <caption className="sr-only">
        {year}年{month}月のシフトカレンダー
      </caption>
      <thead className="bg-muted/50 text-muted-foreground">
        <tr>
          {WEEKDAY_LABELS.map((label, weekday) => (
            <th
              key={label}
              scope="col"
              className={cn(
                'h-9 text-xs font-medium sm:h-11 sm:pl-3 sm:text-left sm:text-sm xl:pl-4',
                weekend(weekday)
              )}
            >
              {label}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {buildMonthGrid(year, month).map((week, i) => (
          <tr key={i} className="divide-x border-t">
            {week.map(({ date, day }, weekday) => {
              if (!date) return <td key={weekday} className="bg-muted/30 p-0" />;
              const shifts = shiftsByDate.get(date);
              const work = shifts?.filter(({ detail }) => !detail.isOff) ?? [];
              const first = work[0]?.detail;
              const selected = date === selectedDate;
              const today = date === todayDate;
              const label = first
                ? work.map(({ detail }) => `${detail.startTime}〜${formatEnd(detail)}`).join('、')
                : getDayMark(shifts) === 'off'
                  ? '休み'
                  : 'シフトなし';
              return (
                <td key={weekday} className="p-0 align-top">
                  <button
                    type="button"
                    onClick={() => onSelectDate(date)}
                    aria-label={`${year}年${month}月${day}日 ${WEEKDAY_LABELS[weekday]}曜日 ${label}`}
                    aria-pressed={selected}
                    aria-current={today ? 'date' : undefined}
                    className={cn(
                      'flex h-16 w-full flex-col items-center gap-1 py-1.5 transition-colors',
                      'sm:h-24 sm:items-start sm:gap-3 sm:px-3 sm:py-3 xl:h-[6.75rem] xl:px-4',
                      'focus-visible:-outline-offset-4 focus-visible:outline-2 focus-visible:outline-current',
                      selected ? 'bg-primary text-primary-foreground' : 'hover:bg-accent/60'
                    )}
                  >
                    <span className="relative flex w-full items-center justify-center sm:justify-between">
                      <span
                        className={cn(
                          'text-sm sm:text-base',
                          !selected && weekend(weekday),
                          today && 'underline decoration-2 underline-offset-2',
                          (today || selected) && 'font-semibold'
                        )}
                      >
                        {day}
                      </span>
                      {work.length > 1 && (
                        <span className="absolute right-0.5 text-xs sm:static">
                          +<span className="hidden sm:inline">{work.length - 1}</span>
                        </span>
                      )}
                    </span>
                    {first && (
                      <span
                        className={cn(
                          'flex flex-col text-[11px] leading-[1.35] whitespace-nowrap max-[360px]:tracking-[-0.05em] sm:text-left sm:text-xs xl:flex-row',
                          selected ? 'font-semibold' : 'font-medium'
                        )}
                      >
                        <span>{first.startTime}</span>
                        <span className={cn(!selected && 'max-xl:text-muted-foreground')}>
                          <span className="hidden xl:inline">〜</span>
                          {formatEnd(first)}
                        </span>
                      </span>
                    )}
                  </button>
                </td>
              );
            })}
          </tr>
        ))}
      </tbody>
    </table>
  );
}
