import { ArrayUnique, IsArray, IsInt, Max, Min } from 'class-validator';

export class GrantPermissionsDto {
  @IsArray()
  @ArrayUnique()
  @IsInt({ each: true })
  @Min(1, { each: true })
  @Max(2147483647, { each: true })
  moduleIds!: number[];
}
