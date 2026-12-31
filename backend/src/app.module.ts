import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { DashboardModule } from './dashboard/dashboard.module';
import { ModulesModule } from './modules/modules.module';
import { PermissionsModule } from './permissions/permissions.module';
import { ProtectedModule } from './protected/protected.module';
import { RolesModule } from './roles/roles.module';
import { UsersModule } from './users/users.module';
import { AuthorizationModule } from './authorization/authorization.module';

const dbPassword = process.env.DB_PASSWORD;
if (!dbPassword) {
  throw new Error(
    'DB_PASSWORD is missing. Set it in backend/.env or the project-root .env file.',
  );
}
const dbDatabase = process.env.DB_DATABASE?.trim();
if (!dbDatabase) {
  throw new Error(
    'DB_DATABASE is missing. Set it to the name of your existing PostgreSQL database.',
  );
}

@Module({
  imports: [
    TypeOrmModule.forRoot({
      type: 'postgres',
      host: process.env.DB_HOST ?? 'localhost',
      port: Number(process.env.DB_PORT ?? 5432),
      username: process.env.DB_USERNAME ?? 'postgres',
      password: dbPassword,
      database: dbDatabase,
      autoLoadEntities: true,
      synchronize: false,
    }),
    UsersModule,
    RolesModule,
    ModulesModule,
    PermissionsModule,
    AuthorizationModule,
    ProtectedModule,
    DashboardModule,
  ],
})
export class AppModule {}
