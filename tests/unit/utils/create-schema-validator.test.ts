import { BadInputError } from '#errors';
import { createSchemaValidator } from '#utils';
import { expect, test } from 'vitest';
import { z } from 'zod';

const validate = createSchemaValidator(z.object({ email: z.email(), limit: z.coerce.number().max(100) }));

test('returns the parsed data', async () => {
  const data = await validate({ email: 'juan@app.com', limit: '5', notInTheSchema: true });

  expect(data).toEqual({ email: 'juan@app.com', limit: 5 });
});

test('throws a BadInputError with the messages of every invalid field', async () => {
  const result = validate({ email: 'not-an-email', limit: 101 });

  await expect(result).rejects.toBeInstanceOf(BadInputError);
  await expect(result).rejects.toMatchObject({ payload: { email: [expect.any(String)], limit: [expect.any(String)] } });
});
