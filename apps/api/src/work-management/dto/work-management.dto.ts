import {
  ArrayMaxSize,
  IsArray,
  IsBoolean,
  IsDateString,
  IsInt,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  Max,
  MaxLength,
  Min,
  MinLength,
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';

export class WorkCustomFieldDefDto {
  @IsString()
  id!: string;

  @IsString()
  name!: string;

  @IsString()
  type!: 'text' | 'number' | 'date' | 'select';

  @IsOptional()
  @IsBoolean()
  required?: boolean;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  options?: string[];
}

export class CreateWorkProjectDto {
  @IsString()
  @MinLength(1)
  @MaxLength(200)
  name!: string;

  @IsOptional()
  @IsString()
  @MaxLength(5000)
  description?: string;

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => WorkCustomFieldDefDto)
  customFieldDefs?: WorkCustomFieldDefDto[];
}

export class UpdateWorkProjectDto {
  @IsOptional()
  @IsString()
  @MinLength(1)
  @MaxLength(200)
  name?: string;

  @IsOptional()
  @IsString()
  @MaxLength(5000)
  description?: string | null;

  @IsOptional()
  @IsBoolean()
  isArchived?: boolean;

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => WorkCustomFieldDefDto)
  customFieldDefs?: WorkCustomFieldDefDto[];
}

export class ChecklistItemInputDto {
  @IsOptional()
  @IsUUID()
  id?: string;

  @IsString()
  @MinLength(1)
  @MaxLength(300)
  title!: string;

  @IsOptional()
  @IsBoolean()
  isDone?: boolean;

  @IsOptional()
  @IsInt()
  sortOrder?: number;

  /** Nhân viên được giao riêng cho hạng mục (null = bỏ giao). */
  @IsOptional()
  @IsUUID()
  assigneeId?: string | null;

  @IsOptional()
  @IsDateString()
  startDate?: string | null;

  @IsOptional()
  @IsDateString()
  dueDate?: string | null;
}

export class CreateWorkTaskDto {
  @IsOptional() @IsInt() @Min(1) @Max(525600) estimatedMinutes?: number;
  @IsOptional() @IsString() @MaxLength(5000) completionCriteria?: string;
  @IsOptional() @IsBoolean() requireChecklistCompletion?: boolean;
  @IsOptional() @IsBoolean() requireAcceptance?: boolean;
  @IsOptional() @IsUUID() primaryAssigneeId?: string;
  @IsOptional() @IsUUID() reviewerUserId?: string;
  @IsUUID()
  projectId!: string;

  @IsOptional()
  @IsUUID()
  columnId?: string;

  @IsString()
  @MinLength(1)
  @MaxLength(300)
  title!: string;

  @IsOptional()
  @IsString()
  @MaxLength(20000)
  description?: string;

  @IsOptional()
  @IsUUID()
  assignerId?: string | null;

  @IsOptional()
  @IsArray()
  @IsUUID('4', { each: true })
  @ArrayMaxSize(50)
  assigneeIds?: string[];

  @IsOptional()
  @IsArray()
  @IsUUID('4', { each: true })
  @ArrayMaxSize(50)
  watcherIds?: string[];

  @IsOptional()
  @IsDateString()
  startDate?: string | null;

  @IsOptional()
  @IsDateString()
  deadline?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(16)
  priority?: string;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  @ArrayMaxSize(20)
  labels?: string[];

  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(100)
  progress?: number;

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ChecklistItemInputDto)
  @ArrayMaxSize(100)
  checklist?: ChecklistItemInputDto[];

  @IsOptional()
  customFields?: Record<string, unknown>;
}

export class UpdateWorkTaskDto {
  @IsOptional()
  @IsInt()
  @Min(0)
  expectedVersion?: number;
  @IsOptional()
  @IsString()
  @MinLength(1)
  @MaxLength(300)
  title?: string;

  @IsOptional()
  @IsString()
  @MaxLength(20000)
  description?: string | null;

  @IsOptional()
  @IsUUID()
  assignerId?: string | null;

  @IsOptional()
  @IsArray()
  @IsUUID('4', { each: true })
  assigneeIds?: string[];

  @IsOptional()
  @IsArray()
  @IsUUID('4', { each: true })
  watcherIds?: string[];

  @IsOptional()
  @IsDateString()
  startDate?: string | null;

  @IsOptional()
  @IsDateString()
  deadline?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(16)
  priority?: string;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  labels?: string[];

  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(100)
  progress?: number;

  @IsOptional()
  @IsBoolean()
  isArchived?: boolean;

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ChecklistItemInputDto)
  checklist?: ChecklistItemInputDto[];

  @IsOptional()
  customFields?: Record<string, unknown>;
}

export class MoveWorkTaskDto {
  @IsOptional() @IsInt() @Min(0) expectedVersion?: number;
  @IsUUID()
  columnId!: string;

  @IsInt()
  @Min(0)
  sortOrder!: number;
}

export class WorkTaskQueryDto {
  @IsOptional()
  @IsUUID()
  projectId?: string;

  @IsOptional()
  @IsString()
  q?: string;

  @IsOptional()
  @IsUUID()
  assigneeId?: string;

  @IsOptional()
  @IsString()
  priority?: string;

  @IsOptional()
  @IsString()
  label?: string;

  @IsOptional()
  @IsBoolean()
  @Type(() => Boolean)
  includeArchived?: boolean;
}

export class CreateWorkCommentDto {
  @IsString()
  @MinLength(1)
  @MaxLength(10000)
  body!: string;

  @IsOptional()
  @IsUUID()
  parentId?: string;

  @IsOptional()
  @IsArray()
  @IsUUID('4', { each: true })
  @ArrayMaxSize(30)
  mentionIds?: string[];
}

export class UpdateWorkCommentDto {
  @IsString()
  @MinLength(1)
  @MaxLength(10000)
  body!: string;

  @IsOptional()
  @IsArray()
  @IsUUID('4', { each: true })
  @ArrayMaxSize(30)
  mentionIds?: string[];
}

export class SubmitReviewDto {
  @IsOptional() @IsInt() @Min(0) expectedVersion?: number;
  @IsOptional()
  @IsString()
  @MaxLength(5000)
  note?: string;
}

export class ReviewDecisionDto {
  @IsOptional() @IsInt() @Min(0) expectedVersion?: number;
  @IsOptional()
  @IsString()
  @MaxLength(5000)
  note?: string;
}

export class UpdateWorkColumnDto {
  @IsString()
  @MinLength(1)
  @MaxLength(80)
  name!: string;
}

export class ExportReportQueryDto {
  @IsOptional()
  @IsString()
  format?: 'csv' | 'xlsx';
}

export class CalendarQueryDto {
  @IsString()
  from!: string;

  @IsString()
  to!: string;
}

export class ManualTimeDto {
  @IsNumber()
  @Min(1)
  @Max(1440)
  durationMinutes!: number;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  note?: string;
}

export class AuditQueryDto {
  @IsOptional()
  @IsString()
  taskId?: string;

  @IsOptional()
  @IsString()
  projectId?: string;

  @IsOptional()
  @IsNumber()
  @Type(() => Number)
  limit?: number;
}
