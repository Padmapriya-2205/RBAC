import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { DataSource, EntityManager } from 'typeorm';
import { rethrowDatabaseError } from '../common/db-errors';
import { AssignRolesDto } from './dto/assign-roles.dto';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';

type UserRole = { id: number; name: string };
type UserRow = { id: number; name: string };

@Injectable()
export class UsersService {
  constructor(private readonly dataSource: DataSource) {}

  async create(dto: CreateUserDto) {
    try {
      console.log('Creating user with DTO:', dto);
      return await this.dataSource.transaction(async (manager) => {
        const [user] = await manager.query<UserRow[]>(
          'INSERT INTO users (name) VALUES ($1) RETURNING id, name',
          [dto.name],
        );
        const roleIds = dto.roleIds ?? [];
        await this.assertRolesExist(manager, roleIds);
        await this.insertRoles(manager, user.id, roleIds);
        return { ...user, roles: await this.listRoles(manager, user.id) };
      });
    } catch (error) {
      rethrowDatabaseError(error, 'user');
    }
  }

  async findAll() {
    return this.dataSource.query(
      `SELECT u.id, u.name,
              COALESCE(
                jsonb_agg(DISTINCT jsonb_build_object('id', r.id, 'name', r.name))
                  FILTER (WHERE r.id IS NOT NULL),
                '[]'::jsonb
              ) AS roles
       FROM users u
       LEFT JOIN user_roles ur ON ur.user_id = u.id
       LEFT JOIN roles r ON r.id = ur.role_id
       GROUP BY u.id, u.name
       ORDER BY u.id`,
    );
  }

  async findOne(id: number) {
    const [user] = await this.dataSource.query<UserRow[]>(
      'SELECT id, name FROM users WHERE id = $1',
      [id],
    );
    if (!user) throw new NotFoundException('User not found');
    return { ...user, roles: await this.listRoles(this.dataSource.manager, id) };
  }

  async update(id: number, dto: UpdateUserDto) {
    const [user] = await this.dataSource.query<UserRow[]>(
      'UPDATE users SET name = $1 WHERE id = $2 RETURNING id, name',
      [dto.name, id],
    );
    if (!user) throw new NotFoundException('User not found');
    return user;
  }

  async remove(id: number) {
    const result = await this.dataSource.query(
      'DELETE FROM users WHERE id = $1 RETURNING id',
      [id],
    );
    if (result.length === 0) throw new NotFoundException('User not found');
  }

  async listRolesForUser(userId: number) {
    await this.assertUserExists(this.dataSource.manager, userId);
    return this.listRoles(this.dataSource.manager, userId);
  }

  async addRoles(userId: number, dto: AssignRolesDto) {
    return this.dataSource.transaction(async (manager) => {
      await this.assertUserExists(manager, userId);
      await this.assertRolesExist(manager, dto.roleIds);
      await this.insertRoles(manager, userId, dto.roleIds);
      return this.listRoles(manager, userId);
    });
  }

  async removeRole(userId: number, roleId: number) {
    await this.assertUserExists(this.dataSource.manager, userId);
    const [role] = await this.dataSource.query<{ id: number }[]>(
      'SELECT id FROM roles WHERE id = $1',
      [roleId],
    );
    if (!role) throw new NotFoundException('Role not found');
    const deleted = await this.dataSource.query(
      'DELETE FROM user_roles WHERE user_id = $1 AND role_id = $2 RETURNING id',
      [userId, roleId],
    );
    if (deleted.length === 0) {
      throw new NotFoundException('User role assignment not found');
    }
    return { userId, removedRoleId: roleId };
  }

  async effectivePermissions(userId: number) {
    const [result] = await this.dataSource.query<
      {
        userId: number;
        userName: string;
        totalModules: number;
        accessibleModules: string[];
      }[]
    >(
      `SELECT u.id AS "userId",
              u.name AS "userName",
              COUNT(DISTINCT m.id)::int AS "totalModules",
              COALESCE(
                ARRAY_AGG(DISTINCT m.name ORDER BY m.name)
                  FILTER (WHERE m.id IS NOT NULL),
                ARRAY[]::varchar[]
              ) AS "accessibleModules"
       FROM users u
       LEFT JOIN user_roles ur ON ur.user_id = u.id
       LEFT JOIN permissions p ON p.role_id = ur.role_id
       LEFT JOIN modules m ON m.id = p.module_id
       WHERE u.id = $1
       GROUP BY u.id, u.name`,
      [userId],
    );
    if (!result) throw new NotFoundException('User not found');
    return result;
  }

  private async assertUserExists(manager: EntityManager, userId: number) {
    const [user] = await manager.query<{ id: number }[]>(
      'SELECT id FROM users WHERE id = $1',
      [userId],
    );
    if (!user) throw new NotFoundException('User not found');
  }

  private async assertRolesExist(manager: EntityManager, roleIds: number[]) {
    if (roleIds.length === 0) return;
    const rows = await manager.query<{ id: number }[]>(
      'SELECT id FROM roles WHERE id = ANY($1::int[])',
      [roleIds],
    );
    const found = new Set(rows.map((role) => role.id));
    const missing = roleIds.filter((id) => !found.has(id));
    if (missing.length > 0) {
      throw new BadRequestException(`Unknown role IDs: ${missing.join(', ')}`);
    }
  }

  private async insertRoles(
    manager: EntityManager,
    userId: number,
    roleIds: number[],
  ) {
    if (roleIds.length === 0) return;
    await manager.query(
      `INSERT INTO user_roles (user_id, role_id)
       SELECT $1, assigned.role_id
       FROM unnest($2::int[]) AS assigned(role_id)
       ON CONFLICT (user_id, role_id) DO NOTHING`,
      [userId, roleIds],
    );
  }

  private async listRoles(manager: EntityManager, userId: number) {
    return manager.query<UserRole[]>(
      `SELECT r.id, r.name
       FROM user_roles ur
       INNER JOIN roles r ON r.id = ur.role_id
       WHERE ur.user_id = $1
       ORDER BY r.name`,
      [userId],
    );
  }
}
