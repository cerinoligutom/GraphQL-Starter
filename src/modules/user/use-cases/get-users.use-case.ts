import { checkAuthentication } from '#modules/auth/helpers/check-authentication.ts';
import type { IContext } from '#shared/interfaces';
import { z } from 'zod';
import { db } from '#db';
import type { Selectable } from 'kysely';
import type { User } from '#db/types.ts';
import { createSchemaValidator } from '#utils';

const dtoSchema = z.object({
  // Coerced because these are always strings when they come from the query params of a REST endpoint.
  offset: z.coerce.number().int().min(0).default(0),
  limit: z.coerce.number().int().min(1).max(100).default(10),
});
const validateDTO = createSchemaValidator(dtoSchema);
export type GetUsersDTO = z.input<typeof dtoSchema>;

type GetUsersUseCaseResult = {
  data: Selectable<User>[];
};
export async function getUsersUseCase(dto: GetUsersDTO, ctx: IContext): Promise<GetUsersUseCaseResult> {
  await checkAuthentication(ctx);

  const { offset, limit } = await validateDTO(dto);

  const users = await db
    .selectFrom('users')
    .selectAll()
    // Pages need a fixed order. Otherwise, a user could be on two pages or on none, e.g. if one gets updated in between.
    .orderBy('createdAt')
    .orderBy('id')
    .offset(offset)
    .limit(limit)
    .execute();

  return {
    data: users,
  };
}
