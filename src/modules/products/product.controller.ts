import Joi from 'joi';
import { inject } from 'inversify';
import {
  controller,
  httpGet,
  httpPost,
  httpPut,
  queryParam,
  requestBody,
  requestParam,
} from 'inversify-express-utils';
import { TYPES } from '../../types';
import { adminOnly, validate } from '../../common/middleware';
import { toId } from '../../common/errors';
import { ProductService } from './product.service';

const createSchema = Joi.object({
  name: Joi.string().trim().min(1).required(),
  description: Joi.string().allow('').default(''),
  price: Joi.number().integer().min(0).required(), // minor units
  category_id: Joi.number().integer().required(),
});

const updateSchema = Joi.object({
  name: Joi.string().trim().min(1),
  description: Joi.string().allow(''),
  price: Joi.number().integer().min(0),
  category_id: Joi.number().integer(),
  active: Joi.boolean(),
}).min(1);

@controller('/products')
export class ProductController {
  constructor(@inject(TYPES.ProductService) private products: ProductService) {}

  @httpGet('/')
  list(@queryParam('q') q?: string, @queryParam('category_id') categoryId?: string) {
    return this.products.list({ q, categoryId: categoryId ? toId(categoryId) : undefined });
  }

  @httpGet('/:id')
  get(@requestParam('id') id: string) {
    return this.products.get(toId(id));
  }

  @httpPost('/', validate(createSchema), ...adminOnly)
  create(@requestBody() body: any) {
    return this.products.create(body);
  }

  @httpPut('/:id', validate(updateSchema), ...adminOnly)
  update(@requestParam('id') id: string, @requestBody() body: any) {
    return this.products.update(toId(id), body);
  }
}
