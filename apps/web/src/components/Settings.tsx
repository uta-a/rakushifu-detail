import { useState } from 'react';
import { Settings2 } from 'lucide-react';
import type { SalarySettings } from '@rakushifu/core';
import { readSalarySettings, saveSalarySettings } from '../lib/salarySettings';
import { Alert, AlertDescription } from './ui/alert';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { Popover } from './ui/popover';

/** 空文字・負値・NaN を 0 に丸める。min="0" は form 送信時しか効かないため */
function toAmount(value: string): number {
  const n = Number(value);
  return Number.isFinite(n) && n > 0 ? n : 0;
}

interface SettingsProps {
  settings: SalarySettings;
  onChange: (settings: SalarySettings) => void;
}

export function Settings({ settings, onChange }: SettingsProps) {
  const [saved, setSaved] = useState(readSalarySettings);
  const [open, setOpen] = useState(false);
  const [saveFailed, setSaveFailed] = useState(false);
  const unsaved =
    settings.hourlyRate !== saved.hourlyRate || settings.transportCost !== saved.transportCost;

  const handleSave = () => {
    try {
      saveSalarySettings(settings);
    } catch {
      setSaveFailed(true);
      return;
    }
    setSaved(settings);
    setSaveFailed(false);
    setOpen(false);
  };

  return (
    <div className="flex items-center justify-end gap-3">
      <p className="text-muted-foreground tabular flex min-w-0 flex-wrap justify-end gap-x-3 text-right text-xs leading-5 wrap-anywhere">
        <span>時給 {settings.hourlyRate.toLocaleString('ja-JP')}円</span>
        <span>交通費 {settings.transportCost.toLocaleString('ja-JP')}円/日</span>
        {unsaved && <span className="text-foreground">（未保存）</span>}
      </p>
      <Popover
        open={open}
        onOpenChange={setOpen}
        align="end"
        label="給与設定"
        trigger={
          <Button variant="outline">
            <Settings2 aria-hidden="true" />
            給与設定
          </Button>
        }
      >
        <form
          className="space-y-4"
          onSubmit={(event) => {
            event.preventDefault();
            handleSave();
          }}
        >
          <div className="space-y-2">
            <Label htmlFor="hourlyRate">時給（円）</Label>
            <Input
              id="hourlyRate"
              type="number"
              inputMode="numeric"
              min="0"
              step="any"
              className="tabular"
              value={settings.hourlyRate}
              onChange={(e) => onChange({ ...settings, hourlyRate: toAmount(e.target.value) })}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="transportCost">交通費（円/日）</Label>
            <Input
              id="transportCost"
              type="number"
              inputMode="numeric"
              min="0"
              step="any"
              className="tabular"
              value={settings.transportCost}
              onChange={(e) => onChange({ ...settings, transportCost: toAmount(e.target.value) })}
            />
          </div>
          {saveFailed && (
            <Alert variant="destructive">
              <AlertDescription>
                給与設定を保存できませんでした。ブラウザの保存設定を確認してください。
              </AlertDescription>
            </Alert>
          )}
          <Button type="submit" className="w-full">
            保存
          </Button>
        </form>
      </Popover>
    </div>
  );
}
