export interface ChargeInput {
  amount: number; // minor units
  method: string;
  reference: string; // client-supplied, unique per attempt
  simulate?: 'success' | 'failure';
}

export interface ChargeResult {
  status: 'success' | 'failed';
  providerRef: string;
}

// Strategy: every provider implements this; PaymentService picks one by name.
export interface PaymentProvider {
  name: string;
  methods: string[];
  charge(input: ChargeInput): Promise<ChargeResult>;
}
