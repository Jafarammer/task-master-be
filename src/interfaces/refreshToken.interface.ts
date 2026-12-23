export interface IRefreshTokenPayload {
  tokenHash: string;
  expiresAt: Date;
}

export interface ITokenPair {
  accessToken: string;
  refreshToken: string;
}
