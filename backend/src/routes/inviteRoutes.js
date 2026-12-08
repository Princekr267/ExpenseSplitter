import { Router } from 'express';
import {
  previewInviteCode,
  getInviteDetails,
  claimInviteCode,
} from '../controllers/inviteController.js';
import { authenticate } from '../middleware/authMiddleware.js';
import { publicLinkLimiter } from '../middleware/rateLimiter.js';
import { validate } from '../middleware/validate.js';
import { opaqueTokenParamSchema } from '../validations/common.js';

const router = Router();

// Public preview endpoint (rate-limited, returns valid/invalid reason without leaking data)
router.get('/:code/preview', publicLinkLimiter, validate(opaqueTokenParamSchema('code')), previewInviteCode);

// Inspect invite code (backward compatibility)
router.get('/:code', publicLinkLimiter, validate(opaqueTokenParamSchema('code')), getInviteDetails);

// Claim invite code (requires user authentication, idempotent, row-locked)
router.post('/:code/claim', authenticate, validate(opaqueTokenParamSchema('code')), claimInviteCode);
router.post('/:code/accept', authenticate, validate(opaqueTokenParamSchema('code')), claimInviteCode);

export default router;

