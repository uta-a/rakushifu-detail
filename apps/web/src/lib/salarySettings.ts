import type { SalarySettings } from '@rakushifu/core';

const STORAGE_KEY = 'salary-settings';

export function readSalarySettings(): SalarySettings {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      const parsed = JSON.parse(saved);
      const hourlyRate = Number(parsed?.hourlyRate);
      const transportCost = Number(parsed?.transportCost);
      if (
        Number.isFinite(hourlyRate) &&
        hourlyRate >= 0 &&
        Number.isFinite(transportCost) &&
        transportCost >= 0
      ) {
        return { hourlyRate, transportCost };
      }
    }
  } catch {
    // 保存データが壊れている場合やストレージを使えない場合は既定値に戻す。
  }
  return { hourlyRate: 1200, transportCost: 0 };
}

export function saveSalarySettings(settings: SalarySettings): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
}
