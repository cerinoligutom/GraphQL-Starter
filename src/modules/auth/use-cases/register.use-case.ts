import { db } from '#db';
import { UserSchema } from '#db/schema';
import type { User } from '#db/types.ts';
import { BadInputError } from '#errors';
import type { IContext } from '#shared/interfaces';
import { bcryptUtil, createSchemaValidator } from '#utils';
import type { Selectable } from 'kysely';
import { z } from 'zod';
import { randomUUID } from 'node:crypto';

const dtoSchema = z.object({
  firstName: UserSchema.shape.firstName,
  middleName: UserSchema.shape.middleName,
  lastName: UserSchema.shape.lastName,
  email: UserSchema.shape.email,
  password: UserSchema.shape.password,
});
const validateDTO = createSchemaValidator(dtoSchema);
type RegisterDTO = z.infer<typeof dtoSchema>;

type RegisterUseCaseResult = {
  user: Selectable<User>;
};
export async function registerUseCase(dto: RegisterDTO, ctx: IContext): Promise<RegisterUseCaseResult> {
  const { firstName, middleName, lastName, email, password } = await validateDTO(dto);

  const hash = await bcryptUtil.generateHash(password);

  const user = await db
    .insertInto('users')
    .values({
      id: randomUUID(),
      firstName,
      middleName,
      lastName,
      email,
      hashedPassword: hash,
      updatedAt: new Date(),
    })
    // Looking for the email first wouldn't be enough because another request could register it at the same time.
    .onConflict((conflict) => conflict.column('email').doNothing())
    .returningAll()
    .executeTakeFirst();

  if (!user) {
    throw new BadInputError({ email: ['Email already taken'] });
  }

  return { user };
}
