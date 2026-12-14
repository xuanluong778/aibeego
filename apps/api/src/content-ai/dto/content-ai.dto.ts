import {
  IsArray,
  IsBoolean,
  IsInt,
  IsObject,
  IsOptional,
  IsString,
  Max,
  Min,
} from 'class-validator';

export class SaveContentAiProjectDto {
  @IsOptional()
  @IsString()
  id?: string;

  @IsOptional()
  @IsString()
  title?: string;

  @IsOptional()
  @IsString()
  slug?: string;

  @IsString()
  primaryKeyword!: string;

  @IsOptional()
  @IsString()
  secondaryKeywords?: string;

  @IsOptional()
  @IsString()
  metaDescription?: string;

  @IsOptional()
  @IsString()
  tags?: string;

  @IsOptional()
  @IsString()
  targetWebsite?: string;

  @IsOptional()
  @IsString()
  brandName?: string;

  @IsOptional()
  @IsString()
  competitorUrl?: string;

  @IsOptional()
  @IsString()
  outlineContent?: string;

  @IsOptional()
  @IsString()
  content?: string;

  @IsOptional()
  @IsInt()
  @Min(100)
  @Max(20000)
  targetWordCount?: number;

  @IsOptional()
  @IsString()
  wordCountMode?: string;

  @IsOptional()
  @IsString()
  llmProvider?: string;

  @IsOptional()
  @IsString()
  wpCategoryId?: string;

  @IsOptional()
  @IsString()
  wpCategoryName?: string;

  @IsOptional()
  @IsString()
  featuredImageUrl?: string;

  @IsOptional()
  @IsString()
  status?: string;

  @IsOptional()
  @IsString()
  mode?: string;

  @IsOptional()
  @IsString()
  knowledgeMode?: string;

  @IsOptional()
  @IsString()
  seoKbId?: string;

  @IsOptional()
  @IsString()
  ragKbId?: string;

  @IsOptional()
  @IsString()
  topicalMapId?: string;

  @IsOptional()
  @IsString()
  topicalNodeId?: string;

  @IsOptional()
  @IsString()
  writingSkillId?: string;
}

export class DuplicateCheckDto {
  @IsString()
  primaryKeyword!: string;

  @IsOptional()
  @IsString()
  targetWebsite?: string;

  @IsOptional()
  @IsString()
  excludeProjectId?: string;
}

export class SuggestFieldDto {
  @IsString()
  field!: string;

  @IsString()
  primaryKeyword!: string;

  @IsOptional()
  @IsString()
  title?: string;

  @IsOptional()
  @IsString()
  secondaryKeywords?: string;

  @IsOptional()
  @IsString()
  targetWebsite?: string;

  @IsOptional()
  @IsInt()
  targetWordCount?: number;

  @IsOptional()
  @IsString()
  llmProvider?: string;

  @IsOptional()
  @IsString()
  knowledgeMode?: string;

  @IsOptional()
  @IsString()
  seoKbId?: string;

  @IsOptional()
  @IsString()
  ragKbId?: string;

  @IsOptional()
  @IsString()
  topicalMapId?: string;

  @IsOptional()
  @IsString()
  topicalNodeId?: string;

  @IsOptional()
  @IsString()
  writingSkillId?: string;
}

export class OutlineReferenceDto {
  @IsString()
  url!: string;

  @IsOptional()
  @IsString()
  primaryKeyword?: string;
}

export class GenerateContentDto {
  @IsOptional()
  @IsString()
  projectId?: string;

  @IsString()
  primaryKeyword!: string;

  @IsOptional()
  @IsString()
  title?: string;

  @IsOptional()
  @IsString()
  slug?: string;

  @IsOptional()
  @IsString()
  secondaryKeywords?: string;

  @IsOptional()
  @IsString()
  metaDescription?: string;

  @IsOptional()
  @IsString()
  tags?: string;

  @IsOptional()
  @IsString()
  targetWebsite?: string;

  @IsOptional()
  @IsString()
  outlineContent?: string;

  @IsOptional()
  @IsInt()
  @Min(200)
  @Max(12000)
  targetWordCount?: number;

