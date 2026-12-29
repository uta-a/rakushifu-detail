import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { useShifts } from './useShifts';

const COOKIE_KEY = 'rakushifu-cookies';

describe('useShifts', () => {
  beforeEach(() => {
    sessionStorage.clear();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('月を移動してから前月の応答が届いても表示月の結果を保持する', async () => {
    sessionStorage.setItem(COOKIE_KEY, 'dummy-cookie');
    let resolveMarch!: (response: Response) => void;
    const march = new Promise<Response>((resolve) => {
      resolveMarch = resolve;
    });
    const response = (date: string) =>
      Response.json({ user_submit_terms: [{ schedules: [{ date }] }] });
    vi.stubGlobal(
      'fetch',
      vi.fn().mockReturnValueOnce(march).mockResolvedValueOnce(response('2026-04-03'))
    );
    const { result } = renderHook(() => useShifts());
    let previous: Promise<void>;
    await act(async () => {
      previous = result.current.fetchShifts(2026, 3);
      await result.current.fetchShifts(2026, 4);
    });
    expect(result.current.loading).toBe(false);
    await act(async () => {
      resolveMarch(response('2026-03-01'));
      await previous;
    });
    expect(result.current.schedules).toEqual([{ date: '2026-04-03' }]);
  });

  it('401 応答で sessionStorage をクリアし onUnauthorized を呼ぶ', async () => {
    sessionStorage.setItem(COOKIE_KEY, 'dummy-cookie');
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: false,
        status: 401,
        json: async () => ({ error: 'ログインしてください' }),
      })
    );
    const onUnauthorized = vi.fn();
    const { result } = renderHook(() => useShifts(onUnauthorized));

    await act(async () => {
      await result.current.fetchShifts(2026, 3);
    });

    expect(onUnauthorized).toHaveBeenCalledTimes(1);
    expect(sessionStorage.getItem(COOKIE_KEY)).toBeNull();
    expect(result.current.error).toBeTruthy();
    expect(result.current.schedules).toEqual([]);
    expect(result.current.loading).toBe(false);
  });

  it('cookie が無い場合は fetch せずエラーを出し onUnauthorized は呼ばない', async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    const onUnauthorized = vi.fn();
    const { result } = renderHook(() => useShifts(onUnauthorized));

    await act(async () => {
      await result.current.fetchShifts(2026, 3);
    });

    expect(fetchMock).not.toHaveBeenCalled();
    expect(onUnauthorized).not.toHaveBeenCalled();
    expect(result.current.error).toBe('ログインしてください');
  });

  it('401 以外のエラーでは onUnauthorized を呼ばず cookie を保持する', async () => {
    sessionStorage.setItem(COOKIE_KEY, 'dummy-cookie');
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: false,
        status: 500,
        json: async () => ({ error: 'サーバーエラー' }),
      })
    );
    const onUnauthorized = vi.fn();
    const { result } = renderHook(() => useShifts(onUnauthorized));

    await act(async () => {
      await result.current.fetchShifts(2026, 3);
    });

    expect(onUnauthorized).not.toHaveBeenCalled();
    expect(sessionStorage.getItem(COOKIE_KEY)).toBe('dummy-cookie');
    expect(result.current.error).toBeTruthy();
  });
});
