import { userFactory } from '#modules/user/factories/user.factory.ts';
import type { ResponseUserFull } from '#modules/user/responses/user.response.ts';
import type { RequestHandler } from 'express';
import { loginUseCase } from '../../use-cases/login.use-case.ts';

type ResponseBody = {
  user: ResponseUserFull;
};
export const loginHandler: RequestHandler<any, ResponseBody, any, any> = async (req, res) => {
  const { email, password } = (req.body ?? {}) as any;

  const { user } = await loginUseCase(
    {
      email,
      password,
    },
    req.context,
  );

  res.send({
    user: userFactory.toFullResponse(user),
  });
};
