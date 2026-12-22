import { env } from '#config/environment.ts';
import express from 'express';
import { loginUseCase } from '../use-cases/login.use-case.ts';
import { loginHandler } from './handlers/login.handler.ts';
import { logoutHandler } from './handlers/logout.handler.ts';
import { registerHandler } from './handlers/register.handler.ts';

const router = express.Router();

router.post('/api/v1/auth/login', loginHandler);
router.post('/api/v1/auth/logout', logoutHandler);
router.post('/api/v1/auth/register', registerHandler);

if (!env.isProduction) {
  router.get('/api/v1/auth/logout', logoutHandler);

  router.get('/api/v1/auth/login/superadmin', async (req, res) => {
    // As of v13, this needs to be set. The Frontend SDK will automatically set this by default.
    // Since this is a workaround and is meant for local development, we'll have to set this here.
    req.headers['st-auth-mode'] = 'cookie';

    await loginUseCase(
      {
        email: 'superadmin@app.com',
        password: 'password',
      },
      req.context,
    );
    res.send('superadmin logged in');
  });
}

export const authRouter = router;