  @IsOptional()
  @IsString()
  wordCountMode?: string;

  @IsOptional()
  @IsString()
  llmProvider?: string;

  @IsOptional()
  @IsString()
  wpCategoryId?: string;

  @IsOptional()
  @IsString()
  wpCategoryName?: string;

  @IsOptional()
  @IsString()
  featuredImageUrl?: string;

  @IsOptional()
  @IsString()
  knowledgeMode?: string;

  @IsOptional()
  @IsString()
  seoKbId?: string;

  @IsOptional()
  @IsString()
  ragKbId?: string;

  @IsOptional()
  @IsString()
  topicalMapId?: string;

  @IsOptional()
  @IsString()
  topicalNodeId?: string;

  @IsOptional()
  @IsString()
  writingSkillId?: string;
}

export class SeoScoreDto {
  @IsOptional()
  @IsString()
  primaryKeyword?: string;

  @IsOptional()
  @IsString()
  title?: string;

  @IsOptional()
  @IsString()
  slug?: string;

  @IsOptional()
  @IsString()
  metaDescription?: string;

  @IsOptional()
  @IsString()
  content?: string;

  @IsOptional()
  @IsInt()
  targetWordCount?: number;
}

export class SeoAutofixDto {
  @IsString()
  mode!: string; // 'severe' | 'optimize90'

  @IsString()
  primaryKeyword!: string;

  @IsOptional()
  @IsString()
  title?: string;

  @IsOptional()
  @IsString()
  metaDescription?: string;

  @IsString()
  content!: string;

  @IsOptional()
  @IsInt()
  @Min(200)
  @Max(12000)
  targetWordCount?: number;

  @IsOptional()
  @IsString()
  llmProvider?: string;

  @IsOptional()
  @IsString()
  writingSkillId?: string;
}

export class InternalLinkSuggestDto {
  @IsString()
  primaryKeyword!: string;

  @IsOptional()
  @IsString()
  targetWebsite?: string;

  @IsOptional()
  @IsString()
  content?: string;

  @IsOptional()
  @IsString()
  topicalMapId?: string;
}

export class InternalLinkApplyItemDto {
  @IsString()
  url!: string;

  @IsString()
  anchor!: string;
}

export class InternalLinkApplyDto {
  @IsString()
  content!: string;

  @IsArray()
  links!: Array<{ url: string; anchor: string }>;
}

export class WebImageSearchDto {
  @IsString()
  query!: string;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(20)
  limit?: number;
}

export class PublishWordpressDto {
  @IsOptional()
  @IsString()
  projectId?: string;

  @IsString()
  siteId!: string;

  @IsString()
  title!: string;

  @IsOptional()
  @IsString()
  slug?: string;

  @IsString()
  content!: string;

  @IsOptional()
  @IsString()
  metaDescription?: string;

  @IsOptional()
  @IsString()
  categoryId?: string;

  @IsOptional()
  @IsString()
  postStatus?: string; // 'draft' | 'publish' | 'future'

  @IsOptional()
  @IsString()
  scheduledAt?: string;

  @IsOptional()
  @IsInt()
  wpPostId?: number;

  @IsOptional()
  @IsString()
  featuredImageUrl?: string;
}

export class BulkAddKeywordsDto {
  @IsString()
  keywordsText!: string;

  @IsOptional()
  @IsString()
  importMode?: 'normal' | 'clustered';

  @IsOptional()
  @IsString()
  targetWebsite?: string;

  @IsOptional()
  @IsString()
  brandName?: string;

  @IsOptional()
  @IsInt()
  @Min(200)
  @Max(12000)
  targetWordCount?: number;

  @IsOptional()
  @IsString()
  llmProvider?: string;
}

export class BulkWriteDto {
  @IsArray()
  @IsString({ each: true })
  projectIds!: string[];

  @IsOptional()
  @IsString()
  targetWebsite?: string;

  @IsOptional()
  @IsString()
  brandName?: string;

  @IsOptional()
  @IsString()
  llmProvider?: string;

  @IsOptional()
  @IsString()
  knowledgeMode?: string;

