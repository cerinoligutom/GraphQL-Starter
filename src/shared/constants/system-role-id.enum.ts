/**
 * The values here are the IDs stored in the database.
 */
export const SystemRoleID = {
  SUPER_ADMINISTRATOR: '01c63771-b3a4-44ab-9ed2-92c1f82badbd',
} as const;
export type SystemRoleID = (typeof SystemRoleID)[keyof typeof SystemRoleID];
