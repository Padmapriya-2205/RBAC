import { Injectable, NotFoundException } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { rethrowDatabaseError } from '../common/db-errors';
import { ModuleNameDto } from './dto/module-name.dto';

@Injectable()
export class ModulesService {
  constructor(private readonly dataSource: DataSource) {}

  async create(dto: ModuleNameDto) {
    try {
      const [module] = await this.dataSource.query(
        'INSERT INTO modules (name) VALUES ($1) RETURNING id, name',
        [dto.name],
      );
      return { ...module, roles: [] };
    } catch (error) {
      rethrowDatabaseError(error, 'module');
    }
  }

  findAll() {
    return this.dataSource.query(
      `SELECT m.id, m.name,
              COALESCE(
                jsonb_agg(DISTINCT jsonb_build_object('id', r.id, 'name', r.name))
                  FILTER (WHERE r.id IS NOT NULL),
                '[]'::jsonb
              ) AS roles
       FROM modules m
       LEFT JOIN permissions p ON p.module_id = m.id
       LEFT JOIN roles r ON r.id = p.role_id
       GROUP BY m.id, m.name
       ORDER BY m.name`,
    );
  }

  async findOne(id: number) {
    const [module] = await this.dataSource.query(
      'SELECT id, name FROM modules WHERE id = $1',
      [id],
    );
    if (!module) throw new NotFoundException('Module not found');
    const roles = await this.dataSource.query(
      `SELECT r.id, r.name
       FROM permissions p
       INNER JOIN roles r ON r.id = p.role_id
       WHERE p.module_id = $1
       ORDER BY r.name`,
      [id],
    );
    return { ...module, roles };
  }

  async update(id: number, dto: ModuleNameDto) {
    try {
      const [module] = await this.dataSource.query(
        'UPDATE modules SET name = $1 WHERE id = $2 RETURNING id, name',
        [dto.name, id],
      );
      if (!module) throw new NotFoundException('Module not found');
      return module;
    } catch (error) {
      rethrowDatabaseError(error, 'module');
    }
  }

  async remove(id: number) {
    const deleted = await this.dataSource.query(
      'DELETE FROM modules WHERE id = $1 RETURNING id',
      [id],
    );
    if (deleted.length === 0) throw new NotFoundException('Module not found');
  }
}
