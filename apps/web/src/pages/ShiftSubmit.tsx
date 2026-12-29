import { useCallback, useEffect, useMemo, useState } from 'react';
import { AlertCircle, ChevronLeft, ChevronRight, CheckCircle2 } from 'lucide-react';
import type { DayEntry, SubmitTerm, SubmittableStore, BulkRule, TimeRange } from '@rakushifu/core';
import {
  applyBulk,
  buildDayEntries,
  clampToRange,
  countByKind,
  defaultTermIndex,
  isDirty,
  isTermClosed,
  selectableRange,
  timeOptions,
  toUpsertPayload,
  formatMonthDayWithWeekday,
  parseShiftDate,
} from '@rakushifu/core';
import { useSubmitContext } from '../hooks/useSubmitContext';
import { useDesiredShifts } from '../hooks/useDesiredShifts';
import { ShiftSubmitDayHeader, ShiftSubmitDayRow } from '../components/ShiftSubmitDayRow';
import { ShiftSubmitBulkDialog } from '../components/ShiftSubmitBulkDialog';
import { Button } from '../components/ui/button';
import { Card, CardContent } from '../components/ui/card';
import { Alert, AlertDescription } from '../components/ui/alert';
import { Badge } from '../components/ui/badge';
import { Dialog } from '../components/ui/dialog';
import { Skeleton, SkeletonGroup } from '../components/ui/skeleton';

const WEEKDAYS = [0, 1, 2, 3, 4, 5, 6];

/** "2026-10-10T23:59:00.000+09:00" → "10/10 23:59" */
function formatDeadline(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  const hh = String(date.getHours()).padStart(2, '0');
  const mm = String(date.getMinutes()).padStart(2, '0');
  return `${date.getMonth() + 1}/${date.getDate()} ${hh}:${mm}`;
}

function formatTermRange(term: SubmitTerm): string {
  return `${formatMonthDayWithWeekday(term.start_date)}〜${formatMonthDayWithWeekday(term.end_date)}`;
}

function ShiftCounts({ counts }: { counts: ReturnType<typeof countByKind> }) {
  const items = [
    ['出勤', counts.work],
    ['休み', counts.off],
    ['未入力', counts.none],
  ] as const;

  return (
    <dl className="tabular grid grid-cols-3 gap-2 text-center">
      {items.map(([label, count]) => (
        <div key={label}>
          <dt className="text-muted-foreground text-xs whitespace-nowrap">{label}</dt>
          <dd className="font-semibold sm:text-lg lg:text-xl">
            {count}
            <span className="ml-0.5 text-xs font-normal">日</span>
          </dd>
        </div>
      ))}
    </dl>
  );
}

interface ShiftSubmitProps {
  onSessionExpired: () => void;
  /** 未提出の変更があるか。タブを離れるときの引き止めに使う */
  onDirtyChange?: (dirty: boolean) => void;
}

/**
 * 希望シフトの提出・閲覧・編集。
 *
 * らくしふの upsert は期間を丸ごと置き換えるため、提出時は必ず期間内の全日付を送る
 * （toUpsertPayload がそれを保証する）。提出済みの期間を開いた場合も同じ画面で、
 * 既存の値が入った状態から編集して上書きする。
 */
