import Joi from 'joi';

export const CHANNELS = ['mail', 'in-app', 'push'];

export const signupSchema = Joi.object({
  name: Joi.string().trim().min(1).required(),
  email: Joi.string().email().lowercase().required(),
  password: Joi.string().min(8).required(),
  notificationChannels: Joi.array()
    .items(Joi.string().valid(...CHANNELS))
    .unique()
    .default([]),
});

export const loginSchema = Joi.object({
  email: Joi.string().email().lowercase().required(),
  password: Joi.string().required(),
});
