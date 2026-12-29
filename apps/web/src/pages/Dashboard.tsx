import { useState } from 'react';
import { AlertCircle } from 'lucide-react';
import { calcMonthlySalary, shiftMonth, type SalarySettings } from '@rakushifu/core';
import { useMonthShifts } from '../hooks/useShifts';
import { readSalarySettings } from '../lib/salarySettings';
import { Settings } from '../components/Settings';
import { ShiftTable } from '../components/ShiftTable';
import { SalarySummary } from '../components/SalarySummary';
import { MonthNav } from '../components/MonthNav';
import { Button } from '../components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Alert, AlertDescription } from '../components/ui/alert';
import { Skeleton, SkeletonGroup } from '../components/ui/skeleton';

interface DashboardProps {
  onSessionExpired: () => void;
}

function currentMonth() {
  const now = new Date();
  return { year: now.getFullYear(), month: now.getMonth() + 1 };
}

const resultsLayout = 'grid items-start gap-5 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]';

function SalarySkeleton() {
  return (
    <SkeletonGroup label="シフトデータを取得中" className={resultsLayout}>
      <Card>
        <CardHeader>
          <CardTitle as="h3">見込み給与</CardTitle>
        </CardHeader>
        <CardContent padding="below-header" className="space-y-5">
          <Skeleton className="h-10 w-44" />
          <div className="flex gap-6 sm:gap-10">
            <Skeleton className="h-12 w-16" />
            <Skeleton className="h-12 w-28" />
          </div>
          <div className="space-y-6 border-t pt-3">
            {Array.from({ length: 3 }, (_, i) => (
              <Skeleton key={i} className="h-5 w-full" />
            ))}
          </div>
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle as="h3">シフト一覧</CardTitle>
        </CardHeader>
        <CardContent padding="below-header" className="space-y-5">
          <Skeleton className="h-5 w-full" />
          {Array.from({ length: 7 }, (_, i) => (
            <Skeleton key={i} className="h-10 w-full sm:h-5" />
          ))}
        </CardContent>
      </Card>
    </SkeletonGroup>
  );
}

interface MonthlySalaryProps extends DashboardProps {
  year: number;
  month: number;
  settings: SalarySettings;
}

function MonthlySalary({ year, month, settings, onSessionExpired }: MonthlySalaryProps) {
  const { schedules, loading, error, retry } = useMonthShifts(year, month, onSessionExpired);
  if (loading) return <SalarySkeleton />;

  if (error) {
    return (
      <Alert variant="destructive">
        <AlertCircle aria-hidden="true" />
        <AlertDescription className="gap-3">
          <p>{error}</p>
          <Button variant="outline" size="sm" className="text-foreground" onClick={retry}>
            再試行
          </Button>
        </AlertDescription>
      </Alert>
    );
  }

  const result = calcMonthlySalary(schedules, settings);
  return (
    <div className={resultsLayout}>
      <SalarySummary result={result} />
      <Card className="min-w-0 overflow-hidden">
        <CardHeader className="pb-3">
          <CardTitle as="h3">シフト一覧</CardTitle>
        </CardHeader>
        <CardContent padding="none">
          <ShiftTable shifts={result.shifts} />
        </CardContent>
      </Card>
    </div>
  );
}

export function Dashboard({ onSessionExpired }: DashboardProps) {
  const [{ year, month }, setMonth] = useState(currentMonth);
  const [settings, setSettings] = useState(readSalarySettings);

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <MonthNav
          year={year}
          month={month}
          onPrev={() => setMonth(shiftMonth(year, month, -1))}
          onNext={() => setMonth(shiftMonth(year, month, 1))}
          onToday={() => setMonth(currentMonth())}
        />
        <Settings settings={settings} onChange={setSettings} />
      </div>
      <MonthlySalary
        year={year}
        month={month}
        settings={settings}
        onSessionExpired={onSessionExpired}
      />
    </div>
  );
}
