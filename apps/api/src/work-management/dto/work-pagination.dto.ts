import { Type } from 'class-transformer';
import {
  IsDateString,
  IsInt,
  IsOptional,
  IsString,
  IsUUID,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import { WorkTaskQueryDto } from './work-management.dto';
export class WorkTaskPageDto extends WorkTaskQueryDto {
  @IsOptional() @IsInt() @Type(() => Number) @Min(1) @Max(200) limit?: number;
  @IsOptional() @IsUUID() afterId?: string;
  @IsOptional() @IsDateString() snapshotAt?: string;
  @IsOptional() @IsString() @MaxLength(64) columnKey?: string;
}
