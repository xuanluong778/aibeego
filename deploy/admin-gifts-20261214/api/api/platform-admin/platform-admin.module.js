const adminGiftController=require("./admin-gifts.controller"),adminGiftService=require("./admin-gifts.service");
"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.PlatformAdminModule = void 0;
const common_1 = require("@nestjs/common");
const auth_module_1 = require("../auth/auth.module");
const platform_admin_controller_1 = require("./platform-admin.controller");
const platform_admin_service_1 = require("./platform-admin.service");
const platform_admin_ops_service_1 = require("./platform-admin-ops.service");
const credit_costs_admin_controller_1 = require("./credit-costs-admin.controller");
const credit_costs_admin_service_1 = require("./credit-costs-admin.service");
let PlatformAdminModule = class PlatformAdminModule {
};
exports.PlatformAdminModule = PlatformAdminModule;
exports.PlatformAdminModule = PlatformAdminModule = __decorate([
    (0, common_1.Module)({
        imports: [auth_module_1.AuthModule],
        controllers: [platform_admin_controller_1.PlatformAdminController, credit_costs_admin_controller_1.CreditCostsAdminController,adminGiftController.AdminGiftsController],
        providers: [platform_admin_service_1.PlatformAdminService, platform_admin_ops_service_1.PlatformAdminOpsService, credit_costs_admin_service_1.CreditCostsAdminService,adminGiftService.AdminGiftsService],
    })
], PlatformAdminModule);
//# sourceMappingURL=platform-admin.module.js.map