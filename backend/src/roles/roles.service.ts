import { Injectable, NotFoundException } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { rethrowDatabaseError } from '../common/db-errors';
import { RoleNameDto } from './dto/role-name.dto';

@Injectable()
export class RolesService {
  constructor(private readonly dataSource: DataSource) {}

  async create(dto: RoleNameDto) {
    try {
      const [role] = await this.dataSource.query(
        'INSERT INTO roles (name) VALUES ($1) RETURNING id, name',
        [dto.name],
      );
      return { ...role, modules: [] };
    } catch (error) {
      rethrowDatabaseError(error, 'role');
    }
  }

  findAll() {
    return this.dataSource.query(
      `SELECT r.id, r.name,
              COALESCE(
                jsonb_agg(DISTINCT jsonb_build_object('id', m.id, 'name', m.name))
                  FILTER (WHERE m.id IS NOT NULL),
                '[]'::jsonb
              ) AS modules
       FROM roles r
       LEFT JOIN permissions p ON p.role_id = r.id
       LEFT JOIN modules m ON m.id = p.module_id
       GROUP BY r.id, r.name
       ORDER BY r.name`,
    );
  }

  async findOne(id: number) {
    const [role] = await this.dataSource.query(
      'SELECT id, name FROM roles WHERE id = $1',
      [id],
    );
    if (!role) throw new NotFoundException('Role not found');
    return { ...role, modules: await this.listModules(id) };
  }

  async update(id: number, dto: RoleNameDto) {
    try {
      const [role] = await this.dataSource.query(
        'UPDATE roles SET name = $1 WHERE id = $2 RETURNING id, name',
        [dto.name, id],
      );
      if (!role) throw new NotFoundException('Role not found');
      return role;
    } catch (error) {
      rethrowDatabaseError(error, 'role');
    }
  }

  async remove(id: number) {
    const deleted = await this.dataSource.query(
      'DELETE FROM roles WHERE id = $1 RETURNING id',
      [id],
    );
    if (deleted.length === 0) throw new NotFoundException('Role not found');
  }

  async listModules(id: number) {
    const [role] = await this.dataSource.query(
      'SELECT id FROM roles WHERE id = $1',
      [id],
    );
    if (!role) throw new NotFoundException('Role not found');
    return this.dataSource.query(
      `SELECT m.id, m.name
       FROM permissions p
       INNER JOIN modules m ON m.id = p.module_id
       WHERE p.role_id = $1
       ORDER BY m.name`,
      [id],
    );
  }
}
