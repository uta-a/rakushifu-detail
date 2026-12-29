import { useState } from 'react';
import { AlertCircle, Eye, EyeOff } from 'lucide-react';
import { Button } from './ui/button';
import { Card, CardContent, CardHeader } from './ui/card';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { Alert, AlertDescription } from './ui/alert';
import { ThemeToggle } from './ThemeToggle';

interface LoginFormProps {
  onLoginSuccess: () => void;
}

export function LoginForm({ onLoginSuccess }: LoginFormProps) {
  const [employeeId, setEmployeeId] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const res = await fetch('/api/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ employeeCode: employeeId, password }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'ログインに失敗しました');
      }

      sessionStorage.setItem('rakushifu-cookies', data.cookies);
      onLoginSuccess();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'エラーが発生しました');
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="bg-muted/30 flex min-h-dvh flex-col px-4 py-4 sm:px-6">
      <div className="mx-auto flex w-full max-w-7xl items-center justify-between lg:px-2">
        <h1 className="text-base font-semibold tracking-tight sm:text-lg">らくしふツール</h1>
        <ThemeToggle />
      </div>
      <div className="mx-auto my-auto w-full max-w-[26rem] space-y-5 py-8 sm:pb-16">
        <Card>
          <CardHeader>
            <h2 className="text-lg font-semibold tracking-tight sm:text-xl">らくしふにログイン</h2>
          </CardHeader>
          <CardContent padding="below-header">
            <form onSubmit={handleSubmit} className="space-y-5">
              <div className="space-y-2">
                <Label htmlFor="employeeId">従業員ID</Label>
                <Input
                  id="employeeId"
                  type="text"
                  autoComplete="username"
                  value={employeeId}
                  onChange={(e) => setEmployeeId(e.target.value)}
                  aria-invalid={!!error || undefined}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="password">パスワード</Label>
                <div className="relative">
                  <Input
                    id="password"
                    className="pr-12"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    aria-invalid={!!error || undefined}
                    required
                  />
                  <Button
                    type="button"
                    size="icon"
                    variant="ghost"
                    className="text-muted-foreground absolute top-0 right-0"
                    aria-label={showPassword ? 'パスワードを隠す' : 'パスワードを表示'}
                    onClick={() => setShowPassword(!showPassword)}
                  >
                    {showPassword ? <EyeOff aria-hidden="true" /> : <Eye aria-hidden="true" />}
                  </Button>
                </div>
              </div>

              {error && (
                <Alert variant="destructive">
                  <AlertCircle aria-hidden="true" />
                  <AlertDescription>{error}</AlertDescription>
                </Alert>
              )}

              <Button type="submit" disabled={loading} className="w-full">
                {loading ? 'ログイン中…' : 'ログイン'}
              </Button>
            </form>
          </CardContent>
        </Card>

        {/* autoComplete を付けているので、保存しないのが「このツール」であることを明示する。
          ブラウザのパスワードマネージャによる保存は別で、こちらでは制御できない */}
        <p className="text-muted-foreground text-center text-xs leading-relaxed text-pretty">
          このツールは従業員IDとパスワードを保存しません。
          <br />
          タブを閉じるとログイン状態が解除されます。
        </p>
      </div>
    </main>
  );
}
