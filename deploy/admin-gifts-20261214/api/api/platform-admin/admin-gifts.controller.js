"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
var _a;
Object.defineProperty(exports, "__esModule", { value: true });
exports.AdminGiftsController = void 0;
const common_1 = require("@nestjs/common");
const auth_guard_1 = require("../common/guards/auth.guard");
const platform_admin_guard_1 = require("../common/guards/platform-admin.guard");
const current_user_decorator_1 = require("../common/decorators/current-user.decorator");
const admin_gifts_service_1 = require("./admin-gifts.service");
let AdminGiftsController = class AdminGiftsController {
    gifts;
    constructor(gifts) {
        this.gifts = gifts;
    }
    bootstrap(actor, id) {
        return this.gifts.bootstrap(actor, id);
    }
    preview(actor, id, input) {
        return this.gifts.preview(actor, id, input);
    }
    confirm(actor, id, input) {
        return this.gifts.confirm(actor, id, input);
    }
    revoke(actor, id, giftId, input) {
        return this.gifts.revoke(actor, id, giftId, input);
    }
};
exports.AdminGiftsController = AdminGiftsController;
__decorate([
    (0, common_1.Get)(),
    __param(0, (0, current_user_decorator_1.CurrentUser)()),
    __param(1, (0, common_1.Param)('organizationId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String]),
    __metadata("design:returntype", void 0)
], AdminGiftsController.prototype, "bootstrap", null);
__decorate([
    (0, common_1.Post)('preview'),
    (0, common_1.HttpCode)(200),
    __param(0, (0, current_user_decorator_1.CurrentUser)()),
    __param(1, (0, common_1.Param)('organizationId')),
    __param(2, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, Object]),
    __metadata("design:returntype", void 0)
], AdminGiftsController.prototype, "preview", null);
__decorate([
    (0, common_1.Post)('confirm'),
    (0, common_1.HttpCode)(201),
    __param(0, (0, current_user_decorator_1.CurrentUser)()),
    __param(1, (0, common_1.Param)('organizationId')),
    __param(2, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, Object]),
    __metadata("design:returntype", void 0)
], AdminGiftsController.prototype, "confirm", null);
__decorate([
    (0, common_1.Post)(':giftId/revoke'),
    (0, common_1.HttpCode)(200),
    __param(0, (0, current_user_decorator_1.CurrentUser)()),
    __param(1, (0, common_1.Param)('organizationId')),
    __param(2, (0, common_1.Param)('giftId')),
    __param(3, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, String, Object]),
    __metadata("design:returntype", void 0)
], AdminGiftsController.prototype, "revoke", null);
exports.AdminGiftsController = AdminGiftsController = __decorate([
    (0, common_1.Controller)('admin/organizations/:organizationId/gifts'),
    (0, common_1.UseGuards)(auth_guard_1.JwtAuthGuard, platform_admin_guard_1.PlatformAdminGuard),
    __metadata("design:paramtypes", [typeof (_a = typeof admin_gifts_service_1.AdminGiftsService !== "undefined" && admin_gifts_service_1.AdminGiftsService) === "function" ? _a : Object])
], AdminGiftsController);
