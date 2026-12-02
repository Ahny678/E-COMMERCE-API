import { inject, injectable } from 'inversify';
import { TYPES } from '../../types';
import { conflict } from '../../common/errors';
import { CategoryRepository } from './category.repository';

@injectable()
export class CategoryService {
  constructor(@inject(TYPES.CategoryRepository) private categories: CategoryRepository) {}

  list() {
    return this.categories.list();
  }

  async create(name: string) {
    if (await this.categories.findByName(name)) throw conflict('Category already exists');
    return this.categories.create(name);
  }
}
