import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { DataSource, EntityManager } from 'typeorm';
import { GrantPermissionsDto } from './dto/grant-permissions.dto';

@Injectable()
export class PermissionsService {
  constructor(private readonly dataSource: DataSource) {}

  async grant(roleId: number, dto: GrantPermissionsDto) {
    return this.dataSource.transaction(async (manager) => {
      await this.assertRoleExists(manager, roleId);
      await this.assertModulesExist(manager, dto.moduleIds);
      if (dto.moduleIds.length > 0) {
        await manager.query(
          `INSERT INTO permissions (role_id, module_id)
           SELECT $1, requested.module_id
           FROM unnest($2::int[]) AS requested(module_id)
           ON CONFLICT (role_id, module_id) DO NOTHING`,
          [roleId, dto.moduleIds],
        );
      }
      return this.listForRole(manager, roleId);
    });
  }

  async listForRoleId(roleId: number) {
    await this.assertRoleExists(this.dataSource.manager, roleId);
    return this.listForRole(this.dataSource.manager, roleId);
  }

  listAll() {
    return this.dataSource.query(
      `SELECT p.role_id AS "roleId", r.name AS "roleName",
              p.module_id AS "moduleId", m.name AS "moduleName"
       FROM permissions p
       INNER JOIN roles r ON r.id = p.role_id
       INNER JOIN modules m ON m.id = p.module_id
       ORDER BY r.name, m.name`,
    );
  }

  async revoke(roleId: number, moduleId: number) {
    const deleted = await this.dataSource.query(
      `DELETE FROM permissions
       WHERE role_id = $1 AND module_id = $2
       RETURNING id`,
      [roleId, moduleId],
    );
    if (deleted.length === 0) {
      throw new NotFoundException('Role-module permission not found');
    }
    return { roleId, moduleId, revoked: true };
  }

  private async assertRoleExists(manager: EntityManager, roleId: number) {
    const [role] = await manager.query<{ id: number }[]>(
      'SELECT id FROM roles WHERE id = $1',
      [roleId],
    );
    if (!role) throw new NotFoundException('Role not found');
  }

  private async assertModulesExist(
    manager: EntityManager,
    moduleIds: number[],
  ) {
    if (moduleIds.length === 0) return;
    const rows = await manager.query<{ id: number }[]>(
      'SELECT id FROM modules WHERE id = ANY($1::int[])',
      [moduleIds],
    );
    const found = new Set(rows.map((module) => module.id));
    const missing = moduleIds.filter((id) => !found.has(id));
    if (missing.length > 0) {
      throw new BadRequestException(`Unknown module IDs: ${missing.join(', ')}`);
    }
  }

  private async listForRole(manager: EntityManager, roleId: number) {
    return manager.query(
      `SELECT p.role_id AS "roleId", r.name AS "roleName",
              p.module_id AS "moduleId", m.name AS "moduleName"
       FROM permissions p
       INNER JOIN roles r ON r.id = p.role_id
       INNER JOIN modules m ON m.id = p.module_id
       WHERE p.role_id = $1
       ORDER BY m.name`,
      [roleId],
    );
  }
}
