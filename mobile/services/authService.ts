import apiClient, { normalizeApiError, tokenStorage } from "./apiClient";
import type { AuthResponse, User } from "@/types/user";

export interface LoginPayload {
  email: string;
  password: string;
}

export interface RegisterPayload {
  name: string;
  email: string;
  password: string;
}

export const authService = {
  async login(payload: LoginPayload): Promise<AuthResponse> {
    try {
      const { data } = await apiClient.post("/auth/login", payload);
      const auth: AuthResponse = data.data;
      await tokenStorage.setTokens(auth.tokens.accessToken, auth.tokens.refreshToken);
      return auth;
    } catch (error) {
      throw normalizeApiError(error);
    }
  },

  async register(payload: RegisterPayload): Promise<AuthResponse> {
    try {
      const { data } = await apiClient.post("/auth/register", payload);
      const auth: AuthResponse = data.data;
      await tokenStorage.setTokens(auth.tokens.accessToken, auth.tokens.refreshToken);
      return auth;
    } catch (error) {
      throw normalizeApiError(error);
    }
  },

  async forgotPassword(email: string): Promise<void> {
    try {
      await apiClient.post("/auth/forgot-password", { email });
    } catch (error) {
      throw normalizeApiError(error);
    }
  },

  async fetchProfile(): Promise<User> {
    try {
      const { data } = await apiClient.get("/auth/me");
      return data.data;
    } catch (error) {
      throw normalizeApiError(error);
    }
  },

  async logout(): Promise<void> {
    await tokenStorage.clear();
  },
};

export default authService;
