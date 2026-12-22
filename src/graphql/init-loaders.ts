import { userByIdLoader } from '#modules/user/graphql/dataloaders';
import type { IContext } from '#shared/interfaces';

export const initLoaders = (ctx: IContext) => {
  const loaders = {
    userById: userByIdLoader(ctx),
  };

  return loaders;
};
