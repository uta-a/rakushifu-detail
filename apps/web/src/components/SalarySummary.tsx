import type { SalaryResult } from '@rakushifu/core';
import { formatHours } from '../lib/shiftDisplay';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';

interface SalarySummaryProps {
  result: SalaryResult;
}

function BreakdownRow({
  label,
  detail,
  amount,
}: {
  label: string;
  detail: string;
  amount: number;
}) {
  return (
    <div className="flex items-baseline justify-between gap-3 py-3 text-sm last:pb-0">
      <dt className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
        <span>{label}</span>
        <span className="text-muted-foreground tabular text-xs">{detail}</span>
      </dt>
      <dd className="tabular max-w-1/2 shrink-0 text-right font-medium wrap-anywhere">
        {amount.toLocaleString('ja-JP')}円
      </dd>
    </div>
  );
}

export function SalarySummary({ result }: SalarySummaryProps) {
  return (
    <Card className="min-w-0">
      <CardHeader>
        <CardTitle as="h3">見込み給与</CardTitle>
      </CardHeader>
      <CardContent padding="below-header" className="space-y-5">
        <p
          className="tabular text-4xl font-semibold tracking-tight wrap-anywhere"
          aria-live="polite"
          aria-atomic="true"
        >
          {result.totalPay.toLocaleString('ja-JP')}
          <span className="text-muted-foreground ml-1 text-xl font-normal">円</span>
        </p>

        <dl className="grid grid-cols-[auto_1fr] gap-6 sm:gap-10">
          <div className="space-y-1">
            <dt className="text-muted-foreground text-xs">出勤日数</dt>
            <dd className="tabular font-medium">{result.totalWorkDays}日</dd>
          </div>
          <div className="space-y-1">
            <dt className="text-muted-foreground text-xs">総勤務時間</dt>
            <dd className="tabular font-medium">{formatHours(result.totalHours)}</dd>
          </div>
        </dl>

        <dl className="divide-y border-t">
          <BreakdownRow
            label="通常給"
            detail={formatHours(result.totalNormalHours)}
            amount={result.normalPay}
          />
          <BreakdownRow
            label="深夜給"
            detail={`${formatHours(result.totalLateNightHours)} × 1.25`}
            amount={result.lateNightPay}
          />
          <BreakdownRow
            label="交通費"
            detail={`${result.totalWorkDays}日分`}
            amount={result.transportTotal}
          />
        </dl>
      </CardContent>
    </Card>
  );
}
