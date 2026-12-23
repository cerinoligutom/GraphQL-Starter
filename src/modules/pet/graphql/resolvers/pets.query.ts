import type { GQL_QueryResolvers } from '#generated/graphql';
import { petFactory } from '../../factories/pet.factory.ts';
import { getPetsUseCase } from '../../use-cases/get-pets.use-case.ts';

export const petsResolver: GQL_QueryResolvers['pets'] = async (root, args, ctx) => {
  const result = await getPetsUseCase(
    {
      offset: args.offset ?? 0,
      limit: args.limit ?? 10,
    },
    ctx,
  );

  return result.data.map((pet) => petFactory.createGQLPet(pet));
};
