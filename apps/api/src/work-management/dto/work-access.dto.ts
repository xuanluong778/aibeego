import { IsBoolean, IsIn, IsInt, IsOptional, IsUUID, Min } from 'class-validator';
export class SetWorkTaskAccessDto {
  @IsUUID() userId!: string;
  @IsIn(['NONE', 'VIEW', 'EDIT']) level!: 'NONE' | 'VIEW' | 'EDIT';
  @IsOptional() @IsBoolean() canDeleteFiles?: boolean;
}
export class ToggleWorkChecklistDto {
  @IsBoolean() isDone!: boolean;
  @IsInt() @Min(0) expectedVersion!: number;
}
