import {
  IsBoolean,
  IsEmail,
  IsIn,
  IsInt,
  IsObject,
  IsOptional,
  IsString,
  Matches,
  Max,
  MaxLength,
  Min,
  ValidateIf,
} from 'class-validator';
import {
  AI_DEFAULT_PROVIDER_IDS,
  LIMITS,
  PUBLISHING_PLATFORM_IDS,
} from '../seo-settings.constants';

const PROVIDER_PATTERN = /^[A-Za-z0-9_.-]+$/;

export class VerifyApiKeyDto {
  @IsString()
  @MaxLength(LIMITS.provider)
  provider!: string;

  @IsString()
  @MaxLength(LIMITS.secret)
  apiKey!: string;
}

export class CreateApiKeyDto {
  @IsString()
  @MaxLength(LIMITS.name)
  name!: string;

  @IsString()
  @MaxLength(LIMITS.provider)
  @Matches(PROVIDER_PATTERN, { message: 'provider chỉ gồm chữ, số, "_", "-", "."' })
  provider!: string;

  @IsString()
  @MaxLength(LIMITS.secret)
  apiKey!: string;

  @IsOptional()
  @IsInt()
  @Min(0)
  dailyLimit?: number;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(10)
  priority?: number;

  @IsOptional()
  @IsBoolean()
  enabled?: boolean;
}

export class UpdateApiKeyDto {
  @IsOptional()
  @IsString()
  @MaxLength(LIMITS.name)
  name?: string;

  @IsOptional()
  @IsString()
  @MaxLength(LIMITS.provider)
  @Matches(PROVIDER_PATTERN, { message: 'provider chỉ gồm chữ, số, "_", "-", "."' })
  provider?: string;

  @IsOptional()
  @IsString()
  @MaxLength(LIMITS.secret)
  apiKey?: string;

  @IsOptional()
  @IsInt()
  @Min(0)
  dailyLimit?: number;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(10)
  priority?: number;

  @IsOptional()
  @IsBoolean()
  enabled?: boolean;
}

export class UpdateAiProviderPrefDto {
  @IsOptional()
  @IsBoolean()
  pipelineMultiModel?: boolean;

  @IsOptional()
  @IsString()
  @IsIn([...AI_DEFAULT_PROVIDER_IDS], { message: 'Nhà cung cấp AI không hợp lệ' })
  defaultProvider?: string;
}

export class CreateKnowledgeBaseDto {
  @IsString()
  @MaxLength(LIMITS.name)
  name!: string;

  @IsOptional()
  @IsString()
  @MaxLength(LIMITS.text)
  description?: string;

  @IsOptional()
  @IsString()
  @MaxLength(LIMITS.tone)
  tone?: string;

  @IsOptional()
  @IsString()
  @MaxLength(LIMITS.text)
  brandVoice?: string;

  @IsOptional()
  @IsBoolean()
  isDefault?: boolean;
}

export class UpdateKnowledgeBaseDto {
  @IsOptional()
  @IsString()
  @MaxLength(LIMITS.name)
  name?: string;

  @IsOptional()
  @IsString()
  @MaxLength(LIMITS.text)
  description?: string;

  @IsOptional()
  @IsString()
  @MaxLength(LIMITS.tone)
  tone?: string;

  @IsOptional()
  @IsString()
  @MaxLength(LIMITS.text)
  brandVoice?: string;

  @IsOptional()
  @IsBoolean()
  isDefault?: boolean;
}

export class CloneKnowledgeBaseDto {
  @IsOptional()
  @IsString()
  @MaxLength(LIMITS.name)
  name?: string;
}

export class ImportKbTextDto {
  @IsString()
  @MaxLength(LIMITS.docTitle)
  title!: string;

  @IsString()
  @MaxLength(LIMITS.docContent)
  contentText!: string;

  @IsOptional()
  @IsString()
  @MaxLength(LIMITS.sourceType)
  sourceType?: string;
}

export class ImportKbUrlDto {
  @IsString()
  @MaxLength(LIMITS.url)
  url!: string;

  @IsOptional()
  @IsString()
  @MaxLength(LIMITS.docTitle)
  title?: string;
}

export class SearchKbDto {
  @IsString()
  @MaxLength(500)
  query!: string;
}

export class TestPublishingSiteDto {
  @IsOptional()
  @IsString()
  @IsIn([...PUBLISHING_PLATFORM_IDS], { message: 'Nền tảng xuất bản không được hỗ trợ' })
  platform?: string;

  @IsString()
  @MaxLength(LIMITS.url)
  siteUrl!: string;

  @IsOptional()
  @IsString()
  @MaxLength(LIMITS.name)
  username?: string;

  @IsOptional()
  @IsString()
  @MaxLength(LIMITS.secret)
  credential?: string;
}

export class CreatePublishingSiteDto {
  @IsString()
  @MaxLength(LIMITS.name)
  name!: string;

  @IsOptional()
  @IsString()
  @IsIn([...PUBLISHING_PLATFORM_IDS], { message: 'Nền tảng xuất bản không được hỗ trợ' })
  platform?: string;

  @IsString()
  @MaxLength(LIMITS.url)
  siteUrl!: string;

  @IsOptional()
  @IsString()
  @MaxLength(LIMITS.name)
  username?: string;

  @IsOptional()
  @IsString()
  @MaxLength(LIMITS.secret)
  credential?: string;
}

export class UpdatePublishingSiteDto {
  @IsOptional()
  @IsString()
  @MaxLength(LIMITS.name)
  name?: string;

  @IsOptional()
  @IsString()
  @IsIn([...PUBLISHING_PLATFORM_IDS], { message: 'Nền tảng xuất bản không được hỗ trợ' })
  platform?: string;

  @IsOptional()
  @IsString()
  @MaxLength(LIMITS.url)
  siteUrl?: string;

  @IsOptional()
  @IsString()
  @MaxLength(LIMITS.name)
  username?: string;

  @IsOptional()
  @IsString()
  @MaxLength(LIMITS.secret)
  credential?: string;

  @IsOptional()
  @IsString()
  @IsIn(['connected', 'warning', 'error', 'disabled'], { message: 'Trạng thái không hợp lệ' })
  status?: string;
}

export class UpdateUserPreferencesDto {
  @IsOptional()
  @IsBoolean()
  emailNotifyEnabled?: boolean;

  /** Chuỗi rỗng = xóa email (dùng email tài khoản). */
  @IsOptional()
  @ValidateIf((o: UpdateUserPreferencesDto) => o.emailNotifyAddress !== '')
  @IsEmail({}, { message: 'Email nhận thông báo không hợp lệ' })
  @MaxLength(LIMITS.email)
  emailNotifyAddress?: string;

  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(3600)
  emailNotifyDelaySeconds?: number;

  @IsOptional()
  @IsObject()
  systemSettingsJson?: Record<string, unknown>;

  @IsOptional()
  @IsObject()
  searchConsoleJson?: Record<string, unknown>;

  @IsOptional()
  @IsObject()
  wpPluginConfigJson?: Record<string, unknown>;
}
