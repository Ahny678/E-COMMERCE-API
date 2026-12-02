import Joi from 'joi';
import { inject } from 'inversify';
import { controller, httpGet, httpPut, requestBody, requestParam } from 'inversify-express-utils';
import { TYPES } from '../../types';
import { adminOnly, validate } from '../../common/middleware';
import { toId } from '../../common/errors';
import { InventoryService } from './inventory.service';

const quantitySchema = Joi.object({ quantity: Joi.number().integer().min(0).required() });

@controller('/inventory', ...adminOnly)
export class InventoryController {
  constructor(@inject(TYPES.InventoryService) private inventory: InventoryService) {}

  @httpGet('/:productId')
  get(@requestParam('productId') id: string) {
    return this.inventory.get(toId(id));
  }

  @httpPut('/:productId', validate(quantitySchema))
  set(@requestParam('productId') id: string, @requestBody() body: { quantity: number }) {
    return this.inventory.setQuantity(toId(id), body.quantity);
  }
}
