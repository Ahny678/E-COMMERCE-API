import { controller, httpGet } from 'inversify-express-utils';

@controller('/health')
export class HealthController {
  @httpGet('/')
  public check() {
    return { status: 'ok' };
  }
}