export function ShiftSubmit({ onSessionExpired, onDirtyChange }: ShiftSubmitProps) {
  const {
    context,
    loading: contextLoading,
    error: contextError,
    fetchContext,
  } = useSubmitContext(onSessionExpired);
  const {
    loading: shiftsLoading,
    error: shiftsError,
    submitting,
    submitError,
    invalidDates,
    fetchDesiredShifts,
    submitShifts,
  } = useDesiredShifts(onSessionExpired);

  /** ユーザーが期間を動かしたら、その位置を覚える（既定は期限内で最も早い期間） */
  const [termIndexOverride, setTermIndexOverride] = useState<number | null>(null);
  const [entries, setEntries] = useState<DayEntry[]>([]);
  const [baseline, setBaseline] = useState<DayEntry[]>([]);
  /** entries がどの期間のものか。期間切り替え直後に前の期間の内容を見せないための印 */
  const [loadedTermKey, setLoadedTermKey] = useState<string | null>(null);
  const [submittedTermKey, setSubmittedTermKey] = useState<string | null>(null);
  const [bulkOpen, setBulkOpen] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);

  useEffect(() => {
    fetchContext();
  }, [fetchContext]);

  const defaultIndex = useMemo(
    () => (context ? defaultTermIndex(context.terms, new Date()) : -1),
    [context]
  );
  const termIndex = termIndexOverride ?? defaultIndex;
  const rawTerm = context && termIndex >= 0 ? context.terms[termIndex] : undefined;
  const termKey = rawTerm ? rawTerm.start_date : '';

  // 提出直後は context の submitted が古いままなので、この画面から出した分を重ねる。
  // buildDayEntries はこのフラグで「初期値を入れるかどうか」を決める
  const term = useMemo(
    () =>
      rawTerm
        ? { ...rawTerm, submitted: rawTerm.submitted || submittedTermKey === rawTerm.start_date }
        : undefined,
    [rawTerm, submittedTermKey]
  );

  const store: SubmittableStore | undefined = useMemo(() => {
    if (!context || !term) return undefined;
    return context.stores.find((s) => s.id === term.store_id) ?? context.stores[0];
  }, [context, term]);

  /** 曜日ごとの入力可能な時間帯（店舗の範囲 ∩ 勤務可能時間帯） */
  const rangeByWeekday = useMemo(() => {
    const map = new Map<number, TimeRange>();
    if (!context || !store) return map;
    for (const weekday of WEEKDAYS) {
      const acceptable = context.acceptableTimes.find((a) => a.weekday === weekday);
      map.set(weekday, selectableRange(acceptable, store));
    }
    return map;
  }, [context, store]);

  const allOptions = useMemo(() => (store ? timeOptions(store) : []), [store]);

  const optionsByWeekday = useMemo(() => {
    const map = new Map<number, number[]>();
    for (const weekday of WEEKDAYS) {
      const range = rangeByWeekday.get(weekday);
      map.set(
        weekday,
        range ? allOptions.filter((m) => m >= range.startAsMin && m <= range.endAsMin) : allOptions
      );
    }
    return map;
  }, [allOptions, rangeByWeekday]);

  // 期間が決まったら、その期間ぶんの入力状態を組み立てる
  useEffect(() => {
    if (!context || !term || !store) return;
    let active = true;
    fetchDesiredShifts(term.start_date, term.end_date).then((results) => {
      if (!active || !results) return;
      const built = buildDayEntries(
        term,
        results,
        context.basicShifts,
        context.acceptableTimes,
        store
      );
      setEntries(built);
      setBaseline(built);
      setLoadedTermKey(term.start_date);
    });
    return () => {
      active = false;
    };
  }, [context, term, store, fetchDesiredShifts]);

  const error = contextError ?? shiftsError;
  const ready = termKey !== '' && loadedTermKey === termKey;
  const closed = term ? isTermClosed(term, new Date()) : false;
  const dirty = ready && isDirty(entries, baseline);
  const counts = countByKind(entries);
  const loading = !error && (contextLoading || !context || shiftsLoading || (!!term && !ready));
  // 提出した期間を編集し始めたら、成功メッセージは引っ込める
  const submitted = submittedTermKey === termKey && !dirty;

  const offLimit = context?.offLimit;
  const offLimitExceeded =
    offLimit?.has_limit === true && offLimit.max_count !== null && counts.off > offLimit.max_count;

  // タブを離れるときの引き止めは親（MainTabs）が持つ
  useEffect(() => {
    onDirtyChange?.(dirty);
  }, [dirty, onDirtyChange]);

  // 未保存のままリロード・タブを閉じようとしたら引き止める
  useEffect(() => {
    if (!dirty) return;
    const onBeforeUnload = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => window.removeEventListener('beforeunload', onBeforeUnload);
  }, [dirty]);

  const moveTerm = (delta: number) => {
    if (!context) return;
    const next = termIndex + delta;
    if (next < 0 || next >= context.terms.length) return;
    setTermIndexOverride(next);
  };

  const handleEntryChange = useCallback((updated: DayEntry) => {
    setEntries((current) => current.map((e) => (e.date === updated.date ? updated : e)));
  }, []);

  const handleBulkApply = (rule: BulkRule) => {
    setEntries((current) =>
      applyBulk(current, rule).map((entry) => {
        if (entry.kind !== 'work') return entry;
        // 一括入力の時刻はその曜日の勤務可能時間帯から外れうるので丸める
        const range = rangeByWeekday.get(parseShiftDate(entry.date).getDay());
        return range ? { ...entry, ...clampToRange(range, entry) } : entry;
      })
    );
  };

  const handleClearAll = () => {
    setEntries((current) =>
      current.map((entry) =>
        entry.fixedShiftLogId === null ? { ...entry, kind: 'none' as const } : entry
      )
    );
  };

  const handleSubmit = async () => {
    setConfirmOpen(false);
    if (!store || !context) return;
    const ok = await submitShifts(toUpsertPayload(entries, store.id, context.currentGenreId));
    if (ok) {
      setBaseline(entries);
      setSubmittedTermKey(termKey);
    }
  };

  return (
    <div className="flex flex-col gap-4 sm:gap-5 lg:grid lg:grid-cols-[21rem_minmax(0,1fr)] lg:grid-rows-[auto_1fr] lg:items-start lg:gap-6">
      {error && (
        <Alert
          variant="destructive"
          className={term ? 'lg:col-start-2 lg:row-span-2 lg:row-start-1' : 'lg:col-span-2'}
        >
          <AlertCircle aria-hidden="true" />
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {!error && !term && !loading && (
        <Card className="lg:col-span-2">
          <CardContent className="flex min-h-32 flex-col items-center justify-center gap-2 text-center">
            <AlertCircle aria-hidden="true" className="text-muted-foreground size-6" />
            <p className="text-muted-foreground text-sm">提出できる期間がありません</p>
          </CardContent>
        </Card>
      )}

      {term ? (
        <Card className="min-w-0 lg:col-start-1 lg:row-start-1">
          <CardContent className="space-y-3 lg:space-y-4">
            <div className="flex items-center gap-2">
              <h2 className="text-sm font-semibold">提出期間</h2>
              <Badge variant={term.submitted ? 'secondary' : 'outline'}>
                {term.submitted ? '提出済み' : '未提出'}
              </Badge>
              <div className="ml-auto flex gap-1.5">
                <Button
                  variant="outline"
                  size="icon"
                  className="size-11 sm:size-9"
                  aria-label="前の期間"
                  disabled={submitting || termIndex <= 0}
                  onClick={() => moveTerm(-1)}
                >
                  <ChevronLeft aria-hidden="true" />
                </Button>
                <Button
                  variant="outline"
                  size="icon"
                  className="size-11 sm:size-9"
                  aria-label="次の期間"
                  disabled={submitting || !context || termIndex === context.terms.length - 1}
                  onClick={() => moveTerm(1)}
                >
                  <ChevronRight aria-hidden="true" />
                </Button>
              </div>
            </div>
            <p aria-live="polite" className="tabular text-xl font-semibold tracking-tight">
              {formatTermRange(term)}
            </p>
            <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 text-sm lg:gap-y-3 lg:border-t lg:pt-4">
              <dt className="text-muted-foreground">提出期限</dt>
              <dd className="tabular text-right font-medium">
                <time dateTime={term.submit_end_at}>{formatDeadline(term.submit_end_at)}</time>
              </dd>
              {store && (
                <>
                  <dt className="text-muted-foreground">提出先</dt>
                  <dd className="text-right wrap-anywhere">{store.name}</dd>
                </>
              )}
            </dl>
          </CardContent>
        </Card>
      ) : (
        loading && (
          <Card>
            <CardContent>
              <SkeletonGroup label="提出期間を読み込み中" className="space-y-4">
                <Skeleton className="h-9 w-full" />
                <Skeleton className="h-7 w-4/5" />
                <Skeleton className="h-12 w-full" />
              </SkeletonGroup>
            </CardContent>
          </Card>
        )
      )}

      {!error && (loading || ready) && (
        <section
          aria-label="日別の希望"
          className="min-w-0 space-y-4 lg:col-start-2 lg:row-span-2 lg:row-start-1"
        >
          {closed && (
            <Alert>
              <AlertCircle aria-hidden="true" />
              <AlertDescription>提出期限を過ぎたため、内容の確認のみできます。</AlertDescription>
            </Alert>
          )}
          {submitted && (
            <Alert>
              <CheckCircle2 aria-hidden="true" />
              <AlertDescription>
                希望シフトを提出しました。期限内なら何度でも出し直せます。
              </AlertDescription>
            </Alert>
          )}
          <Card>
            <CardContent padding="none">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b px-4 py-3 sm:px-6 sm:py-4">
                <h2 className="text-sm font-semibold tracking-tight sm:text-base">日別の希望</h2>
                {!closed && (
                  <div className="ml-auto flex items-center gap-2">
                    <Button
                      variant="ghost"
                      size="sm"
                      className="text-muted-foreground h-11 px-1 text-xs sm:h-9 sm:px-3 sm:text-sm"
                      disabled={loading || submitting}
                      onClick={handleClearAll}
                    >
                      すべて未入力に
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      className="h-11 px-2 sm:h-9 sm:px-3"
                      disabled={loading || submitting}
                      onClick={() => setBulkOpen(true)}
                    >
                      一括入力
                    </Button>
                  </div>
                )}
              </div>
              <ShiftSubmitDayHeader />
              {loading ? (
                <SkeletonGroup label="希望シフトを読み込み中" className="divide-y px-4 sm:px-6">
                  {[0, 1, 2, 3, 4, 5, 6].map((i) => (
                    <div key={i} className="flex items-center gap-4 py-3">
                      <Skeleton className="h-5 w-20" />
                      <Skeleton className="h-11 flex-1 sm:h-9" />
                      <Skeleton className="size-9" />
                    </div>
                  ))}
                </SkeletonGroup>
              ) : (
                <ul className="divide-y">
                  {entries.map((entry) => (
                    <ShiftSubmitDayRow
                      key={entry.date}
                      entry={entry}
                      options={
                        optionsByWeekday.get(parseShiftDate(entry.date).getDay()) ?? allOptions
                      }
                      disabled={closed || submitting}
                      invalid={invalidDates.includes(entry.date)}
                      onChange={handleEntryChange}
                    />
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>
        </section>
      )}

      {/* 狭い画面では下端、デスクトップでは提出期間の下に集計と提出操作をまとめる。 */}
      {term && !closed && ready && !loading && !error && (
        <div className="sticky bottom-0 z-10 -mx-4 sm:-mx-6 lg:top-36 lg:bottom-auto lg:z-auto lg:col-start-1 lg:row-start-2 lg:mx-0">
          <Card className="max-lg:rounded-none max-lg:border-x-0 max-lg:border-b-0 max-lg:shadow-none">
            <CardContent
              padding="none"
              className="space-y-3 px-4 py-3 sm:px-6 lg:space-y-5 lg:py-6"
            >
              <div className="hidden items-center justify-between lg:flex">
                <h2 className="font-semibold tracking-tight">提出内容</h2>
                {dirty && <Badge variant="secondary">変更あり</Badge>}
              </div>
              {submitError && (
                <Alert variant="destructive">
                  <AlertCircle aria-hidden="true" />
                  <AlertDescription>{submitError}</AlertDescription>
                </Alert>
              )}
              {offLimitExceeded && (
                <Alert variant="destructive">
                  <AlertCircle aria-hidden="true" />
                  <AlertDescription className="tabular">
                    休み希望は{offLimit?.max_count}日までです（現在 {counts.off}日）。
                  </AlertDescription>
                </Alert>
              )}
              <div className="flex items-center justify-between gap-3 lg:grid lg:grid-cols-1 lg:gap-5">
                <ShiftCounts counts={counts} />
                <Button
                  className="h-11 px-3 sm:px-4 lg:w-full"
                  disabled={!dirty || submitting || offLimitExceeded}
                  onClick={() => setConfirmOpen(true)}
                >
                  {submitting ? '提出中…' : term.submitted ? '変更を提出' : 'シフトを提出'}
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {store && (
        <ShiftSubmitBulkDialog
          open={bulkOpen}
          onOpenChange={setBulkOpen}
          options={allOptions}
          defaultRange={rangeByWeekday.get(1) ?? selectableRange(undefined, store)}
          onApply={handleBulkApply}
        />
      )}

      <Dialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        title="この内容で提出しますか？"
        className="tabular"
        description={
          term ? `${formatTermRange(term)} の希望を、この内容で置き換えます。` : undefined
        }
        footer={
          <>
            <Button variant="outline" className="h-11 sm:h-9" onClick={() => setConfirmOpen(false)}>
              キャンセル
            </Button>
            <Button className="h-11 sm:h-9" onClick={handleSubmit}>
              提出する
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          {store && <p className="text-sm font-medium wrap-anywhere">{store.name}</p>}
          <div className="border-y py-4">
            <ShiftCounts counts={counts} />
          </div>
          {term?.submitted && counts.none > 0 && (
            <p className="text-muted-foreground text-sm">
              未入力の日は、以前に提出した希望があれば削除されます。
            </p>
          )}
        </div>
      </Dialog>
    </div>
  );
}
