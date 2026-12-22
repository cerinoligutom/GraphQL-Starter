import { z } from 'zod';
import { BadInputError } from '#errors/bad-input.error.ts';

export const createSchemaValidator =
  <Schema extends z.ZodType>(schema: Schema) =>
  async (data: unknown): Promise<z.output<Schema>> => {
    const result = await schema.safeParseAsync(data);

    if (!result.success) {
      throw new BadInputError(z.flattenError(result.error).fieldErrors);
    }

    return result.data;
  };
