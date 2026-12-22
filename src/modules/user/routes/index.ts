import express from 'express';
import { getUserHandler } from './handlers/get-user.handler.ts';
import { getUsersHandler } from './handlers/get-users.handler.ts';

const router = express.Router();

router.get('/api/v1/users', getUsersHandler);

router.get('/api/v1/users/:userId', getUserHandler);

export const userRouter = router;
