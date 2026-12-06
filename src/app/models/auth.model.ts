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