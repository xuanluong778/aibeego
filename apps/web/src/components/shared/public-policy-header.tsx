import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { BrandLogo } from '@/components/brand/brand-logo';

export function PublicPolicyHeader() {
  return (
    <header className="sticky top-0 z-50 border-b border-white/10 bg-background/85 backdrop-blur-md">
      <div className="container mx-auto flex flex-wrap items-center justify-between gap-2 py-3.5 px-4 sm:px-6">
        <BrandLogo size={30} wordmark="Ai Bee Go" wordmarkClassName="text-lg sm:text-xl" />
        <div className="flex items-center gap-2 sm:gap-4">
          {/* eslint-disable-next-line @next/next/no-html-link-for-pages -- DEV tách riêng container spa_home tại "/" với buildId khác */}
          <a
            href="/"
            className="text-xs sm:text-sm font-medium text-muted-foreground hover:text-white transition-colors"
          >
            Trang chủ
          </a>
          <Link
            href="/pricing"
            className="text-xs sm:text-sm font-medium text-muted-foreground hover:text-white transition-colors"
          >
            Bảng giá
          </Link>
          <Button
            variant="outline"
            size="sm"
            className="border-white/20 bg-transparent text-white hover:bg-white/10 text-xs sm:text-sm h-8 sm:h-9 px-2.5 sm:px-3.5"
            asChild
          >
            <Link href="/login">Đăng nhập</Link>
          </Button>
        </div>
      </div>
    </header>
  );
}
