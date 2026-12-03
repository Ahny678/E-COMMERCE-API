import { Request } from 'express';
import Joi from 'joi';
import { inject } from 'inversify';
import { controller, httpPost, request, requestBody } from 'inversify-express-utils';
import { TYPES } from '../../types';
import { authenticate, validate } from '../../common/middleware';
import { CheckoutService } from './checkout.service';

const checkoutSchema = Joi.object({
  addressId: Joi.number().integer().required(),
  discountCode: Joi.string(),
});

@controller('/checkout', authenticate)
export class CheckoutController {
  constructor(@inject(TYPES.CheckoutService) private checkout: CheckoutService) {}

  @httpPost('/', validate(checkoutSchema))
  create(@request() req: Request, @requestBody() body: { addressId: number; discountCode?: string }) {
    return this.checkout.checkout(req.user!.id, body.addressId, body.discountCode);
  }
}
