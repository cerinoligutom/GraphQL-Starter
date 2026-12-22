import type { GQL_Resolvers } from '#generated/graphql';
import { usersResolver } from './users.query.ts';
import { fullNameResolver } from './full-name.query.ts';

const resolvers: GQL_Resolvers = {
  Query: {
    users: usersResolver,
  },
  User: {
    fullName: fullNameResolver,
  },
};
export default resolvers;
