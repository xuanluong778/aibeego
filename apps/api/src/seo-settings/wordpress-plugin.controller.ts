import { Controller, Get, HttpCode, Param, Post, Req, Res, UseGuards } from '@nestjs/common';
import type { Request, Response } from 'express';
import * as fs from 'fs';
import * as path from 'path';
import { JwtAuthGuard } from '../common/guards/auth.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import type { AuthUser } from '../common/interfaces/auth-user.interface';
import { SeoSettingsService } from './seo-settings.service';
import { WP_PLUGIN_FILENAME } from './seo-settings.constants';

@Controller('wordpress-plugin')
export class WordpressPluginController {
  constructor(private readonly service: SeoSettingsService) {}

  @Get('download')
  downloadZip(@Res() res: Response) {
    const candidates = [
      path.resolve(process.cwd(), 'assets', WP_PLUGIN_FILENAME),
      path.resolve(process.cwd(), 'apps', 'api', 'assets', WP_PLUGIN_FILENAME),
      path.resolve(__dirname, '..', '..', '..', 'assets', WP_PLUGIN_FILENAME),
      path.resolve(process.cwd(), WP_PLUGIN_FILENAME),
      path.resolve(process.cwd(), '..', '..', WP_PLUGIN_FILENAME),
      path.resolve(
        process.cwd(),
        '..',
        '..',
        'apps',
        'web',
        'public',
        'downloads',
        WP_PLUGIN_FILENAME,
      ),
    ];
    const zipPath = candidates.find((p) => fs.existsSync(p));
    if (!zipPath) {
      return res
        .status(404)
        .json({ ok: false, message: `Không tìm thấy gói plugin ${WP_PLUGIN_FILENAME}.` });
    }
    res.setHeader('Content-Type', 'application/zip');
    res.setHeader('Content-Disposition', `attachment; filename="${WP_PLUGIN_FILENAME}"`);
    res.setHeader('Cache-Control', 'no-cache');
    return res.sendFile(zipPath);
  }

  @Post('pairing-code')
  @UseGuards(JwtAuthGuard)
  createPairingCode(@CurrentUser() user: AuthUser) {
    return this.service.generateWpPairingCode(user.id);
  }

  @Post('pair')
  @HttpCode(200)
  pair(@Req() req: Request) {
    const body = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<
      string,
      unknown
    >;
    return this.service.pairWordpressPlugin(body, req.ip || req.socket.remoteAddress);
  }

  @Get('entitlement')
  getEntitlement(@Req() req: Request) {
    return this.service.getWordpressPluginEntitlement(req);
  }

  @Post('updates/check')
  @HttpCode(200)
  checkUpdates(@Req() req: Request) {
    return this.service.checkWordpressPluginUpdate(req);
  }

  @Post('publish-guard/intent-checks')
  @HttpCode(200)
  enqueueIntentCheck(@Req() req: Request) {
    return this.service.enqueueWpIntentCheck(req);
  }

  @Get('publish-guard/intent-checks/:jobId')
  getIntentCheckStatus(@Req() req: Request, @Param('jobId') jobId: string) {
    return this.service.getWpIntentCheckStatus(req, jobId);
  }
  @Post('disconnect')
  @HttpCode(200)
  disconnect(@Req() req: Request) {
    return this.service.disconnectWordpressPlugin(req);
  }

  @Post('connections/:siteId/revoke')
  @UseGuards(JwtAuthGuard)
  @HttpCode(200)
  revoke(@CurrentUser() user: AuthUser, @Param('siteId') siteId: string) {
    return this.service.revokeWpPairing(user.id, siteId);
  }

  @Post('ai-seo/suggestions')
  @HttpCode(200)
  enqueueAi(@Req() req: Request) {
    return this.service.enqueueWpAiSuggestions(req);
  }

  @Get('ai-seo/suggestions/:jobId')
  aiStatus(@Req() req: Request, @Param('jobId') jobId: string) {
    return this.service.getWpAiSuggestions(req, jobId);
  }
}
