export interface UserDetails {
  phoneNumber: string | null;
  address: string | null;
  dob: string | null;
  pictureUrl: string | null;
}

export interface User {
  id: number;
  email: string;
  firstName: string;
  lastName: string;
  details: UserDetails;
}

export interface UserProfileResponse {
  data: User;
}

export interface RegisterResponse {
    data: string
}

export interface RegisterRequest {
  firstName: string;
  lastName: string;
  email: string;
  password: string;
}

export interface VerificationRequest {
    email: string;
    code: string;
}

export interface Verify {
    accessToken: string;
    refreshToken: string;
}

export interface ResendEmailResponse {
  data: number
}

export interface VerificationResponse {
    data: Verify
}

export interface LoginRequest {
    email: string;
    password: string;
}

export interface LoginResponse {
    data: Verify
}

export interface UserRequest {
  firstName: string;
  lastName: string;
  email: string;
  phoneNumber: string;
  address: string;
  pictureUrl: string;
  dateOfBirth: string | null;
}

export interface UserUpdateResponse {
  data: number;
}

export interface ChangePasswordRequest {
  currentPassword: string;
  newPassword: string;
}

export interface DeleteProfileResponse {
  data: number
}

export interface ForgotPasswordResponse {
  data: string
}

export interface ResetPasswordRequest {
  token: string;
  password: string;
}

export interface ResetPasswordResponse {
  data: number
}