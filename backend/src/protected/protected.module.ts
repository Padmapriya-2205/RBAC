import { Module } from '@nestjs/common';
import { AuthorizationModule } from '../authorization/authorization.module';
import { ProtectedController } from './protected.controller';

@Module({
  imports: [AuthorizationModule],
  controllers: [ProtectedController],
})
export class ProtectedModule {}
