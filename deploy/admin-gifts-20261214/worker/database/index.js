"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __exportStar = (this && this.__exportStar) || function(m, exports) {
    for (var p in m) if (p !== "default" && !Object.prototype.hasOwnProperty.call(exports, p)) __createBinding(exports, m, p);
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.recordActivationEvent = exports.ACTIVATION_EVENT = exports.CreditError = exports.CreditLedger = exports.isCustomer360TestTag = exports.CUSTOMER_360_TEST_TAG = exports.backfillLeadCustomerId = exports.linkMessagingIdentityToCustomerByPhone = exports.resolveCustomerForIngress = exports.drainCustomerOutbox = exports.processCustomerOutboxEvent = exports.enqueueCustomerOutboxEvent = exports.mergeCustomersSsot = exports.reassignCustomerForeignKeys = exports.applyCustomerSsotUpdate = exports.createOrReuseCustomerSsot = exports.CustomerEmailPhoneSplitError = exports.CustomerIdentityConflictError = exports.claimPrimaryEmailPhoneIdentities = exports.claimCustomerIdentity = exports.CUSTOMER_360_LOCK_KIND_ORDER = exports.messagingIdentityLock = exports.phoneIdentityLock = exports.emailIdentityLock = exports.customer360CustomerLockKey = exports.customer360PhoneLockKey = exports.customer360EmailLockKey = exports.lockCustomer360Identities = exports.lockCustomer360Keys = exports.projectCustomer360Event = exports.applyPrismaPoolEnv = exports.withPrismaPoolParams = exports.PrismaClient = exports.prisma = void 0;
const client_1 = require("@prisma/client");
Object.defineProperty(exports, "PrismaClient", { enumerable: true, get: function () { return client_1.PrismaClient; } });
const prisma_url_1 = require("./prisma-url");
(0, prisma_url_1.applyPrismaPoolEnv)();
/** Singleton Prisma client - dùng chung cho api và worker */
const globalForPrisma = globalThis;
exports.prisma = globalForPrisma.prisma ??
    new client_1.PrismaClient({
        log: process.env.NODE_ENV === 'development' ? ['query', 'error', 'warn'] : ['error'],
    });
