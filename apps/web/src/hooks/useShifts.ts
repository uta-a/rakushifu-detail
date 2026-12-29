import { useState, useCallback, useEffect, useRef } from 'react';
import type { ShiftApiResponse, Schedule } from '@rakushifu/core';

export function useShifts(onUnauthorized?: () => void) {
  const [schedules, setSchedules] = useState<Schedule[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const request = useRef(0);
  const [requestedMonth, setRequestedMonth] = useState<string>();

  const fetchShifts = useCallback(
    async (year: number, month: number) => {
      const id = ++request.current;
      setRequestedMonth(`${year}-${month}`);
      setLoading(true);
      setError(null);

      const cookies = sessionStorage.getItem('rakushifu-cookies');
      if (!cookies) {
        setError('ログインしてください');
        setLoading(false);
        return;
      }

      try {
        const res = await fetch(`/api/shifts?year=${year}&month=${month}`, {
          headers: {
            'X-Rakushifu-Cookies': cookies,
          },
        });
        if (res.status === 401) {
          // セッション失効。保持している cookie を破棄して再ログインを促す
          sessionStorage.removeItem('rakushifu-cookies');
          setSchedules([]);
          setError('セッションが切れました。再度ログインしてください');
          setLoading(false);
          onUnauthorized?.();
          return;
        }
        if (!res.ok) {
          const data = await res.json();
          throw new Error(data.error || 'シフトの取得に失敗しました');
        }
        const data: ShiftApiResponse = await res.json();

        if (id !== request.current) return;
        const allSchedules = data.user_submit_terms.flatMap((term) => term.schedules);
        allSchedules.sort((a, b) => a.date.localeCompare(b.date));
        setSchedules(allSchedules);
      } catch (err) {
        if (id !== request.current) return;
        setError(err instanceof Error ? err.message : 'エラーが発生しました');
        setSchedules([]);
      } finally {
        if (id === request.current) setLoading(false);
      }
    },
    [onUnauthorized]
  );

  return { schedules, loading, error, fetchShifts, requestedMonth };
}

/** 月切り替えから effect 実行までの間も、前月の件数・金額・エラーを出さない。 */
export function useMonthShifts(year: number, month: number, onUnauthorized: () => void) {
  const { schedules, loading, error, fetchShifts, requestedMonth } = useShifts(onUnauthorized);
  const retry = useCallback(() => fetchShifts(year, month), [fetchShifts, year, month]);
  useEffect(() => {
    void retry();
  }, [retry]);
  const pending = loading || requestedMonth !== `${year}-${month}`;
  return {
    schedules: pending ? [] : schedules,
    loading: pending,
    error: pending ? null : error,
    retry,
  };
}
