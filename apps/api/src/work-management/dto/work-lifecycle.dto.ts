import {
  ArrayMaxSize,
  IsArray,
  IsBoolean,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
  Min,
} from 'class-validator';
export class WorkLifecycleDto {
  @IsOptional() @IsInt() @Min(1) estimatedMinutes?: number;
  @IsIn(['ACCEPT', 'DECLINE', 'BLOCK', 'UNBLOCK', 'CONFIGURE', 'DEPENDENCIES']) action!:
    'ACCEPT' | 'DECLINE' | 'BLOCK' | 'UNBLOCK' | 'CONFIGURE' | 'DEPENDENCIES';
  @IsInt() @Min(0) expectedVersion!: number;
  @IsOptional() @IsString() @MaxLength(2000) reason?: string;
  @IsOptional() @IsString() @MaxLength(5000) completionCriteria?: string;
  @IsOptional() @IsBoolean() requireAcceptance?: boolean;
  @IsOptional() @IsBoolean() requireChecklistCompletion?: boolean;
  @IsOptional() @IsArray() @ArrayMaxSize(20) @IsUUID('4', { each: true }) dependencyIds?: string[];
}
