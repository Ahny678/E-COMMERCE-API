import { Request } from 'express';
import { inject } from 'inversify';
import { controller, httpGet, httpPost, request, requestParam } from 'inversify-express-utils';
import { TYPES } from '../../types';
import { adminOnly } from '../../common/middleware';
import { toId } from '../../common/errors';
import { AdminService } from './admin.service';

@controller('/admin', ...adminOnly)
export class AdminController {
  constructor(@inject(TYPES.AdminService) private admin: AdminService) {}

  @httpGet('/orders')
  orders(@request() req: Request) {
    return this.admin.listOrders(req.user!);
  }

  @httpGet('/payments')
  payments(@request() req: Request) {
    return this.admin.listPayments(req.user!);
  }

  @httpPost('/orders/:id/ship')
  ship(@request() req: Request, @requestParam('id') id: string) {
    return this.admin.ship(req.user!, toId(id));
  }
}
