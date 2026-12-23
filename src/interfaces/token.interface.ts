export interface ITokenPayload {
  tokenHash: string;
  expiresAt: Date;
}

export interface ITokenPair {
  accessToken: string;
  refreshToken: string;
}
