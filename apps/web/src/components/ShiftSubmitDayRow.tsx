import { useState } from 'react';
import { AlertCircle, MessageSquare, MessageSquareText } from 'lucide-react';
import type { DayEntry, DayKind } from '@rakushifu/core';
import { formatAsMin, formatMonthDayWithWeekday, parseShiftDate } from '@rakushifu/core';
import { cn } from '../lib/cn';
import { Button } from './ui/button';
import { Badge } from './ui/badge';
import { Input } from './ui/input';
import { Select } from './ui/select';

const KINDS: { value: DayKind; label: string }[] = [
  { value: 'none', label: '未入力' },
  { value: 'work', label: '出勤' },
  { value: 'off', label: '休み' },
];

const MEMO_MAX_LENGTH = 200;

function weekdayColor(weekday: number): string {
  if (weekday === 0) return 'text-sunday';
  if (weekday === 6) return 'text-saturday';
  return '';
}

/** 提出済みの値が選択肢の刻みから外れていても、その値を見せられるようにする */
function withValue(options: number[], value: number): number[] {
  if (options.includes(value)) return options;
  return [...options, value].sort((a, b) => a - b);
}

const desktopColumns = 'sm:grid-cols-[5.75rem_minmax(6.5rem,1fr)_2.2fr_2.75rem] sm:gap-x-4 sm:px-6';
const timeColumns = 'grid grid-cols-[1fr_0.75rem_1fr] items-center gap-2';

export function ShiftSubmitDayHeader() {
  return (
    <div
      aria-hidden="true"
      className={cn(
        'bg-muted/50 text-muted-foreground hidden border-b py-2.5 text-xs font-medium sm:grid',
        desktopColumns
      )}
    >
      <span>日付</span>
      <span>希望</span>
      <div className={timeColumns}>
        <span>開始時刻</span>
        <span className="col-start-3">終了時刻</span>
      </div>
      <span className="text-center">メモ</span>
    </div>
  );
}

interface ShiftSubmitDayRowProps {
  entry: DayEntry;
  /** 選べる時刻（0:00 からの分）。曜日ごとの勤務可能時間帯で絞ったもの */
  options: number[];
  disabled: boolean;
  /** 提出時に上流が不正と指摘した日 */
  invalid?: boolean;
  onChange: (entry: DayEntry) => void;
}

/**
 * 希望シフト提出の1日ぶんの行。
 *
 * 時刻は狭い画面では2段目に、広い画面では見出しと同じ列に配置する。
 * 確定済み（fixedShiftLogId 非 null）の日と期限切れの期間では編集させない。
 */
export function ShiftSubmitDayRow({
  entry,
  options,
  disabled,
  invalid = false,
  onChange,
}: ShiftSubmitDayRowProps) {
  const [memoOpen, setMemoOpen] = useState(entry.memo !== '');

  const fixed = entry.fixedShiftLogId !== null;
  const readOnly = disabled || fixed;
  const label = formatMonthDayWithWeekday(entry.date);
  const weekday = parseShiftDate(entry.date).getDay();
  const errorId = invalid ? `shift-error-${entry.date}` : undefined;
  const MemoIcon = entry.memo ? MessageSquareText : MessageSquare;

  const handleStartChange = (value: number) => {
    // 開始を終了より後ろに置けないようにする
    onChange({ ...entry, startAsMin: value, endAsMin: Math.max(entry.endAsMin, value) });
  };

  return (
    <li
      className={cn(
        'grid grid-cols-[5.5rem_1fr_2.75rem] items-center gap-2 px-4 py-3 sm:py-2',
        'focus-within:bg-muted/30 [&_button]:scroll-my-36 [&_input]:scroll-my-36 [&_select]:scroll-my-36',
        desktopColumns,
        invalid && 'bg-destructive/5'
      )}
    >
      <time
        dateTime={entry.date}
        className={cn('tabular text-sm font-medium whitespace-nowrap', weekdayColor(weekday))}
      >
        {label}
      </time>

      {fixed ? (
        <>
          <Badge variant="outline" className="justify-self-start">
            確定済み
          </Badge>
          <span className="tabular col-span-full text-sm sm:col-span-1 sm:flex sm:h-9 sm:items-center">
            {formatAsMin(entry.startAsMin)}〜{formatAsMin(entry.endAsMin)}
          </span>
        </>
      ) : (
        <>
          <Select
            aria-label={`${label} の希望`}
            aria-invalid={invalid}
            aria-describedby={errorId}
            className="h-11 w-full sm:h-9"
            disabled={readOnly}
            value={entry.kind}
            onChange={(e) => onChange({ ...entry, kind: e.target.value as DayKind })}
          >
            {KINDS.map(({ value, label: kindLabel }) => (
              <option key={value} value={value}>
                {kindLabel}
              </option>
            ))}
          </Select>

          {entry.kind === 'work' && (
            <div
              className={cn(
                timeColumns,
                'col-span-full row-start-2 sm:col-span-1 sm:row-start-1 sm:col-start-3'
              )}
            >
              <Select
                aria-label={`${label} の開始時刻`}
                aria-invalid={invalid}
                aria-describedby={errorId}
                className="tabular h-11 w-full sm:h-9"
                disabled={readOnly}
                value={entry.startAsMin}
                onChange={(e) => handleStartChange(Number(e.target.value))}
              >
                {withValue(options, entry.startAsMin).map((m) => (
                  <option key={m} value={m}>
                    {formatAsMin(m)}
                  </option>
                ))}
              </Select>
              <span aria-hidden="true" className="text-muted-foreground text-xs">
                〜
              </span>
              <Select
                aria-label={`${label} の終了時刻`}
                aria-invalid={invalid}
                aria-describedby={errorId}
                className="tabular h-11 w-full sm:h-9"
                disabled={readOnly}
                value={entry.endAsMin}
                onChange={(e) => onChange({ ...entry, endAsMin: Number(e.target.value) })}
              >
                {withValue(options, entry.endAsMin)
                  .filter((m) => m >= entry.startAsMin)
                  .map((m) => (
                    <option key={m} value={m}>
                      {formatAsMin(m)}
                    </option>
                  ))}
              </Select>
            </div>
          )}

          <Button
            variant={memoOpen ? 'secondary' : 'ghost'}
            size="sm"
            className={cn(
              'col-start-3 row-start-1 size-11 px-0 sm:col-start-4',
              !memoOpen && !entry.memo && 'text-muted-foreground'
            )}
            aria-expanded={memoOpen}
            aria-label={`${label} のメモ`}
            disabled={readOnly}
            onClick={() => setMemoOpen((v) => !v)}
          >
            <MemoIcon aria-hidden="true" />
            <span className="sr-only">メモ</span>
          </Button>
        </>
      )}

      {memoOpen && !fixed && (
        <div className="col-span-full sm:col-start-2">
          <Input
            aria-label={`${label} のメモ`}
            aria-describedby={errorId}
            className="h-11 sm:h-9"
            placeholder="メモ（任意）"
            maxLength={MEMO_MAX_LENGTH}
            disabled={readOnly}
            value={entry.memo}
            onChange={(e) => onChange({ ...entry, memo: e.target.value })}
          />
        </div>
      )}
      {invalid && (
        <p
          id={errorId}
          className="text-destructive col-span-full flex items-center gap-1.5 text-sm sm:col-start-2"
        >
          <AlertCircle aria-hidden="true" className="size-4 shrink-0" />
          この日の入力内容を確認してください。
        </p>
      )}
    </li>
  );
}
