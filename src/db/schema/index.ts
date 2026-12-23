import { z } from 'zod';

const createdAt = z.iso.datetime();
const updatedAt = z.iso.datetime();

export const UserSchema = z.object({
  id: z.uuid(),
  firstName: z.string(),
  middleName: z.string().nullable().optional(),
  lastName: z.string(),
  email: z.email(),
  password: z.string(),
  createdAt,
  updatedAt,
});

export const PetSchema = z.object({
  id: z.uuid(),
  name: z.string(),
  ownerId: UserSchema.shape.id,
  createdAt,
  updatedAt,
});

export const SystemRoleSchema = z.object({
  id: z.uuid(),
  name: z.string(),
  description: z.string().nullable().optional(),
});

export const UserSystemRolesSchema = z.object({
  userId: UserSchema.shape.id,
  systemRoleId: SystemRoleSchema.shape.id,
});
