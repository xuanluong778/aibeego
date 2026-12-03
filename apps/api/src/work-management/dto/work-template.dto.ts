import { IsInt, IsObject, IsString, Min } from 'class-validator';
export class ConfigureWorkTemplateDto {
  @IsInt() @Min(0) expectedVersion!: number;
  @IsObject() config!: Record<string, unknown>;
}
export class InstantiateWorkTemplateDto {
  @IsString() date!: string;
}
