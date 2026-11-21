import 'reflect-metadata';
import express, { Application } from 'express';
import { Container } from 'inversify';
import { InversifyExpressServer } from 'inversify-express-utils';
import { createContainer } from './container';

// Controllers register themselves via decorators when imported.
import './modules/health/health.controller';

export function createApp(container: Container = createContainer()): Application {
  const server = new InversifyExpressServer(container);

  server.setConfig((app) => {
    app.use(express.json());
  });

  return server.build();
}
