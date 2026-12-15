import { asyncHandler, currentUser } from '../utils/asyncHandler';
import { pageMeta, sendSuccess } from '../utils/response';
import * as requestService from '../services/request.service';
import type {
  CancelRequestInput,
  CreateRequestInput,
  ProviderStatusInput,
  RequestListQuery,
} from '../validators/request.validators';

export const create = asyncHandler(async (req, res) => {
  const request = await requestService.createRequest(currentUser(req), req.body as CreateRequestInput);
  sendSuccess(res, request, { status: 201, message: 'Service request submitted' });
});

export const listMine = asyncHandler(async (req, res) => {
  const query = req.query as unknown as RequestListQuery;
  const { items, total } = await requestService.listCustomerRequests(currentUser(req).id, query);
  sendSuccess(res, items, { meta: pageMeta(query.page, query.limit, total) });
});

export const customerDashboard = asyncHandler(async (req, res) => {
  sendSuccess(res, await requestService.getCustomerDashboard(currentUser(req).id));
});

export const getOne = asyncHandler(async (req, res) => {
  sendSuccess(res, await requestService.getRequestForUser(currentUser(req), req.params.id as string));
});

export const cancel = asyncHandler(async (req, res) => {
  const request = await requestService.cancelRequest(
    currentUser(req),
    req.params.id as string,
    req.body as CancelRequestInput,
  );
  sendSuccess(res, request, { message: 'Request cancelled' });
});

/* ------------------------------ provider ----------------------------- */
export const listForProvider = asyncHandler(async (req, res) => {
  const query = req.query as unknown as RequestListQuery;
  const { items, total } = await requestService.listProviderRequests(currentUser(req).id, query);
  sendSuccess(res, items, { meta: pageMeta(query.page, query.limit, total) });
});

export const providerDashboard = asyncHandler(async (req, res) => {
  sendSuccess(res, await requestService.getProviderDashboard(currentUser(req).id));
});

export const updateStatus = asyncHandler(async (req, res) => {
  const request = await requestService.updateProviderRequestStatus(
    currentUser(req),
    req.params.id as string,
    req.body as ProviderStatusInput,
  );
  sendSuccess(res, request, { message: `Request marked as ${request.status.replace('_', ' ').toLowerCase()}` });
});
