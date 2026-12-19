'use client';

import { useState } from 'react';
import { Plug, Unplug, FlaskConical } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { LoadingState, ErrorState } from '@/components/shared/page-state';
import {
  useIntegrations,
  useConnectIntegration,
  useTestIntegration,
  useDisconnectIntegration,
  INTEGRATION_FIELDS,
} from '@/hooks/use-integrations';
import {
  INTEGRATION_STATUS_LABELS,
  type IntegrationItem,
  type IntegrationProvider,
} from '@/types/automation-messaging';
import { cn } from '@/lib/utils';
import Link from 'next/link';
import { useWorkspaceReadiness } from '@/hooks/use-queries';
import { useT } from '@/i18n/i18n-provider';

function statusVariant(status: IntegrationItem['status']): 'default' | 'secondary' | 'outline' {
  if (status === 'CONNECTED' || status === 'ACTIVE') return 'default';
  if (status === 'ERROR') return 'outline';
  return 'secondary';
}

export function IntegrationsPanel() {
  const t = useT();
  const { data, isLoading, isError, refetch } = useIntegrations();
  const readiness = useWorkspaceReadiness();
  const connect = useConnectIntegration();
  const test = useTestIntegration();
  const disconnect = useDisconnectIntegration();
  const [connecting, setConnecting] = useState<IntegrationProvider | null>(null);
  const [credentials, setCredentials] = useState<Record<string, string>>({});

  if (isLoading) return <LoadingState message={t('common.loading')} />;
  if (isError) return <ErrorState onRetry={refetch} />;

  const items = data ?? [];

  function openConnect(item: IntegrationItem) {
    setConnecting(item.provider);
    const fields = INTEGRATION_FIELDS[item.provider];
    setCredentials(Object.fromEntries(fields.map((f) => [f.key, ''])));
  }

  return (
    <>
      <div className="mb-4 space-y-1.5 rounded-lg border border-amber-500/30 bg-amber-500/10 p-3 text-xs">
        <p className="font-medium">Kết nối kênh vận hành thật của không gian làm việc</p>
        <p className="text-muted-foreground">
          Các thẻ bên dưới chỉ lưu thông số cấu hình tham chiếu. Để đăng bài, gửi tin và chạy chiến
          dịch thật, hãy kết nối từng kênh tại đúng phân hệ:
        </p>
        <div className="flex flex-wrap gap-3 pt-0.5 font-medium text-primary">
          <Link href="/auto-post?tab=channels" className="underline underline-offset-2">
            Fanpage Auto-Post
          </Link>
          <Link href="/automation?tab=channels" className="underline underline-offset-2">
            Messenger &amp; Zalo OA
          </Link>
          <Link href="/email-marketing" className="underline underline-offset-2">
            Email Domain
          </Link>
          <Link href="/ads" className="underline underline-offset-2">
            Meta / Google Ads
          </Link>
          <Link href="/chatbot" className="underline underline-offset-2">
            Tri thức Chatbot / RAG
          </Link>
        </div>
        {readiness.data?.warnings.map((w) => (
          <p key={w} className="text-amber-700 dark:text-amber-300">
            {w}
          </p>
        ))}
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        {items.map((item) => (
          <Card key={item.provider}>
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between gap-2">
                <CardTitle className="text-base">{item.label}</CardTitle>
                <Badge
                  variant={statusVariant(item.status)}
                  className={item.status === 'ERROR' ? 'border-destructive text-destructive' : ''}
                >
                  {INTEGRATION_STATUS_LABELS[item.status]}
                </Badge>
              </div>
            </CardHeader>
            <CardContent className="space-y-3">
              {item.maskedHint && (
                <p className="text-xs text-muted-foreground">Tài khoản: {item.maskedHint}</p>
              )}
              <p className="text-xs text-muted-foreground">
                Cấu hình tham chiếu cục bộ (credentials mã hóa trên server) — hãy kết nối kênh thật
                tại Tự động hóa, Đăng bài Fanpage, Email hoặc Quảng cáo.
              </p>
              <div className="flex flex-wrap gap-2">
                <Button size="sm" variant="outline" onClick={() => openConnect(item)}>
                  <Plug className="h-3.5 w-3.5 mr-1" />
                  Cấu hình
                </Button>
                {item.status === 'CONNECTED' && (
                  <>
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={test.isPending}
                      onClick={() => test.mutate(item.provider)}
                    >
                      <FlaskConical className="h-3.5 w-3.5 mr-1" />
                      Test
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      className="text-destructive"
                      disabled={disconnect.isPending}
                      onClick={() => disconnect.mutate(item.provider)}
                    >
                      <Unplug className="h-3.5 w-3.5 mr-1" />
                      Ngắt
                    </Button>
                  </>
                )}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <Dialog open={!!connecting} onOpenChange={(o) => !o && setConnecting(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              Cấu hình {items.find((i) => i.provider === connecting)?.label}
            </DialogTitle>
          </DialogHeader>
          {connecting && (
            <div className="space-y-3">
              {INTEGRATION_FIELDS[connecting].map((field) => (
                <div key={field.key} className="space-y-1">
                  <Label>{field.label}</Label>
                  <Input
                    type={field.type ?? 'text'}
                    value={credentials[field.key] ?? ''}
                    onChange={(e) => setCredentials((c) => ({ ...c, [field.key]: e.target.value }))}
                    placeholder="Nhập để test mock connect..."
                  />
                </div>
              ))}
              <p className={cn('text-xs text-muted-foreground')}>
                API key sẽ được mã hóa bằng ENCRYPTION_KEY trước khi lưu DB.
              </p>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setConnecting(null)}>
              Hủy
            </Button>
            <Button
              disabled={!connecting || connect.isPending}
              onClick={() => {
                if (!connecting) return;
                connect.mutate(
                  { provider: connecting, credentials },
                  { onSuccess: () => setConnecting(null) },
                );
              }}
            >
              {connect.isPending ? 'Đang lưu...' : 'Lưu (mock connect)'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
