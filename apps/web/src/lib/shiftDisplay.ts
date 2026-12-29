import type { ShiftDetail } from '@rakushifu/core';

export function formatHours(hours: number): string {
  const minutes = Math.round(hours * 60);
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return m === 0 ? `${h}時間` : `${h}時間${m}分`;
}

/** core の勤務時刻は 0 埋め済みの HH:mm。 */
export function formatEnd({ startTime, endTime }: ShiftDetail): string {
  return endTime <= startTime ? `翌${endTime}` : endTime;
}
