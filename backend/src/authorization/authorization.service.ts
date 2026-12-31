import { Injectable, UnauthorizedException } from '@nestjs/common';
import { DataSource } from 'typeorm';

@Injectable()
export class AuthorizationService {
  constructor(private readonly dataSource: DataSource) {}

  async userCanAccessModule(userId: number, moduleName: string) {
    const [result] = await this.dataSource.query<
      { userExists: boolean; allowed: boolean }[]
    >(
      `SELECT
         EXISTS (SELECT 1 FROM users u WHERE u.id = $1) AS "userExists",
         EXISTS (
           SELECT 1
           FROM user_roles ur
           INNER JOIN permissions p ON p.role_id = ur.role_id
           INNER JOIN modules m ON m.id = p.module_id
           WHERE ur.user_id = $1
             AND lower(btrim(m.name)) = lower(btrim($2))
         ) AS allowed`,
      [userId, moduleName],
    );

    if (!result?.userExists) {
      throw new UnauthorizedException('Unknown x-user-id');
    }
    return result.allowed;
  }
}
