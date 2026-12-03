import { IsInt, IsOptional, IsUUID, Min } from 'class-validator';
export class WorkResponsibilityDto {
  @IsInt() @Min(0) expectedVersion!: number;
  @IsOptional() @IsUUID('4') primaryAssigneeId?: string | null;
  @IsOptional() @IsUUID('4') reviewerUserId?: string | null;
  @IsOptional() @IsUUID('4') ownerUserId?: string;
}
