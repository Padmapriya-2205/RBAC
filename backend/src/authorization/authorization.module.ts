import { Module } from '@nestjs/common';
import { AuthorizationService } from './authorization.service';
import { ModuleAuthorizationGuard } from './module-authorization.guard';

@Module({
  providers: [AuthorizationService, ModuleAuthorizationGuard],
  exports: [AuthorizationService, ModuleAuthorizationGuard],
})
export class AuthorizationModule {}
