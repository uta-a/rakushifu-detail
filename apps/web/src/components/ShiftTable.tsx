import { CalendarDays } from 'lucide-react';
import { parseShiftDate, type ShiftDetail } from '@rakushifu/core';
import { cn } from '../lib/cn';
import { formatEnd } from '../lib/shiftDisplay';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from './ui/table';

interface ShiftTableProps {
  shifts: ShiftDetail[];
}

const dayOfWeek = ['日', '月', '火', '水', '木', '金', '土'];

function formatHours(hours: number): string {
  const minutes = Math.round(hours * 60);
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return m === 0 ? `${h}h` : `${h}h${m}m`;
}

/** 空欄。記号は読み上げから外し、代わりに「なし」を読ませる */
function Blank() {
  return (
    <>
      <span className="text-muted-foreground font-normal" aria-hidden="true">
        －
      </span>
      <span className="sr-only">なし</span>
    </>
  );
}

export function ShiftTable({ shifts }: ShiftTableProps) {
  if (shifts.length === 0) {
    return (
      <div className="text-muted-foreground flex min-h-32 flex-col items-center justify-center gap-2 text-sm">
        <CalendarDays className="size-6" aria-hidden="true" />
        <p>シフトデータがありません</p>
      </div>
    );
  }

  return (
    <Table aria-label="シフト一覧" className="tabular">
      <TableHeader className="bg-muted/50 [&_th]:text-muted-foreground [&_th]:text-xs">
        <TableRow className="hover:bg-transparent">
          <TableHead scope="col" className="pl-4 sm:pl-6">
            日付<span className="sm:hidden">・時間</span>
          </TableHead>
          <TableHead scope="col" className="hidden sm:table-cell">
            時間
          </TableHead>
          <TableHead scope="col" className="px-1 text-right sm:px-2">
            勤務
          </TableHead>
          <TableHead scope="col" className="px-1 text-right sm:px-2">
            通常
          </TableHead>
          <TableHead scope="col" className="pr-4 pl-1 text-right sm:pr-6 sm:pl-2">
            深夜
          </TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {shifts.map((shift, index) => {
          const date = parseShiftDate(shift.date);
          const day = date.getDay();
          const time = shift.isOff ? '休み' : `${shift.startTime}〜${formatEnd(shift)}`;
          return (
            <TableRow
              key={`${shift.date}-${index}`}
              className={shift.isOff ? 'bg-muted/40 hover:bg-muted/40' : 'hover:bg-transparent'}
            >
              <TableCell className="py-2.5 pl-4 sm:pl-6">
                <span
                  className={cn(
                    'font-medium',
                    shift.isOff && 'text-muted-foreground',
                    day === 0 && 'text-sunday',
                    day === 6 && 'text-saturday'
                  )}
                >
                  {date.getMonth() + 1}/{date.getDate()}({dayOfWeek[day]})
                </span>
                <span className="text-muted-foreground mt-0.5 block text-xs sm:hidden">{time}</span>
              </TableCell>
              <TableCell className="text-muted-foreground hidden sm:table-cell">{time}</TableCell>
              <TableCell className="px-1 text-right font-medium sm:px-2">
                {shift.isOff ? <Blank /> : formatHours(shift.totalHours)}
              </TableCell>
              <TableCell className="px-1 text-right sm:px-2">
                {shift.isOff ? <Blank /> : formatHours(shift.normalHours)}
              </TableCell>
              <TableCell className="pr-4 pl-1 text-right sm:pr-6 sm:pl-2">
                {shift.isOff || shift.lateNightHours === 0 ? (
                  <Blank />
                ) : (
                  formatHours(shift.lateNightHours)
                )}
              </TableCell>
            </TableRow>
          );
        })}
      </TableBody>
    </Table>
  );
}
