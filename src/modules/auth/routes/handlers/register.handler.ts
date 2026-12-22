import type { RequestHandler } from 'express';
import { registerUseCase } from '../../use-cases/register.use-case.ts';

export const registerHandler: RequestHandler<any, undefined, any, any> = async (req, res) => {
  const { email, firstName, lastName, password, middleName } = (req.body ?? {}) as any;

  await registerUseCase(
    {
      email,
      firstName,
      middleName,
      lastName,
      password,
    },
    req.context,
  );

  res.send();
};
