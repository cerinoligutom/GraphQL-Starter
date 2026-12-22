export interface IAccessTokenPayload {
  // oxlint-disable-next-line typescript/no-explicit-any
  [key: string]: any;

  sessionHandle: string;
}
