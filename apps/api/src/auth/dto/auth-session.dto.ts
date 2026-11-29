import { ArrayMaxSize, ArrayMinSize, IsArray, IsString, IsUUID, MaxLength } from 'class-validator';
export class CompleteSessionLoginDto {
  @IsString() @MaxLength(8192) challengeToken!: string;
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(100)
  @IsUUID('4', { each: true })
  revokeSessionIds!: string[];
}
