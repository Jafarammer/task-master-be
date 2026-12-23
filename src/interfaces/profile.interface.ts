export interface IPayloadUserProfile {
  fullName: string;
  email: string;
}

export interface IResultProfile {
  id: string;
  fullName: string;
  email: string;
  profilePicture?: string | null;
  profilePictureId?: string | null;
  requireRelogin?: boolean;
}

export interface IUpdateProfileData {
  fullName?: string;
  pendingMail?: string | null;
  activationCode?: string | null;
  isActive?: boolean;
  refreshToken?: string | null;
  profilePicture?: string | null;
  profilePictureId?: string | null;
}
