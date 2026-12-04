import { ChargeInput, ChargeResult, PaymentProvider } from './payment.provider';

export class MockFlutterwave implements PaymentProvider {
  name = 'flutterwave';
  methods = ['card', 'ussd'];

  async charge(input: ChargeInput): Promise<ChargeResult> {
    return {
      status: input.simulate === 'failure' ? 'failed' : 'success',
      providerRef: input.reference,
    };
  }
}
