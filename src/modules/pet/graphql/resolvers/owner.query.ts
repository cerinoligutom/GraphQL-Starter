import type { Pet } from '#db/types.ts';
import type { GQL_Pet, GQL_PetResolvers } from '#generated/graphql';
import { userFactory } from '#modules/user/factories/user.factory.ts';
import type { Selectable } from 'kysely';

// GraphQL calls this once for every pet in the list. Getting the owner from the database right here would lead to a query
// for each of them. The DataLoader waits until it has the IDs of all owners, then gets them with a single query.
export const ownerResolver: GQL_PetResolvers['owner'] = async (parent, args, ctx) => {
  const pet = parent as GQL_Pet & Selectable<Pet>;
  const owner = await ctx.loaders.userById.load(pet.ownerId);

  return owner ? userFactory.createGQLUser(owner) : null;
};
