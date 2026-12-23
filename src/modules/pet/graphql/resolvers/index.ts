import type { GQL_Resolvers } from '#generated/graphql';
import { petsResolver } from './pets.query.ts';
import { ownerResolver } from './owner.query.ts';

const resolvers: GQL_Resolvers = {
  Query: {
    pets: petsResolver,
  },
  Pet: {
    owner: ownerResolver,
  },
};
export default resolvers;
