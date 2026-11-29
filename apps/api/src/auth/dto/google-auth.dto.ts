import { IsString, IsOptional, IsUUID } from 'class-validator';

export class GoogleAuthDto {
  @IsOptional() @IsUUID() invitationId?: string;
  @IsString()
  idToken!: string;

  @IsOptional()
  @IsString()
  referralCode?: string;
}
