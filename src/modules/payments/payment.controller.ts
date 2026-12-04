import { Request } from 'express';
import Joi from 'joi';
import { inject } from 'inversify';
import { controller, httpPost, request, requestBody } from 'inversify-express-utils';
import { TYPES } from '../../types';
import { authenticate, validate } from '../../common/middleware';
import { PayInput, PaymentService } from './payment.service';

const paySchema = Joi.object({
  orderId: Joi.number().integer().required(),
  provider: Joi.string().required(),
  method: Joi.string().required(),
  reference: Joi.string().min(8).required(), // client-generated, reuse it when retrying
  simulate: Joi.string().valid('success', 'failure'), // mock providers only
});

@controller('/payments', authenticate)
export class PaymentController {
  constructor(@inject(TYPES.PaymentService) private payments: PaymentService) {}

  @httpPost('/', validate(paySchema))
  pay(@request() req: Request, @requestBody() body: PayInput) {
    return this.payments.pay(req.user!.id, body);
  }
}
