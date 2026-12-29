'use client';

import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import {
  useGoogleLogin,
  useResendRegistrationOtp,
  useSendRegistrationOtp,
  useVerifyRegistrationOtp,
} from '@/hooks/use-auth';
import { GoogleSignInButton } from '@/components/auth/google-sign-in-button';
import { OtpVerifyForm } from '@/components/auth/otp-verify-form';
import { SessionLimitChoice } from '@/components/auth/session-limit-choice';
import { BrandLogo } from '@/components/brand/brand-logo';
import { LEGAL_ENTITY } from '@/config/legal';
import { useT } from '@/i18n/i18n-provider';

function resolveSafeNextPath(raw: string | null): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed.startsWith('/') || trimmed.startsWith('//')) return null;
  return trimmed;
}

export default function RegisterPage() {
  const t = useT();
  const [ready, setReady] = useState(false);
  useEffect(() => setReady(true), []);
  const router = useRouter();
  const searchParams = useSearchParams();
  const invitationId = searchParams.get('invite') || undefined;
  const nextPath = resolveSafeNextPath(searchParams.get('next'));
  const sendOtp = useSendRegistrationOtp();
  const resendOtp = useResendRegistrationOtp();
  const verifyOtp = useVerifyRegistrationOtp();
  const googleLogin = useGoogleLogin();

  const [step, setStep] = useState<'form' | 'otp'>('form');
  const [registrationId, setRegistrationId] = useState<string | null>(null);
  const [resendAfter, setResendAfter] = useState(60);
  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    organizationName: '',
  });

  function update(field: string, value: string) {
    setForm((f) => ({ ...f, [field]: value }));
  }

  function destinationAfterAuth(user: { accountScope?: string | null }) {
    if (invitationId || user.accountScope === 'WORK_ONLY') return '/work-management/my';
    return nextPath ?? '/overview';
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    sendOtp.mutate(
      { ...form, organizationName: invitationId ? undefined : form.organizationName, invitationId },
      {
        onSuccess: (data) => {
          setRegistrationId(data.registrationId);
          setResendAfter(data.resendAfterSeconds || 60);
          setStep('otp');
        },
      },
    );
  }

  const formPending = sendOtp.isPending || googleLogin.isPending;
  const otpPending = verifyOtp.isPending || resendOtp.isPending;
  const formError =
    (sendOtp.isError && (sendOtp.error as Error).message) ||
    (googleLogin.isError && (googleLogin.error as Error).message) ||
    null;
  const otpError =
    (verifyOtp.isError && (verifyOtp.error as Error).message) ||
    (resendOtp.isError && (resendOtp.error as Error).message) ||
    null;

  return (
    <Card className="w-full max-w-md">
      <CardHeader className="text-center">
        <div className="flex justify-center mb-2">
          <BrandLogo href={null} size={56} showWordmark={false} priority />
        </div>
        <CardTitle>
          {step === 'otp'
            ? t('auth.verifyEmailTitle')
            : invitationId
              ? 'Đăng ký cộng tác miễn phí'
              : t('auth.registerSpa')}
        </CardTitle>
        <CardDescription>
          {step === 'otp'
            ? t('auth.verifyEmailDescription')
            : invitationId
              ? 'Tạo tài khoản miễn phí để nhận việc được công ty mời. Bạn không cần mua gói riêng.'
              : t('auth.registerFormDescription')}
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {step === 'form' ? (
          <>
            <GoogleSignInButton
              disabled={formPending}
              label={t('auth.continueGoogle')}
              onCredential={(idToken) => {
                googleLogin.mutate(
                  { idToken, invitationId },
                  {
                    onSuccess: (data) => router.replace(destinationAfterAuth(data.user)),
                  },
                );
              }}
            />
            <div className="relative py-1">
              <div className="absolute inset-0 flex items-center">
                <span className="w-full border-t border-border" />
              </div>
              <div className="relative flex justify-center text-xs uppercase">
                <span className="bg-card px-2 text-muted-foreground">{t('auth.orEmail')}</span>
              </div>
            </div>
            <form onSubmit={handleSubmit} className="space-y-4">
              <fieldset disabled={!ready} className="contents">
                {!invitationId && (
                  <div className="space-y-2">
                    <Label htmlFor="org">{t('auth.spaName')}</Label>
                    <Input
                      id="org"
                      value={form.organizationName}
                      onChange={(e) => update('organizationName', e.target.value)}
                      required
                    />
                  </div>
                )}
                <div className="space-y-2">
                  <Label htmlFor="name">{t('auth.name')}</Label>
                  <Input
                    id="name"
                    value={form.name}
                    onChange={(e) => update('name', e.target.value)}
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="email">{t('auth.email')}</Label>
                  <Input
                    id="email"
                    type="email"
                    value={form.email}
                    onChange={(e) => update('email', e.target.value)}
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="password">{t('auth.passwordHint')}</Label>
                  <Input
                    id="password"
                    type="password"
                    minLength={8}
                    value={form.password}
                    onChange={(e) => update('password', e.target.value)}
                    required
                  />
                </div>
                {formError && <p className="text-sm text-destructive">{formError}</p>}
                <p
                  data-register-legal-notice="1"
                  className="rounded-md border border-white/10 bg-white/5 px-3 py-2 text-xs leading-relaxed text-muted-foreground"
                >
                  Bằng việc đăng ký tài khoản (qua Email hoặc Google), bạn xác nhận đã đọc và đồng ý
                  với{' '}
                  <Link href="/terms" className="text-[#F97316] underline underline-offset-2">
                    Điều khoản sử dụng
                  </Link>
                  ,{' '}
                  <Link href="/privacy" className="text-[#F97316] underline underline-offset-2">
                    Chính sách bảo mật
                  </Link>{' '}
                  và{' '}
                  <Link
                    href="/service-delivery-policy"
                    className="text-[#F97316] underline underline-offset-2"
                  >
                    Chính sách cung cấp dịch vụ
                  </Link>{' '}
                  của <strong className="text-white">{LEGAL_ENTITY.companyName}</strong> (MST:{' '}
                  {LEGAL_ENTITY.taxId}).
                </p>
                <Button type="submit" className="w-full" disabled={formPending}>
                  {sendOtp.isPending ? t('auth.sendingOtp') : t('auth.register')}
                </Button>
              </fieldset>
            </form>
          </>
        ) : (
          registrationId && (
            <OtpVerifyForm
              key={registrationId}
              email={form.email}
              resendAfterSeconds={resendAfter}
              pending={otpPending}
              error={otpError}
              onVerify={(otp) => {
                verifyOtp.mutate(
                  { registrationId, otp },
                  {
                    onSuccess: (data) => router.replace(destinationAfterAuth(data.user)),
                  },
                );
              }}
              onResend={() => {
                resendOtp.mutate(
                  { registrationId },
                  {
                    onSuccess: (data) => {
                      setRegistrationId(data.registrationId);
                      setResendAfter(data.resendAfterSeconds || 60);
                      verifyOtp.reset();
                    },
                  },
                );
              }}
              onBack={() => {
                setStep('form');
                setRegistrationId(null);
                sendOtp.reset();
                verifyOtp.reset();
                resendOtp.reset();
              }}
            />
          )
        )}
        <SessionLimitChoice
          error={googleLogin.error}
          onSuccess={(user) => router.replace(destinationAfterAuth(user))}
        />
        <p className="mt-4 text-center text-sm text-muted-foreground">
          {t('auth.hasAccount')}{' '}
          <Link
            href={
              invitationId
                ? '/login?invite=' + encodeURIComponent(invitationId)
                : nextPath
                  ? '/login?next=' + encodeURIComponent(nextPath)
                  : '/login'
            }
            className="text-primary hover:underline"
          >
            {t('auth.login')}
          </Link>
        </p>
      </CardContent>
    </Card>
  );
}
