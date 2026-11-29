import {
  CallHandler,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  NestInterceptor,
} from '@nestjs/common';
import type { AuthUser } from '../common/interfaces/auth-user.interface';
import { Observable } from 'rxjs';
@Injectable()
export class WorkIdentityScopeInterceptor implements NestInterceptor {
  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const req = context
      .switchToHttp()
      .getRequest<{ user?: AuthUser; originalUrl?: string; url?: string; method?: string }>();
    if (req.user?.accountScope !== 'WORK_ONLY') return next.handle();
    const path = (req.originalUrl || req.url || '').split('?')[0]!.replace(/^\/api\/v1/, '');
    if (
      ['/auth', '/work-management', '/work-workspaces'].some(
        (p) => path === p || path.startsWith(p + '/'),
      )
    )
      return next.handle();
    if (
      req.method === 'GET' &&
      ['/billing/subscription', '/billing/entitlements', '/billing/trial/status'].includes(path)
    )
      return next.handle();
    throw new ForbiddenException({
      code: 'WORK_ONLY_ACCESS',
      message: 'Tài khoản cộng tác chỉ được sử dụng Công việc và Dự án được chia sẻ.',
      redirectTo: '/work-management/my',
    });
  }
}
