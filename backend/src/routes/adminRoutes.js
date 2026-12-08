import { Router } from 'express';
import {
  getSystemStats,
  getUsers,
  getUserDetail,
  toggleUserStatus,
  changeUserRole,
  forceSignOutUser,
  updateUserDisplayName,
  getAdminGroups,
  getAdminGroupLedger,
  freezeGroup,
  unfreezeGroup,
  reopenGroupAdmin,
  restoreGroupAdmin,
  transferGroupHost,
  getAdminSettings,
  updateAdminSettings,
  getAuditLogs,
  getResetRequests,
  dismissResetRequest,
  generateResetCredential,
  impersonateUser,
  runIntegrity,
  getIntegrityReport,
  getAdminShareLinks,
  revokeShareLink,
  revokeGroupShareLinks,
  getAdminExpenses,
  getAdminPayments,
  overrideExpense,
  overridePayment,
  exportEntity,
} from '../controllers/adminController.js';
import { authenticate } from '../middleware/authMiddleware.js';
import { requireAdmin } from '../middleware/roleMiddleware.js';
import { validate } from '../middleware/validate.js';
import { adminAnalyticsQuerySchema } from '../validations/analyticsValidation.js';
import {
  toggleUserStatusSchema,
  changeUserRoleSchema,
  forceSignOutUserSchema,
  impersonateUserSchema,
  updateUserDisplayNameSchema,
  generateResetCredentialSchema,
  transferGroupHostSchema,
  freezeGroupSchema,
  unfreezeGroupSchema,
  reopenGroupAdminSchema,
  restoreGroupAdminSchema,
  updateAdminSettingsSchema,
  overrideExpenseSchema,
  overridePaymentSchema,
  exportEntitySchema,
  dismissResetRequestSchema,
  getUserDetailSchema,
  getAdminGroupLedgerSchema,
  revokeShareLinkAdminSchema,
  revokeGroupShareLinksSchema,
} from '../validations/adminValidation.js';
import { getAdminAnalytics } from '../controllers/analyticsController.js';

const router = Router();

// Guard all admin routes: authenticate -> requireAdmin (re-reads role & isActive from DB)
router.use(authenticate, requireAdmin);

// Overview / stats & analytics
router.get('/stats', getSystemStats);
router.get('/analytics', validate(adminAnalyticsQuerySchema), getAdminAnalytics);


// Users management
router.get('/users', getUsers);
router.get('/users/:userId', validate(getUserDetailSchema), getUserDetail);
router.patch('/users/:userId/status', validate(toggleUserStatusSchema), toggleUserStatus);
router.patch('/users/:userId/role', validate(changeUserRoleSchema), changeUserRole);
router.post('/users/:userId/force-sign-out', validate(forceSignOutUserSchema), forceSignOutUser);
router.post('/users/:userId/impersonate', validate(impersonateUserSchema), impersonateUser);
router.patch('/users/:userId/name', validate(updateUserDisplayNameSchema), updateUserDisplayName);
router.post('/users/:id/reset-credential', validate(generateResetCredentialSchema), generateResetCredential);

// Groups management
router.get('/groups', getAdminGroups);
router.get('/groups/:groupId', validate(getAdminGroupLedgerSchema), getAdminGroupLedger);
router.post('/groups/:groupId/freeze', validate(freezeGroupSchema), freezeGroup);
router.post('/groups/:groupId/unfreeze', validate(unfreezeGroupSchema), unfreezeGroup);
router.post('/groups/:groupId/reopen', validate(reopenGroupAdminSchema), reopenGroupAdmin);
router.post('/groups/:groupId/restore', validate(restoreGroupAdminSchema), restoreGroupAdmin);
router.post('/groups/:groupId/transfer-host', validate(transferGroupHostSchema), transferGroupHost);

// Expenses & Payments oversight
router.get('/expenses', getAdminExpenses);
router.post('/expenses/:id/override', validate(overrideExpenseSchema), overrideExpense);
router.get('/payments', getAdminPayments);
router.post('/payments/:id/override', validate(overridePaymentSchema), overridePayment);

// Share links & invites oversight
router.get('/share-links', getAdminShareLinks);
router.post('/share-links/:personId/revoke', validate(revokeShareLinkAdminSchema), revokeShareLink);
router.post('/share-links/group/:groupId/revoke-all', validate(revokeGroupShareLinksSchema), revokeGroupShareLinks);

// Data integrity checker
router.get('/integrity', getIntegrityReport);
router.post('/integrity/run', runIntegrity);

// System settings
router.get('/settings', getAdminSettings);
router.put('/settings', validate(updateAdminSettingsSchema), updateAdminSettings);
router.patch('/settings', validate(updateAdminSettingsSchema), updateAdminSettings);

// Reset requests queue
router.get('/reset-requests', getResetRequests);
router.post('/reset-requests/:id/dismiss', validate(dismissResetRequestSchema), dismissResetRequest);

// Audit logs
router.get('/audit-logs', getAuditLogs);

// CSV Export
router.post('/export/:entity', validate(exportEntitySchema), exportEntity);

export default router;
