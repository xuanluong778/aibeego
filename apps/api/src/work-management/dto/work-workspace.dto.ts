import { IsEmail, IsIn, IsOptional, IsUUID } from 'class-validator';

export class InviteWorkMemberDto {
  @IsEmail()
  email!: string;

  @IsOptional()
  @IsUUID()
  employeeId?: string;

  @IsOptional()
  @IsUUID()
  taskId?: string;

  @IsOptional()
  @IsUUID()
  projectId?: string;

  @IsOptional()
  @IsIn(['VIEW', 'EDIT'])
  accessLevel?: 'VIEW' | 'EDIT';
}
