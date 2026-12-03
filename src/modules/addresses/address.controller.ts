import { Request } from 'express';
import Joi from 'joi';
import { inject } from 'inversify';
import {
  controller,
  httpDelete,
  httpGet,
  httpPost,
  request,
  requestBody,
  requestParam,
} from 'inversify-express-utils';
import { TYPES } from '../../types';
import { authenticate, validate } from '../../common/middleware';
import { toId } from '../../common/errors';
import { AddressService } from './address.service';

const addressSchema = Joi.object({
  line1: Joi.string().trim().required(),
  city: Joi.string().trim().required(),
  state: Joi.string().trim().required(),
  country: Joi.string().trim().required(),
});

@controller('/addresses', authenticate)
export class AddressController {
  constructor(@inject(TYPES.AddressService) private addresses: AddressService) {}

  @httpGet('/')
  list(@request() req: Request) {
    return this.addresses.list(req.user!.id);
  }

  @httpPost('/', validate(addressSchema))
  create(@request() req: Request, @requestBody() body: any) {
    return this.addresses.create(req.user!.id, body);
  }

  @httpDelete('/:id')
  async remove(@request() req: Request, @requestParam('id') id: string) {
    await this.addresses.remove(req.user!.id, toId(id));
    return { ok: true };
  }
}
