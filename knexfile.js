"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const env_1 = require("./src/config/env");
const knexConfig = {
    client: 'pg',
    connection: env_1.config.databaseUrl,
    migrations: {
        directory: './src/database/migrations',
        extension: 'ts',
    },
};
exports.default = knexConfig;
