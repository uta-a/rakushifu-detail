import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from './ui/button';

interface MonthNavProps {
  year: number;
  month: number;
  onPrev: () => void;
  onNext: () => void;
  onToday: () => void;
}

/** /api/shifts の有効範囲は 2000〜2100 年。両画面で同じ境界を使う。 */
export function MonthNav({ year, month, onPrev, onNext, onToday }: MonthNavProps) {
  return (
    <div className="flex items-center justify-between gap-2 sm:justify-start sm:gap-5">
      <h2 aria-live="polite" className="tabular text-lg font-semibold tracking-tight sm:text-2xl">
        {year}年{month}月
      </h2>
      <div role="group" aria-label="表示月" className="inline-flex items-center">
        <Button
          variant="ghost"
          size="icon"
          onClick={onPrev}
          disabled={year === 2000 && month === 1}
          aria-label="前の月"
        >
          <ChevronLeft aria-hidden="true" />
        </Button>
        <Button variant="outline" className="px-3" onClick={onToday}>
          今日
        </Button>
        <Button
          variant="ghost"
          size="icon"
          onClick={onNext}
          disabled={year === 2100 && month === 12}
          aria-label="次の月"
        >
          <ChevronRight aria-hidden="true" />
        </Button>
      </div>
    </div>
  );
}
