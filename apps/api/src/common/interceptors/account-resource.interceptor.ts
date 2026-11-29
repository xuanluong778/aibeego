import { CallHandler, ExecutionContext, Injectable, NestInterceptor } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { catchError, concatMap, finalize, from, map, shareReplay, throwError } from 'rxjs';
import { ACCOUNT_RESOURCE_KEY } from '../decorators/account-resource.decorator';
import { AccountResourceService } from '../services/account-resource.service';
import type { AuthUser } from '../interfaces/auth-user.interface';
@Injectable()
export class AccountResourceInterceptor implements NestInterceptor {
  constructor(
    private readonly reflector: Reflector,
    private readonly resources: AccountResourceService,
  ) {}
  async intercept(context: ExecutionContext, next: CallHandler) {
    const action = this.reflector.getAllAndOverride<string>(ACCOUNT_RESOURCE_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (!action) return next.handle();
    const req = context.switchToHttp().getRequest<{ user?: AuthUser }>();
    if (!req.user) return next.handle();
    let lease;
    try {
      lease = await this.resources.acquire(req.user, action);
    } catch (error) {
      const seconds = (
        error as { getResponse?: () => { retryAfterSeconds?: number } }
      ).getResponse?.()?.retryAfterSeconds;
      if (seconds) context.switchToHttp().getResponse().setHeader('Retry-After', String(seconds));
      throw error;
    }
    if (!lease) return next.handle();
    const timer = setInterval(
      () => {
        void this.resources.renew(lease.id).catch(() => undefined);
      },
      Math.max(10000, (this.resources.leaseSeconds * 1000) / 3),
    );
    timer.unref();
    let finishing: Promise<void> | undefined;
    const finish = () =>
      (finishing ??= (async () => {
        clearInterval(timer);
        await this.resources.release(lease.id);
      })());
    try {
      return next.handle().pipe(
        concatMap((result) => from(finish()).pipe(map(() => result))),
        catchError((error) => from(finish()).pipe(concatMap(() => throwError(() => error)))),
        finalize(() => {
          void finish().catch(() => undefined);
        }),
        // Keep the underlying operation and lease alive if the HTTP consumer disconnects.
        shareReplay({ bufferSize: 1, refCount: false }),
      );
    } catch (error) {
      await finish();
      throw error;
    }
  }
}
