import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ModuleEntity } from '../database/entities/module.entity';
import { PermissionEntity } from '../database/entities/permission.entity';
import { RoleEntity } from '../database/entities/role.entity';
import { PermissionsController } from './permissions.controller';
import { PermissionsService } from './permissions.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([RoleEntity, ModuleEntity, PermissionEntity]),
  ],
  controllers: [PermissionsController],
  providers: [PermissionsService],
  exports: [PermissionsService],
})
export class PermissionsModule {}
