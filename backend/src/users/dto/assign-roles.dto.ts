import { ArrayUnique, IsArray, IsInt, Max, Min } from 'class-validator';

export class AssignRolesDto {
  @IsArray()
  @ArrayUnique()
  @IsInt({ each: true })
  @Min(1, { each: true })
  @Max(2147483647, { each: true })
  roleIds!: number[];
}
