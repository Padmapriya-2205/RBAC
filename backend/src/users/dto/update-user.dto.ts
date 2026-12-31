import { Transform } from 'class-transformer';
import { Length } from 'class-validator';

export class UpdateUserDto {
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @Length(1, 50)
  name!: string;
}
