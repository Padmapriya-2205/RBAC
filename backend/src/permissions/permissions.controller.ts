import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  ParseIntPipe,
  Post,
} from '@nestjs/common';
import { GrantPermissionsDto } from './dto/grant-permissions.dto';
import { PermissionsService } from './permissions.service';

@Controller()
export class PermissionsController {
  constructor(private readonly permissionsService: PermissionsService) {}

  @Post('roles/:roleId/permissions')
  grant(
    @Param('roleId', ParseIntPipe) roleId: number,
    @Body() dto: GrantPermissionsDto,
  ) {
    return this.permissionsService.grant(roleId, dto);
  }

  @Get('roles/:roleId/permissions')
  listForRole(@Param('roleId', ParseIntPipe) roleId: number) {
    return this.permissionsService.listForRoleId(roleId);
  }

  @Get('permissions')
  listAll() {
    return this.permissionsService.listAll();
  }

  @Delete('roles/:roleId/permissions/:moduleId')
  @HttpCode(200)
  revoke(
    @Param('roleId', ParseIntPipe) roleId: number,
    @Param('moduleId', ParseIntPipe) moduleId: number,
  ) {
    return this.permissionsService.revoke(roleId, moduleId);
  }
}
