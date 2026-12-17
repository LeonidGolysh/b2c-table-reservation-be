export interface PasswordResetEmail {
  email: string;
  resetUrl: string;
  expiresInMinutes: number;
}
