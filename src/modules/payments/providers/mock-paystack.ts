import { ChargeInput, ChargeResult, PaymentProvider } from './payment.provider';

export class MockPaystack implements PaymentProvider {
  name = 'paystack';
  methods = ['card', 'bank_transfer'];

  async charge(input: ChargeInput): Promise<ChargeResult> {
    return {
      status: input.simulate === 'failure' ? 'failed' : 'success',
      providerRef: input.reference,
    };
  }
}
