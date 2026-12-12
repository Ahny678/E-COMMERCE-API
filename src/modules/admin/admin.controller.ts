import { inject } from 'inversify';
import { controller, httpGet, httpPost, requestParam } from 'inversify-express-utils';
import { TYPES } from '../../types';
import { adminOnly } from '../../common/middleware';
import { toId } from '../../common/errors';
import { AdminService } from './admin.service';

@controller('/admin', ...adminOnly)
export class AdminController {
  constructor(@inject(TYPES.AdminService) private admin: AdminService) {}

  @httpGet('/orders')
  orders() {
    return this.admin.listOrders();
  }

  @httpGet('/payments')
  payments() {
    return this.admin.listPayments();
  }

  @httpPost('/orders/:id/ship')
  ship(@requestParam('id') id: string) {
    return this.admin.ship(toId(id));
  }
}
