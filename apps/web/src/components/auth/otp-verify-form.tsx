'use client';
import { useEffect, useState } from 'react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
type Props = {
  email: string;
  resendAfterSeconds: number;
  pending: boolean;
  error: string | null;
  onVerify: (otp: string) => void;
  onResend: () => void;
  onBack: () => void;
};
export function OtpVerifyForm({
  email,
  resendAfterSeconds,
  pending,
  error,
  onVerify,
  onResend,
  onBack,
}: Props) {
  const [code, setCode] = useState('');
  const [remaining, setRemaining] = useState(resendAfterSeconds);
  useEffect(() => {
    const deadline = Date.now() + resendAfterSeconds * 1000;
    setRemaining(resendAfterSeconds);
    const timer = setInterval(
      () => setRemaining(Math.max(0, Math.ceil((deadline - Date.now()) / 1000))),
      1000,
    );
    return () => clearInterval(timer);
  }, [resendAfterSeconds]);
  return (
    <form
      className="space-y-4"
      onSubmit={(event) => {
        event.preventDefault();
        if (/^\d{6}$/.test(code) && !pending) onVerify(code);
      }}
    >
      <p className="text-sm text-muted-foreground">Nhập mã xác minh đã gửi tới {email}.</p>
      <div className="space-y-2">
        <Label htmlFor="registration-otp">Mã xác minh</Label>
        <Input
          id="registration-otp"
          value={code}
          onChange={(event) => setCode(event.target.value.replace(/\D/g, '').slice(0, 6))}
          inputMode="numeric"
          autoComplete="one-time-code"
          maxLength={6}
          pattern="[0-9]{6}"
          required
          autoFocus
          disabled={pending}
        />
      </div>
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
      <Button type="submit" className="w-full" disabled={pending || code.length !== 6}>
        {pending ? 'Đang xác minh…' : 'Xác minh và tiếp tục'}
      </Button>
      <div className="flex items-center justify-between gap-2">
        <Button type="button" size="sm" variant="outline" onClick={onBack} disabled={pending}>
          Quay lại
        </Button>
        <Button
          type="button"
          size="sm"
          variant="ghost"
          disabled={pending || remaining > 0}
          onClick={onResend}
        >
          {remaining > 0 ? 'Gửi lại sau ' + remaining + 's' : 'Gửi lại mã'}
        </Button>
      </div>
    </form>
  );
}
export default OtpVerifyForm;
