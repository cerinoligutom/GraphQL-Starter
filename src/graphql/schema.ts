/* oxlint-disable arrow-body-style */

import path from 'node:path';
import { mergeResolvers, mergeTypeDefs } from '@graphql-tools/merge';
import { loadFiles } from '@graphql-tools/load-files';
import { makeExecutableSchema } from '@graphql-tools/schema';
import * as scalars from '#graphql/scalars';
import * as enums from '#graphql/enums';
import type { GraphQLSchema } from 'graphql';

// By default, the files are looked up in the folder that the app is started from.
const globOptions = { cwd: path.join(import.meta.dirname, '../modules') };

const getTypeDefs = async () => {
  return loadFiles('**/*.graphql', { globOptions });
};

const getResolvers = async () => {
  return loadFiles('**/graphql/resolvers/index.*', {
    globOptions,
    ignoreIndex: false,
    extensions: ['.js', '.ts'],
  });
};

export const initializeSchema = async (): Promise<GraphQLSchema> => {
  const resolvers = {
    ...mergeResolvers(await getResolvers()),
    ...enums,
    ...scalars,
  };

  const typeDefs = mergeTypeDefs(await getTypeDefs());

  const graphqlSchema = makeExecutableSchema({
    typeDefs,
    resolvers,
    inheritResolversFromInterfaces: true, // https://stackoverflow.com/a/57218081/3783238
  });

  return graphqlSchema;
};
