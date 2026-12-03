import { inject, injectable } from 'inversify';
import { TYPES } from '../../types';
import { notFound } from '../../common/errors';
import { Address, AddressRepository } from './address.repository';

@injectable()
export class AddressService {
  constructor(@inject(TYPES.AddressRepository) private addresses: AddressRepository) {}

  list(customerId: number) {
    return this.addresses.list(customerId);
  }

  async get(customerId: number, id: number) {
    const address = await this.addresses.find(customerId, id);
    if (!address) throw notFound('Address not found');
    return address;
  }

  create(customerId: number, data: Omit<Address, 'id' | 'customer_id'>) {
    return this.addresses.create({ ...data, customer_id: customerId });
  }

  async remove(customerId: number, id: number) {
    if (!(await this.addresses.remove(customerId, id))) throw notFound('Address not found');
  }
}
