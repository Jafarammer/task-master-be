export namespace User {
  export type LoginPaylod = {
    email: string;
    password: string;
  };

  export type RefreshTokenPayload = {
    refreshToken: string;
  };

  export type UserResponse = {
    data?: unknown;
  };
}
