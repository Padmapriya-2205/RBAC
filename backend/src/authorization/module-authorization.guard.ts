import {
  BadRequestException,
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { AuthorizationService } from './authorization.service';
import {
  CHECK_MODULE_ACCESS,
  CHECK_MODULE_ACCESS_PARAM,
} from './require-module.decorator';

@Injectable()
export class ModuleAuthorizationGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly authorizationService: AuthorizationService,
  ) {}

  async canActivate(context: ExecutionContext) {
    const fixedModule = this.reflector.getAllAndOverride<string>(
      CHECK_MODULE_ACCESS,
      [context.getHandler(), context.getClass()],
    );
    const moduleParameter = this.reflector.getAllAndOverride<string>(
      CHECK_MODULE_ACCESS_PARAM,
      [context.getHandler(), context.getClass()],
    );
    if (!fixedModule && !moduleParameter) return true;

    if (process.env.NODE_ENV !== 'development') {
      throw new UnauthorizedException(
        'Development user-header authorization is enabled only in development',
      );
    }

    const request = context.switchToHttp().getRequest<{
      headers: Record<string, string | string[] | undefined>;
      params: Record<string, string | undefined>;
    }>();
    const moduleFromParam = moduleParameter
      ? request.params[moduleParameter]
      : undefined;
    const requiredModule = fixedModule ?? moduleFromParam;
    if (typeof requiredModule !== 'string' || !requiredModule.trim()) {
      throw new BadRequestException('A module name is required');
    }

    const rawUserId = request.headers['x-user-id'];
    if (typeof rawUserId !== 'string' || !/^[1-9]\d*$/.test(rawUserId)) {
      throw new UnauthorizedException('Provide a valid x-user-id header');
    }

    const userId = Number(rawUserId);
    if (!Number.isSafeInteger(userId) || userId > 2147483647) {
      throw new UnauthorizedException('Provide a valid x-user-id header');
    }

    const allowed = await this.authorizationService.userCanAccessModule(
      userId,
      requiredModule,
    );
    if (!allowed) {
      throw new ForbiddenException(
        `User does not have access to the ${requiredModule} module`,
      );
    }
    return true;
  }
}
