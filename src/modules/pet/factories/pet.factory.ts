import type { GQL_Pet } from '#generated/graphql';
import type { Selectable } from 'kysely';
import type { Pet } from '#db/types.ts';

function createGQLPet(pet: Selectable<Pet>): GQL_Pet {
  return {
    // This includes the `ownerId`, which `owner.query.ts` needs. TypeScript doesn't accept it as a field of its own here
    // because it isn't part of the GraphQL type.
    ...pet,

    owner: null as any,
  };
}

export const petFactory = {
  createGQLPet,
};
