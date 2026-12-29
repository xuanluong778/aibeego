"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.ContentAdsStudioModule = void 0;
const common_1 = require("@nestjs/common");
const config_1 = require("@nestjs/config");
const node_path_1 = require("node:path");
const database_1 = require("@marketingspa/database");
const shared_1 = require("@marketingspa/shared");
const openai_service_1 = require("../../openai/openai.service");
const credit_service_1 = require("../../credit/credit.service");
const rate_limit_service_1 = require("../../common/services/rate-limit.service");
const redis_constants_1 = require("../../redis/redis.constants");
const studio_service_1 = require("./studio.service");
const studio_controller_1 = require("./studio.controller");
let ContentAdsStudioModule = class ContentAdsStudioModule {
};
exports.ContentAdsStudioModule = ContentAdsStudioModule;
exports.ContentAdsStudioModule = ContentAdsStudioModule = __decorate([
    (0, common_1.Module)({
        controllers: [studio_controller_1.ContentAdsStudioController],
        providers: [
            {
                provide: studio_service_1.STUDIO_DEPS,
                inject: [redis_constants_1.REDIS_CLIENT, config_1.ConfigService, openai_service_1.OpenAiService, credit_service_1.CreditService, rate_limit_service_1.RateLimitService],
                useFactory: (redis, config, ai, credit, rate) => ({
                    redis,
                    ai,
                    redisUrl: config.get('REDIS_URL', 'redis://localhost:6379'),
                    prefix: config.get('QUEUE_PREFIX', 'marketingspa'),
                    storage: (0, node_path_1.resolve)(config.get('CONTENT_ADS_STUDIO_STORAGE_DIR') ||
                        (0, node_path_1.join)(process.cwd(), 'uploads-private', 'content-ads-studio')),
                    rateLimit: (key, max, window, message) => rate.assertWithinLimit(key, max, window, message),
                    audioRate: () => credit.getFeatureCost('video.transcribe'),
                    runMedia: (user, reference, fn) => database_1.creditCallContext.run({
                        organizationId: user.organizationId,
                        featureCode: 'content_ai.suggest',
                        referenceId: `studio:${reference}`,
                        contentEditorFree: true,
                    }, fn),
                    transcribe: async (user, id, buffer, start, end) => {
                        if (!ai.isConfigured())
                            throw new Error('Chưa cấu hình phiên âm.');
                        const amount = (0, shared_1.transcriptionCreditAmount)(await credit.getFeatureCost('video.transcribe'), end - start);
                        return credit.runPaidFeature({ entitlementFeature:"content_ads_check",
                            organizationId: user.organizationId,
                            featureCode: 'video.transcribe',
                            amount,
                            referenceId: `content-ads-audio:${id}:${start}`,
                            metadata: { durationSeconds: end - start, studio: true },
                            fn: async (paid) => {
                                paid.markProviderStarted();
                                return (await ai.transcribeAudio({
                                    buffer,
                                    filename: 'studio-audio.mp3',
                                    mimeType: 'audio/mpeg',
                                    language: 'vi',
                                })).text;
                            },
                        });
                    },
                }),
            },
            studio_service_1.ContentAdsStudioService,
        ],
    })
], ContentAdsStudioModule);
//# sourceMappingURL=studio.module.js.map