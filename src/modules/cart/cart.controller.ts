import { Request } from 'express';
import Joi from 'joi';
import { inject } from 'inversify';
import {
  controller,
  httpDelete,
  httpGet,
  httpPut,
  request,
  requestBody,
  requestParam,
} from 'inversify-express-utils';
import { TYPES } from '../../types';
import { authenticate, validate } from '../../common/middleware';
import { toId } from '../../common/errors';
import { CartService } from './cart.service';

const quantitySchema = Joi.object({ quantity: Joi.number().integer().min(1).required() });

@controller('/cart', authenticate)
export class CartController {
  constructor(@inject(TYPES.CartService) private cart: CartService) {}

  @httpGet('/')
  get(@request() req: Request) {
    return this.cart.get(req.user!.id);
  }

  @httpPut('/items/:productId', validate(quantitySchema))
  setItem(
    @request() req: Request,
    @requestParam('productId') productId: string,
    @requestBody() body: { quantity: number },
  ) {
    return this.cart.setItem(req.user!.id, toId(productId), body.quantity);
  }

  @httpDelete('/items/:productId')
  removeItem(@request() req: Request, @requestParam('productId') productId: string) {
    return this.cart.removeItem(req.user!.id, toId(productId));
  }
}
