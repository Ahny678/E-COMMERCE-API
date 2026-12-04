import { Request } from 'express';
import { inject } from 'inversify';
import { controller, httpGet, request } from 'inversify-express-utils';
import { TYPES } from '../../types';
import { authenticate } from '../../common/middleware';
import { NotificationService } from './notification.service';

@controller('/notifications', authenticate)
export class NotificationController {
  constructor(@inject(TYPES.NotificationService) private notifications: NotificationService) {}

  @httpGet('/')
  inbox(@request() req: Request) {
    return this.notifications.inbox(req.user!.id);
  }
}
