import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import AsyncStorage from "@react-native-async-storage/async-storage";
import authService, { LoginPayload, RegisterPayload } from "@/services/authService";
import { tokenStorage } from "@/services/apiClient";
import { DEMO_MODE, DEMO_CREDENTIALS } from "@/config/env";
import type { User } from "@/types/user";

interface AuthState {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  error: string | null;
  login: (payload: LoginPayload) => Promise<void>;
  register: (payload: RegisterPayload) => Promise<void>;
  forgotPassword: (email: string) => Promise<void>;
  logout: () => Promise<void>;
  restoreSession: () => Promise<void>;
  clearError: () => void;
}

const DEMO_USER: User = {
  id: "demo-user",
  name: "مستخدم تجريبي",
  email: DEMO_CREDENTIALS.email,
};

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      user: null,
      isAuthenticated: false,
      isLoading: false,
      error: null,

      login: async (payload) => {
        set({ isLoading: true, error: null });
        try {
          if (DEMO_MODE && payload.email === DEMO_CREDENTIALS.email && payload.password === DEMO_CREDENTIALS.password) {
            set({ user: DEMO_USER, isAuthenticated: true, isLoading: false });
            return;
          }
          const { user } = await authService.login(payload);
          set({ user, isAuthenticated: true, isLoading: false });
        } catch (error: any) {
          set({ isLoading: false, error: error?.message ?? "فشل تسجيل الدخول" });
          throw error;
        }
      },

      register: async (payload) => {
        set({ isLoading: true, error: null });
        try {
          const { user } = await authService.register(payload);
          set({ user, isAuthenticated: true, isLoading: false });
        } catch (error: any) {
          set({ isLoading: false, error: error?.message ?? "فشل إنشاء الحساب" });
          throw error;
        }
      },

      forgotPassword: async (email) => {
        set({ isLoading: true, error: null });
        try {
          if (DEMO_MODE) {
            set({ isLoading: false });
            return;
          }
          await authService.forgotPassword(email);
          set({ isLoading: false });
        } catch (error: any) {
          set({ isLoading: false, error: error?.message ?? "تعذر إرسال رابط إعادة التعيين" });
          throw error;
        }
      },

      logout: async () => {
        await authService.logout();
        set({ user: null, isAuthenticated: false });
      },

      restoreSession: async () => {
        const current = get().user;
        if (current?.id === DEMO_USER.id) return; // demo session already persisted
        const token = await tokenStorage.getAccessToken();
        if (!token) {
          set({ user: null, isAuthenticated: false });
          return;
        }
        try {
          const user = await authService.fetchProfile();
          set({ user, isAuthenticated: true });
        } catch {
          set({ user: null, isAuthenticated: false });
        }
      },

      clearError: () => set({ error: null }),
    }),
    {
      name: "noor-auth-store",
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (state) => ({ user: state.user, isAuthenticated: state.isAuthenticated }),
    }
  )
);

export default useAuthStore;
