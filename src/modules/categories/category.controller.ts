import Joi from 'joi';
import { inject } from 'inversify';
import { controller, httpGet, httpPost, requestBody } from 'inversify-express-utils';
import { TYPES } from '../../types';
import { adminOnly, validate } from '../../common/middleware';
import { CategoryService } from './category.service';

const categorySchema = Joi.object({ name: Joi.string().trim().min(1).required() });

@controller('/categories')
export class CategoryController {
  constructor(@inject(TYPES.CategoryService) private categories: CategoryService) {}

  @httpGet('/')
  list() {
    return this.categories.list();
  }

  @httpPost('/', validate(categorySchema), ...adminOnly)
  create(@requestBody() body: { name: string }) {
    return this.categories.create(body.name);
  }
}
