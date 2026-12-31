import {
  ConflictException,
  NotFoundException,
  UnprocessableEntityException,
} from '@nestjs/common';

type PostgreSqlError = {
  code?: string;
  constraint?: string;
};

export function rethrowDatabaseError(error: unknown, entity: string): never {
  const databaseError =
    typeof error === 'object' && error !== null
      ? (error as PostgreSqlError)
      : {};

  if (databaseError.code === '23505') {
    throw new ConflictException(`${entity} conflicts with an existing record`);
  }
  if (databaseError.code === '23503') {
    throw new NotFoundException(`A referenced ${entity} record does not exist`);
  }
  if (databaseError.code === '23502' || databaseError.code === '23514') {
    throw new UnprocessableEntityException(`Invalid ${entity} data`);
  }

  throw error;
}
