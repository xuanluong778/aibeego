import {
  Body,
  Controller,
  Get,
  Param,
  Post,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import {
  IsBoolean,
  IsIn,
  IsObject,
  IsOptional,
  IsString,
  MaxLength,
  ValidateNested,
  IsArray,
  ArrayMaxSize,
} from 'class-validator';
import { Type } from 'class-transformer';
import { JwtAuthGuard } from '../../common/guards/auth.guard';
import { TenantGuard } from '../../common/guards/tenant.guard';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import type { AuthUser } from '../../common/interfaces/auth-user.interface';
import { AccountResource } from '../../common/decorators/account-resource.decorator';
import { createUploadMulterOptions } from '../../common/uploads/upload-policy';
import { ContentAdsStudioService } from './studio.service';

class StudioOptionsDto {
  @IsIn(['rewrite', 'optimize']) action!: 'rewrite' | 'optimize';
  @IsIn(['all', 'headline', 'primaryText', 'cta', 'selected']) scope!:
    | 'all'
    | 'headline'
    | 'primaryText'
    | 'cta'
    | 'selected';
  @IsOptional() @IsArray() @ArrayMaxSize(30) @IsString({ each: true }) findingIds?: string[];
}
class StudioRequestDto {
  @IsObject() input!: Record<string, unknown>;
  @IsOptional() @ValidateNested() @Type(() => StudioOptionsDto) options?: StudioOptionsDto;
  @IsOptional() @IsString() @MaxLength(36) checkId?: string;
  @IsOptional() @IsIn(['ads', 'auto_post']) target?: 'ads' | 'auto_post';
  @IsOptional() @IsBoolean() confirmed?: boolean;
}
class StudioUploadDto {
  @IsOptional() @IsIn(['true', 'false']) audioConsent?: string;
}
@Controller('content-marketing/content-ads-studio')
@UseGuards(JwtAuthGuard, TenantGuard)
export class ContentAdsStudioController {
  constructor(private readonly service: ContentAdsStudioService) {}
  @Get('capabilities') capabilities() {
    return this.service.capabilities();
  }
  @Post('assets')
  @AccountResource('content-marketing.facebook-policy.analyze-media')
  @UseInterceptors(
    FileInterceptor('file', {
      ...createUploadMulterOptions('media'),
      limits: { fileSize: 25 * 1024 * 1024, files: 1 },
    }),
  )
  upload(@CurrentUser() user: AuthUser, @Body() body: StudioUploadDto, @UploadedFile() file: any) {
    return this.service.upload(user, file, body.audioConsent === 'true');
  }
  @Get('assets/:id') asset(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    return this.service.asset(user, id);
  }
  @Post('check')
  @AccountResource('content-marketing.facebook-policy.check')
  check(@CurrentUser() user: AuthUser, @Body() body: StudioRequestDto) {
    return this.service.check(user, body.input);
  }
  @Get('checks/:id') getCheck(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    return this.service.getCheck(user, id);
  }
  @Post('optimize')
  @AccountResource('content-marketing.facebook-policy.rewrite')
  optimize(@CurrentUser() user: AuthUser, @Body() body: StudioRequestDto) {
    return this.service.optimize(
      user,
      body.input,
      body.options || { action: 'optimize', scope: 'all' },
      body.checkId,
    );
  }
  @Post('creative')
  @AccountResource('content-marketing.facebook-policy.rewrite')
  creative(@CurrentUser() user: AuthUser, @Body() body: StudioRequestDto) {
    return this.service.creative(user, body.input);
  }
  @Post('handoff') handoff(@CurrentUser() user: AuthUser, @Body() body: StudioRequestDto) {
    return this.service.handoff(
      user,
      body.checkId || '',
      body.input,
      body.target || 'ads',
      body.confirmed === true,
    );
  }
  @Post('versions') saveVersion(@CurrentUser() user: AuthUser, @Body() body: StudioRequestDto) {
    return this.service.saveVersion(user, body.input);
  }
  @Get('versions/:id') getVersion(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    return this.service.getVersion(user, id);
  }
}