  @IsOptional()
  @IsString()
  seoKbId?: string;

  @IsOptional()
  @IsString()
  ragKbId?: string;

  @IsOptional()
  @IsString()
  writingSkillId?: string;
}

export class BulkFetchImagesDto {
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  projectIds?: string[];

  @IsOptional()
  @IsBoolean()
  allReady?: boolean;
}

export class BulkDeleteDto {
  @IsString()
  mode!: 'selected' | 'all' | 'brand';

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  projectIds?: string[];

  @IsOptional()
  @IsString()
  brandName?: string;
}

export class BulkPublishDto {
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  projectIds?: string[];

  @IsString()
  siteId!: string;

  @IsOptional()
  @IsString()
  categoryId?: string;

  @IsOptional()
  @IsString()
  postStatus?: 'draft' | 'publish';

  @IsOptional()
  @IsBoolean()
  requireImage?: boolean;
}

export class BulkScheduleDto {
  @IsArray()
  @IsString({ each: true })
  projectIds!: string[];

  @IsString()
  siteId!: string;

  @IsOptional()
  @IsString()
  categoryId?: string;

  @IsOptional()
  @IsString()
  postStatus?: 'draft' | 'publish';

  @IsString()
  startAt!: string;

  @IsOptional()
  @IsString()
  mode?: 'stagger' | 'same';

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(10080)
  intervalMinutes?: number;
}

export class BulkCancelScheduleDto {
  @IsArray()
  @IsString({ each: true })
  projectIds!: string[];
}

export class CauScanPostsDto {
  @IsString()
  siteId!: string;

  @IsOptional()
  @IsString()
  categoryId?: string;

  @IsOptional()
  @IsString()
  search?: string;

  @IsOptional()
  @IsString()
  status?: string;

  @IsOptional()
  @IsString()
  scoreFilter?: string;

  @IsOptional()
  @IsInt()
  @Min(1)
  page?: number;
}

export class CauFetchUrlDto {
  @IsOptional()
  @IsString()
  siteId?: string;

  @IsString()
  postUrl!: string;

  @IsOptional()
  @IsInt()
  wpPostId?: number;
}

export class CauGenerateDto {
  @IsString()
  snapshotId!: string;

  @IsString()
  primaryKeyword!: string;

  @IsOptional()
  @IsString()
  focus?: string;

  @IsOptional()
  @IsString()
  llmProvider?: string;

  @IsOptional()
  @IsString()
  knowledgeMode?: 'all' | 'seo_kb' | 'rag_kb' | 'none';

  @IsOptional()
  @IsString()
  seoKbId?: string;

  @IsOptional()
  @IsString()
  ragKbId?: string;

  @IsOptional()
  @IsString()
  topicalMapId?: string;

  @IsOptional()
  @IsString()
  topicalNodeId?: string;

  @IsOptional()
  @IsString()
  writingSkillId?: string;

  @IsOptional()
  @IsString()
  currentHtml?: string;

  @IsOptional()
  @IsString()
  title?: string;

  @IsOptional()
  @IsString()
  metaDescription?: string;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  issueLabels?: string[];
}

export class CauUpdateSnapshotDto {
  @IsOptional()
  @IsString()
  title?: string;

  @IsOptional()
  @IsString()
  slug?: string;

  @IsOptional()
  @IsString()
  metaDescription?: string;

  @IsOptional()
  @IsString()
  primaryKeyword?: string;

  @IsString()
  updatedHtml!: string;
}

export class CauPublishDto {
  @IsString()
  snapshotId!: string;

  @IsOptional()
  @IsString()
  mode?: 'draft' | 'publish';
}

export class CauRestoreDto {
  @IsString()
  snapshotId!: string;
}

export class PreviewKnowledgeContextDto {
  @IsOptional()
  @IsString()
  keyword?: string;

  @IsOptional()
  @IsString()
  secondaryKeywords?: string;

  @IsOptional()
  @IsString()
  knowledgeMode?: string;

  @IsOptional()
  @IsString()
  seoKbId?: string;

  @IsOptional()
  @IsString()
  ragKbId?: string;