if (process.env.NODE_ENV !== 'production') {
    globalForPrisma.prisma = exports.prisma;
}
__exportStar(require("./credit-context"), exports);
var prisma_url_2 = require("./prisma-url");
Object.defineProperty(exports, "withPrismaPoolParams", { enumerable: true, get: function () { return prisma_url_2.withPrismaPoolParams; } });
Object.defineProperty(exports, "applyPrismaPoolEnv", { enumerable: true, get: function () { return prisma_url_2.applyPrismaPoolEnv; } });
__exportStar(require("@prisma/client"), exports);
__exportStar(require("./hrm-attendance-calc"), exports);
__exportStar(require("./hrm-leave-calc"), exports);
__exportStar(require("./messaging-phone.util"), exports);
__exportStar(require("./customer-normalize.util"), exports);
__exportStar(require("./customer-source.util"), exports);
var customer_360_projector_1 = require("./customer-360-projector");
Object.defineProperty(exports, "projectCustomer360Event", { enumerable: true, get: function () { return customer_360_projector_1.projectCustomer360Event; } });
var customer_360_lock_1 = require("./customer-360-lock");
Object.defineProperty(exports, "lockCustomer360Keys", { enumerable: true, get: function () { return customer_360_lock_1.lockCustomer360Keys; } });
Object.defineProperty(exports, "lockCustomer360Identities", { enumerable: true, get: function () { return customer_360_lock_1.lockCustomer360Identities; } });
Object.defineProperty(exports, "customer360EmailLockKey", { enumerable: true, get: function () { return customer_360_lock_1.customer360EmailLockKey; } });
Object.defineProperty(exports, "customer360PhoneLockKey", { enumerable: true, get: function () { return customer_360_lock_1.customer360PhoneLockKey; } });
Object.defineProperty(exports, "customer360CustomerLockKey", { enumerable: true, get: function () { return customer_360_lock_1.customer360CustomerLockKey; } });
Object.defineProperty(exports, "emailIdentityLock", { enumerable: true, get: function () { return customer_360_lock_1.emailIdentityLock; } });
Object.defineProperty(exports, "phoneIdentityLock", { enumerable: true, get: function () { return customer_360_lock_1.phoneIdentityLock; } });
Object.defineProperty(exports, "messagingIdentityLock", { enumerable: true, get: function () { return customer_360_lock_1.messagingIdentityLock; } });
Object.defineProperty(exports, "CUSTOMER_360_LOCK_KIND_ORDER", { enumerable: true, get: function () { return customer_360_lock_1.CUSTOMER_360_LOCK_KIND_ORDER; } });
var customer_360_identities_1 = require("./customer-360-identities");
Object.defineProperty(exports, "claimCustomerIdentity", { enumerable: true, get: function () { return customer_360_identities_1.claimCustomerIdentity; } });
Object.defineProperty(exports, "claimPrimaryEmailPhoneIdentities", { enumerable: true, get: function () { return customer_360_identities_1.claimPrimaryEmailPhoneIdentities; } });
Object.defineProperty(exports, "CustomerIdentityConflictError", { enumerable: true, get: function () { return customer_360_identities_1.CustomerIdentityConflictError; } });
Object.defineProperty(exports, "CustomerEmailPhoneSplitError", { enumerable: true, get: function () { return customer_360_identities_1.CustomerEmailPhoneSplitError; } });
var customer_360_write_1 = require("./customer-360-write");
Object.defineProperty(exports, "createOrReuseCustomerSsot", { enumerable: true, get: function () { return customer_360_write_1.createOrReuseCustomerSsot; } });
Object.defineProperty(exports, "applyCustomerSsotUpdate", { enumerable: true, get: function () { return customer_360_write_1.applyCustomerSsotUpdate; } });
var customer_360_merge_1 = require("./customer-360-merge");
Object.defineProperty(exports, "reassignCustomerForeignKeys", { enumerable: true, get: function () { return customer_360_merge_1.reassignCustomerForeignKeys; } });
Object.defineProperty(exports, "mergeCustomersSsot", { enumerable: true, get: function () { return customer_360_merge_1.mergeCustomersSsot; } });
var customer_360_outbox_1 = require("./customer-360-outbox");
Object.defineProperty(exports, "enqueueCustomerOutboxEvent", { enumerable: true, get: function () { return customer_360_outbox_1.enqueueCustomerOutboxEvent; } });
Object.defineProperty(exports, "processCustomerOutboxEvent", { enumerable: true, get: function () { return customer_360_outbox_1.processCustomerOutboxEvent; } });
Object.defineProperty(exports, "drainCustomerOutbox", { enumerable: true, get: function () { return customer_360_outbox_1.drainCustomerOutbox; } });
var customer_360_ingress_1 = require("./customer-360-ingress");
Object.defineProperty(exports, "resolveCustomerForIngress", { enumerable: true, get: function () { return customer_360_ingress_1.resolveCustomerForIngress; } });
Object.defineProperty(exports, "linkMessagingIdentityToCustomerByPhone", { enumerable: true, get: function () { return customer_360_ingress_1.linkMessagingIdentityToCustomerByPhone; } });
Object.defineProperty(exports, "backfillLeadCustomerId", { enumerable: true, get: function () { return customer_360_ingress_1.backfillLeadCustomerId; } });
Object.defineProperty(exports, "CUSTOMER_360_TEST_TAG", { enumerable: true, get: function () { return customer_360_ingress_1.CUSTOMER_360_TEST_TAG; } });
Object.defineProperty(exports, "isCustomer360TestTag", { enumerable: true, get: function () { return customer_360_ingress_1.isCustomer360TestTag; } });
var credit_ledger_1 = require("./credit-ledger");
Object.defineProperty(exports, "CreditLedger", { enumerable: true, get: function () { return credit_ledger_1.CreditLedger; } });
Object.defineProperty(exports, "CreditError", { enumerable: true, get: function () { return credit_ledger_1.CreditError; } });
var activation_events_1 = require("./activation-events");
Object.defineProperty(exports, "ACTIVATION_EVENT", { enumerable: true, get: function () { return activation_events_1.ACTIVATION_EVENT; } });
Object.defineProperty(exports, "recordActivationEvent", { enumerable: true, get: function () { return activation_events_1.recordActivationEvent; } });
__exportStar(require("./plan-policy"), exports);
__exportStar(require("./work-member-policy"), exports);
//# sourceMappingURL=index.js.map
{const extra=require("./gift-entitlements");for(const key of Object.keys(extra))if(key!=="default"&&!Object.prototype.hasOwnProperty.call(exports,key))Object.defineProperty(exports,key,{enumerable:true,get:()=>extra[key]});}
