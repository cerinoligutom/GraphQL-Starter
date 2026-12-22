import express from 'express';
import { healthCheckHandler } from './handlers/health-check.handler.ts';

const router = express.Router();

router.get('/api/v1/maintenance/health-check', healthCheckHandler);

export const maintenanceRouter = router;
