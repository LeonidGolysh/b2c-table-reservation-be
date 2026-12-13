import { CanActivate, ExecutionContext, Injectable } from '@nestjs/common';
import { AccountKind } from '../enum/account-kind.enum';
import {
  AuthUser,
  RequestWithUser,
} from '../strategies/jwt/interface/user.request.interface';
import { AuthGuard } from '@nestjs/passport';

function hasKind(context: ExecutionContext, kind: AccountKind): boolean {
  const { user } = context.switchToHttp().getRequest<RequestWithUser>();

  return user?.kind === kind;
}

// Use after JwtAuthGuard. Allows customer accounts (users table) only.
@Injectable()
export class CustomerGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    return hasKind(context, AccountKind.USER);
  }
}

// Use after JwtAuthGuard. Allows any business account (workers table).
@Injectable()
export class WorkerGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    return hasKind(context, AccountKind.WORKER);
  }
}

@Injectable()
export class OptionalJwtAuthGuard extends AuthGuard('jwt') {
  handleRequest<TUser = any>(
    err: unknown,
    user: TUser,
    info: unknown,
    context: ExecutionContext,
    status?: any,
  ): TUser {
    if (err) {
      throw err;
    }

    if (info || !user) {
      return null as TUser;
    }

    return user;
  }
}