  @IsOptional()
  @IsString()
  topicalMapId?: string;

  @IsOptional()
  @IsString()
  topicalNodeId?: string;
}

export class GenerateTopicalMapDto {
  @IsString()
  rootKeyword!: string;

  @IsOptional()
  @IsString()
  targetWebsite?: string;

  @IsOptional()
  @IsString()
  knowledgeMode?: string;

  @IsOptional()
  @IsString()
  seoKbId?: string;

  @IsOptional()
  @IsString()
  ragKbId?: string;

  @IsOptional()
  @IsString()
  llmProvider?: string;

  @IsOptional()
  @IsInt()
  @Min(2)
  @Max(6)
  clusterCount?: number;

  @IsOptional()
  @IsBoolean()
  save?: boolean;
}

export class SaveTopicalMapDto {
  @IsOptional()
  @IsString()
  id?: string;

  @IsString()
  title!: string;

  @IsString()
  rootKeyword!: string;

  @IsOptional()
  @IsString()
  targetWebsite?: string | null;

  @IsOptional()
  @IsString()
  seoKbId?: string | null;

  @IsOptional()
  @IsString()
  ragKbId?: string | null;

  @IsObject()
  pillar!: Record<string, any>;

  @IsArray()
  clusters!: Array<Record<string, any>>;
}

export class CreateWritingSkillDto {
  @IsString()
  name!: string;

  @IsOptional()
  @IsString()
  slug?: string;

  @IsOptional()
  @IsString()
  category?: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsString()
  personaRole?: string;

  @IsOptional()
  @IsString()
  writingTone?: string;

  @IsOptional()
  @IsString()
  targetAudience?: string;

  @IsOptional()
  @IsString()
  structureRules?: string;

  @IsOptional()
  @IsString()
  styleGuidelines?: string;

  @IsOptional()
  @IsString()
  doRules?: string;

  @IsOptional()
  @IsString()
  dontRules?: string;

  @IsOptional()
  @IsString()
  outputTemplate?: string;

  @IsOptional()
  @IsString()
  exampleSnippet?: string;

  @IsOptional()
  @IsBoolean()
  appliesToBrief?: boolean;

  @IsOptional()
  @IsBoolean()
  isDefault?: boolean;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}

export class UpdateWritingSkillDto {
  @IsOptional()
  @IsString()
  name?: string;

  @IsOptional()
  @IsString()
  slug?: string;

  @IsOptional()
  @IsString()
  category?: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsString()
  personaRole?: string;

  @IsOptional()
  @IsString()
  writingTone?: string;

  @IsOptional()
  @IsString()
  targetAudience?: string;

  @IsOptional()
  @IsString()
  structureRules?: string;

  @IsOptional()
  @IsString()
  styleGuidelines?: string;

  @IsOptional()
  @IsString()
  doRules?: string;

  @IsOptional()
  @IsString()
  dontRules?: string;

  @IsOptional()
  @IsString()
  outputTemplate?: string;

  @IsOptional()
  @IsString()
  exampleSnippet?: string;

  @IsOptional()
  @IsBoolean()
  appliesToBrief?: boolean;

  @IsOptional()
  @IsBoolean()
  isDefault?: boolean;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}

export class SetDefaultWritingSkillDto {
  @IsOptional()
  @IsString()
  skillId?: string | null;
}

export class AiGenerateWritingSkillDto {
  @IsString()
  goal!: string;

  @IsOptional()
  @IsString()
  industry?: string;

  @IsOptional()
  @IsString()
  category?: string;

  @IsOptional()
  @IsString()
  targetAudience?: string;

  @IsOptional()
  @IsString()
  writingTone?: string;

  @IsOptional()
  @IsString()
  sampleText?: string;

  @IsOptional()
  @IsString()
  llmProvider?: string;
}

export class ImportWritingSkillMarkdownDto {
  @IsString()
  markdown!: string;

  @IsOptional()
  @IsString()
  name?: string;

  @IsOptional()
  @IsString()
  category?: string;

  @IsOptional()
  @IsBoolean()
  isDefault?: boolean;
}
