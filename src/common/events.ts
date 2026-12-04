import { injectable } from 'inversify';

export interface Events {
  'payment.completed': { customerId: number; orderId: number; status: string; providerRef: string };
  'order.status_changed': { customerId: number; orderId: number; status: string };
}

type Handler<K extends keyof Events> = (payload: Events[K]) => Promise<void> | void;

// Observer: publishers emit events, listeners subscribe. In-process, no broker (v1).
@injectable()
export class EventBus {
  private handlers: Record<string, Handler<any>[]> = {};

  on<K extends keyof Events>(event: K, handler: Handler<K>) {
    (this.handlers[event] ??= []).push(handler);
  }

  // A failing listener must never break the request that emitted the event.
  async emit<K extends keyof Events>(event: K, payload: Events[K]) {
    for (const handler of this.handlers[event] ?? []) {
      try {
        await handler(payload);
      } catch (err) {
        console.error(`Listener for ${event} failed`, err);
      }
    }
  }
}
