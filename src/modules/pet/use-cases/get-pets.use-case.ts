import { checkAuthentication } from '#modules/auth/helpers/check-authentication.ts';
import type { IContext } from '#shared/interfaces';
import { z } from 'zod';
import { db } from '#db';
import type { Selectable } from 'kysely';
import type { Pet } from '#db/types.ts';
import { createSchemaValidator } from '#utils';

const dtoSchema = z.object({
  offset: z.number().int().min(0).default(0),
  limit: z.number().int().min(1).max(100).default(10),
});
const validateDTO = createSchemaValidator(dtoSchema);
type GetPetsDTO = z.input<typeof dtoSchema>;

type GetPetsUseCaseResult = {
  data: Selectable<Pet>[];
};
export async function getPetsUseCase(dto: GetPetsDTO, ctx: IContext): Promise<GetPetsUseCaseResult> {
  await checkAuthentication(ctx);

  const { offset, limit } = await validateDTO(dto);

  const pets = await db
    .selectFrom('pets')
    .selectAll()
    // Pages need a fixed order. See `get-users.use-case.ts`.
    .orderBy('createdAt')
    .orderBy('id')
    .offset(offset)
    .limit(limit)
    .execute();

  return {
    data: pets,
  };
}
