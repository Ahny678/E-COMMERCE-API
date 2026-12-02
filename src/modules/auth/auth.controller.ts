import { inject } from 'inversify';
import { controller, httpPost, requestBody } from 'inversify-express-utils';
import { TYPES } from '../../types';
import { validate } from '../../common/middleware';
import { AuthService, SignupInput } from './auth.service';
import { loginSchema, signupSchema } from './auth.schemas';

@controller('/auth')
export class AuthController {
  constructor(@inject(TYPES.AuthService) private auth: AuthService) {}

  @httpPost('/signup', validate(signupSchema))
  signup(@requestBody() body: SignupInput) {
    return this.auth.signup(body);
  }

  @httpPost('/login', validate(loginSchema))
  login(@requestBody() body: { email: string; password: string }) {
    return this.auth.login(body.email, body.password);
  }
}
