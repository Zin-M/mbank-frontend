import api from './api';

// ---------- Types ----------

export interface ApiResponse<T = unknown> {
  success: boolean;
  message?: string;
  error?: string;
  data: T;
}


export interface RegisterInput {
  fullName: string;
  email: string;
  password: string;
  branchId: string;
}

export interface LoginInput {
  email: string;
  password: string;
}

export interface VerifyOtpInput {
  email: string;
  otp: string;
}

export interface ResendOtpInput {
  email: string;
}

export interface RefreshTokenInput {
  refreshToken: string;
}

export interface LoginResponse {
  message: string;
  accessToken: string;
  refreshToken: string;
  customer?: {
    id: string;
    fullName: string;
    email: string;
  };
}

export interface ManagerLoginResponse {
  message: string;
  accessToken: string;
  refreshToken: string;
  manager?: {
    id: string;
    fullName: string;
    email: string;
    role: string;
  };
}

export interface ApiMessageResponse {
  message: string;
}

// ---------- API Calls ----------

export const authService = {
  /**
   * Register a new customer account. Backend sends OTP to the provided email.
   */
  register(data: RegisterInput) {
    return api.post<ApiResponse<ApiMessageResponse>>('/auth/register', data);
  },

  /**
   * Authenticate an active customer. Returns JWT tokens.
   */
  login(data: LoginInput) {
    return api.post<ApiResponse<LoginResponse>>('/auth/login', data);
  },

  /**
   * Verify customer email with the 6-digit OTP.
   */
  verifyOtp(data: VerifyOtpInput) {
    return api.post<ApiResponse<ApiMessageResponse>>('/auth/verify-otp', data);
  },

  /**
   * Resend OTP to the customer's email.
   */
  resendOtp(data: ResendOtpInput) {
    return api.post<ApiResponse<ApiMessageResponse>>('/auth/resend-otp', data);
  },

  /**
   * Refresh the access token using the refresh token.
   */
  refreshToken(data: RefreshTokenInput) {
    return api.post<ApiResponse<LoginResponse>>('/auth/refresh-token', data);
  },

  // ---------- Manager Auth ----------

  /**
   * Authenticate an active manager. Returns JWT tokens.
   */
  managerLogin(data: LoginInput) {
    return api.post<ApiResponse<ManagerLoginResponse>>('/manager/login', data);
  },

  /**
   * Refresh the manager access token using the refresh token.
   */
  managerRefreshToken(data: RefreshTokenInput) {
    return api.post<ApiResponse<ManagerLoginResponse>>('/manager/refresh-token', data);
  },
};
