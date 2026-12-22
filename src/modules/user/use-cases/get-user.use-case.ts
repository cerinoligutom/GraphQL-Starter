import { checkAuthentication } from '#modules/auth/helpers/check-authentication.ts';
import type { IContext } from '#shared/interfaces';
import { z } from 'zod';
import { userService } from '../services/user.service.ts';
import type { Selectable } from 'kysely';
import type { User } from '#db/types.ts';
import { UserSchema } from '#db/schema';
import { createSchemaValidator } from '#utils';

const dtoSchema = z.object({
  userId: UserSchema.shape.id,
});
const validateDTO = createSchemaValidator(dtoSchema);
type GetUserDTO = z.infer<typeof dtoSchema>;

type GetUserUseCaseResult = {
  user: Selectable<User>;
};
export async function getUserUseCase(dto: GetUserDTO, ctx: IContext): Promise<GetUserUseCaseResult> {
  await checkAuthentication(ctx);

  const { userId } = await validateDTO(dto);

  const user = await userService.findByIdOrThrow(userId);

  return {
    user,
  };
}
