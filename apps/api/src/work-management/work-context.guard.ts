import { CanActivate, ExecutionContext, Injectable } from '@nestjs/common';
import type { AuthUser } from '../common/interfaces/auth-user.interface';
import { WorkWorkspaceService } from './work-workspace.service';

/** This header only scopes Work Management; other modules keep the primary account context. */
@Injectable()
export class WorkContextGuard implements CanActivate {
  constructor(private readonly workspaces: WorkWorkspaceService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<{
      user: AuthUser;
      headers: Record<string, string | string[] | undefined>;
    }>();
    request.user = await this.workspaces.resolveContext(
      request.user,
      request.headers['x-work-workspace'],
    );
    return true;
  }
}
