export interface Session {
  readonly token: string;
  readonly userId: number;
  readonly email: string;
  readonly role: string;
}
