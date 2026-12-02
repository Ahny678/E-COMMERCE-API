import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { inject, injectable } from 'inversify';
import { TYPES } from '../../types';
import { config } from '../../config/env';
import { conflict, unauthorized } from '../../common/errors';
import { User, UserRepository } from './user.repository';

export interface SignupInput {
  name: string;
  email: string;
  password: string;
  notificationChannels: string[];
}

@injectable()
export class AuthService {
  constructor(@inject(TYPES.UserRepository) private users: UserRepository) {}

  async signup(input: SignupInput) {
    if (await this.users.findByEmail(input.email)) throw conflict('Email already registered');

    const user = await this.users.create({
      name: input.name,
      email: input.email,
      password_hash: await bcrypt.hash(input.password, 10),
      notification_channels: input.notificationChannels,
    });
    return this.respond(user);
  }

  async login(email: string, password: string) {
    const user = await this.users.findByEmail(email);
    if (!user || !(await bcrypt.compare(password, user.password_hash))) {
      throw unauthorized('Invalid email or password');
    }
    return this.respond(user);
  }

  private respond(user: User) {
    const token = jwt.sign({ role: user.role }, config.jwtSecret, {
      subject: String(user.id),
      expiresIn: '1d',
    });
    return {
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        notificationChannels: user.notification_channels,
      },
    };
  }
}
