import { useEffect } from 'react';
import { AlertCircle } from 'lucide-react';
import { useOverlap } from '../hooks/useOverlap';
import { Alert, AlertDescription } from './ui/alert';
import { Separator } from './ui/separator';
import { Skeleton, SkeletonGroup } from './ui/skeleton';

function range(start: number, end: number) {
  const time = (min: number) =>
    `${String(Math.floor(min / 60)).padStart(2, '0')}:${String(min % 60).padStart(2, '0')}`;
  return `${time(start)}〜${end <= start ? '翌' : ''}${time(end)}`;
}

interface DayOverlapProps {
  date: string;
  storeId: number | null;
  onSessionExpired: () => void;
}

/** 休みの日にもアンマウントしない。選び直した日の店舗別キャッシュを保持する。 */
export function DayOverlap({ date, storeId, onSessionExpired }: DayOverlapProps) {
  const { result, loading, error, fetchOverlap } = useOverlap(onSessionExpired);
  useEffect(() => {
    if (storeId !== null) fetchOverlap(storeId, date);
  }, [storeId, date, fetchOverlap]);

  if (storeId === null || (!loading && !error && !result?.self)) return null;
  const groups = [
    { role: 'フロア', members: result?.floor ?? [] },
    { role: 'キッチン', members: result?.kitchen ?? [] },
  ];
  return (
    <section className="mt-5 space-y-4">
      <Separator />
      <h3 className="text-sm font-semibold">同じ時間に入る人</h3>
      {error ? (
        <Alert variant="destructive">
          <AlertCircle aria-hidden="true" />
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      ) : loading ? (
        <SkeletonGroup label="同じ時間に入る人を取得中" className="space-y-3">
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} className="h-9 w-full" />
          ))}
        </SkeletonGroup>
      ) : (
        groups.map(({ role, members }) => (
          <div key={role}>
            <h4 className="text-muted-foreground tabular text-xs font-medium">
              {role} <span className="ml-1">{members.length}人</span>
            </h4>
            {members.length === 0 && (
              <p className="text-muted-foreground mt-2 text-xs">かぶっている人はいません</p>
            )}
            <ul className="mt-1">
              {members.map((entry, i) => (
                <li
                  key={`${entry.name}-${i}`}
                  className="flex items-baseline justify-between gap-2 py-1.5 text-sm last:pb-0"
                >
                  <span className="min-w-0 wrap-anywhere">{entry.name}</span>
                  <div className="tabular shrink-0 text-right">
                    <p>
                      <span className="sr-only">勤務 </span>
                      {range(entry.startAsMin, entry.endAsMin)}
                    </p>
                    {(entry.startAsMin !== entry.overlapStartAsMin ||
                      entry.endAsMin !== entry.overlapEndAsMin) && (
                      <p className="text-muted-foreground text-xs">
                        かぶり {range(entry.overlapStartAsMin, entry.overlapEndAsMin)}
                      </p>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          </div>
        ))
      )}
    </section>
  );
}
