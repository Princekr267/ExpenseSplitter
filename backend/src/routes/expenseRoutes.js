import { Router } from 'express';
import {
  createExpense,
  getExpenses,
  updateExpense,
  deleteExpense,
  clearExpenseSplit,
  unclearExpenseSplit,
} from '../controllers/expenseController.js';
import { authenticate } from '../middleware/authMiddleware.js';
import { requireGroupHost, requireGroupAccess } from '../middleware/roleMiddleware.js';
import { validate } from '../middleware/validate.js';
import {
  createExpenseSchema,
  updateExpenseSchema,
  expenseParamsSchema,
  clearExpenseSplitSchema,
  unclearExpenseSplitSchema,
} from '../validations/expenseValidation.js';
import { groupIdParamSchema } from '../validations/groupValidation.js';

const router = Router({ mergeParams: true });

router.use(authenticate);

router.post('/', requireGroupHost, validate(createExpenseSchema), createExpense);
router.get('/', validate(groupIdParamSchema), requireGroupAccess, getExpenses);
router.patch('/:expenseId', requireGroupHost, validate(updateExpenseSchema), updateExpense);
router.delete('/:expenseId', requireGroupHost, validate(expenseParamsSchema), deleteExpense);

// Host marks one person's share of a bill "Cleared" (settled without a
// payment) or reverses it. The cleared flag and reason travel with the
// expense's splits in the GET response, so no extra fetch is needed.
router.post('/:expenseId/clear', requireGroupHost, validate(clearExpenseSplitSchema), clearExpenseSplit);
router.post('/:expenseId/unclear', requireGroupHost, validate(unclearExpenseSplitSchema), unclearExpenseSplit);

export default router;
