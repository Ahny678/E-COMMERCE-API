import { Request } from 'express';
import { inject } from 'inversify';
import { controller, httpGet, request, requestParam } from 'inversify-express-utils';
import { TYPES } from '../../types';
import { authenticate } from '../../common/middleware';
import { toId } from '../../common/errors';
import { OrderService } from './order.service';

@controller('/orders', authenticate)
export class OrderController {
  constructor(@inject(TYPES.OrderService) private orders: OrderService) {}

  @httpGet('/')
  list(@request() req: Request) {
    return this.orders.list(req.user!.id);
  }

  @httpGet('/:id')
  get(@request() req: Request, @requestParam('id') id: string) {
    return this.orders.get(req.user!.id, toId(id));
  }
}
