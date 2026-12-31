import { Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';

@Injectable()
export class DashboardService {
  constructor(private readonly dataSource: DataSource) {}

  async summary() {
    const [counts] = await this.dataSource.query<
      {
        users: number;
        roles: number;
        modules: number;
        permissions: number;
      }[]
    >(
      `SELECT
         (SELECT COUNT(*)::int FROM users) AS users,
         (SELECT COUNT(*)::int FROM roles) AS roles,
         (SELECT COUNT(*)::int FROM modules) AS modules,
         (SELECT COUNT(*)::int FROM permissions) AS permissions`,
    );
    return counts;
  }
}
