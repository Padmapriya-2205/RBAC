import { Controller, Get, Param, UseGuards } from '@nestjs/common';
import { ModuleAuthorizationGuard } from '../authorization/module-authorization.guard';
import {
  checkModuleAccess,
  checkModuleAccessParam,
} from '../authorization/require-module.decorator';

@Controller('protected')
@UseGuards(ModuleAuthorizationGuard)
export class ProtectedController {
  @Get('users')
  @checkModuleAccess('users')
  users() {
    return { module: 'Users', message: 'Access granted' };
  }

  @Get('products')
  @checkModuleAccess('products')
  products() {
    return { module: 'Products', message: 'Access granted' };
  }

  @Get('orders')
  @checkModuleAccess('orders')
  orders() {
    return 'admin can only access this';
  }

  @Get('payments')
  @checkModuleAccess('payments')
  payments() {
    return { module: 'Payments', message: 'Access granted' };
  }

  @Get('reports')
  @checkModuleAccess('reports')
  reports() {
    return { module: 'Reports', message: 'Access granted' };
  }

  @Get('modules/:moduleName')
  @checkModuleAccessParam('moduleName')
  checkDynamicModule(@Param('moduleName') moduleName: string) {
    return { module: moduleName, message: 'Access granted' };
  }
}
