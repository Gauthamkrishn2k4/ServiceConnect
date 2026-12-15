import { Router } from 'express';
import * as auth from '../controllers/auth.controller';
import * as category from '../controllers/category.controller';
import * as provider from '../controllers/provider.controller';
import * as request from '../controllers/request.controller';
import * as admin from '../controllers/admin.controller';
import { authenticate, requireRole } from '../middleware/auth';
import { authLimiter } from '../middleware/security';
import { validate } from '../middleware/validate';
import { idParamSchema } from '../validators/common';
import { loginSchema, registerSchema, updateMeSchema } from '../validators/auth.validators';
import {
  categoryStatusSchema,
  createCategorySchema,
  updateCategorySchema,
} from '../validators/category.validators';
import {
  availabilitySchema,
  daySlotsQuerySchema,
  listingListQuerySchema,
  listingSchema,
  providerListQuerySchema,
  providerProfileSchema,
} from '../validators/provider.validators';
import {
  adminRequestListQuerySchema,
  cancelRequestSchema,
  createRequestSchema,
  providerStatusSchema,
  requestListQuerySchema,
} from '../validators/request.validators';
import {
  adminUserListQuerySchema,
  providerApprovalSchema,
  userAccountStatusSchema,
} from '../validators/admin.validators';

const api = Router();

/* ------------------------------ auth -------------------------------- */
const authRouter = Router();
authRouter.post('/register', authLimiter, validate({ body: registerSchema }), auth.register);
authRouter.post('/login', authLimiter, validate({ body: loginSchema }), auth.login);
authRouter.post('/logout', auth.logout);
authRouter.get('/me', authenticate, auth.me);
authRouter.patch('/me', authenticate, validate({ body: updateMeSchema }), auth.updateMe);
api.use('/auth', authRouter);

/* --------------------------- public data ----------------------------- */
api.get('/categories', category.listPublic);

const providersRouter = Router();
providersRouter.get('/', validate({ query: providerListQuerySchema }), provider.search);
providersRouter.get('/:id', validate({ params: idParamSchema }), provider.publicProfile);
providersRouter.get(
  '/:id/availability',
  validate({ params: idParamSchema, query: daySlotsQuerySchema }),
  provider.publicDaySlots,
);
api.use('/providers', providersRouter);

/* ----------------------------- provider ------------------------------ */
const providerRouter = Router();
providerRouter.use(authenticate, requireRole('PROVIDER'));
providerRouter.get('/profile', provider.getProfile);
providerRouter.put('/profile', validate({ body: providerProfileSchema }), provider.upsertProfile);
providerRouter.get('/services', validate({ query: listingListQuerySchema }), provider.listListings);
providerRouter.post('/services', validate({ body: listingSchema }), provider.createListing);
providerRouter.put('/services/:id', validate({ params: idParamSchema, body: listingSchema }), provider.updateListing);
providerRouter.delete('/services/:id', validate({ params: idParamSchema }), provider.deactivateListing);
providerRouter.get('/availability', provider.getAvailability);
providerRouter.put('/availability', validate({ body: availabilitySchema }), provider.updateAvailability);
providerRouter.get('/dashboard', request.providerDashboard);
providerRouter.get('/requests', validate({ query: requestListQuerySchema }), request.listForProvider);
providerRouter.patch(
  '/requests/:id/status',
  validate({ params: idParamSchema, body: providerStatusSchema }),
  request.updateStatus,
);
api.use('/provider', providerRouter);

/* ----------------------------- requests ------------------------------ */
const requestsRouter = Router();
requestsRouter.use(authenticate);
requestsRouter.post('/', requireRole('CUSTOMER'), validate({ body: createRequestSchema }), request.create);
requestsRouter.get('/my', requireRole('CUSTOMER'), validate({ query: requestListQuerySchema }), request.listMine);
requestsRouter.get('/dashboard', requireRole('CUSTOMER'), request.customerDashboard);
requestsRouter.patch(
  '/:id/cancel',
  requireRole('CUSTOMER'),
  validate({ params: idParamSchema, body: cancelRequestSchema }),
  request.cancel,
);
// Any authenticated role; ownership (customer / assigned provider / admin) is enforced in the service.
requestsRouter.get('/:id', validate({ params: idParamSchema }), request.getOne);
api.use('/requests', requestsRouter);

/* ------------------------------- admin ------------------------------- */
const adminRouter = Router();
adminRouter.use(authenticate, requireRole('ADMIN'));
adminRouter.get('/dashboard', admin.dashboard);
adminRouter.get('/categories', category.listAdmin);
adminRouter.post('/categories', validate({ body: createCategorySchema }), category.create);
adminRouter.put('/categories/:id', validate({ params: idParamSchema, body: updateCategorySchema }), category.update);
adminRouter.patch(
  '/categories/:id/status',
  validate({ params: idParamSchema, body: categoryStatusSchema }),
  category.setStatus,
);
adminRouter.get('/users', validate({ query: adminUserListQuerySchema }), admin.listUsers);
adminRouter.patch(
  '/users/:id/status',
  validate({ params: idParamSchema, body: userAccountStatusSchema }),
  admin.setUserStatus,
);
adminRouter.patch(
  '/providers/:id/status',
  validate({ params: idParamSchema, body: providerApprovalSchema }),
  admin.setProviderApproval,
);
adminRouter.get('/requests', validate({ query: adminRequestListQuerySchema }), admin.listRequests);
api.use('/admin', adminRouter);

export const apiRouter = api;
