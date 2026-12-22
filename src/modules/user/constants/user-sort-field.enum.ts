export const UserSortField = {
  CREATED_AT: 'createdAt',
  UPDATED_AT: 'updatedAt',
} as const;
export type UserSortField = (typeof UserSortField)[keyof typeof UserSortField];
