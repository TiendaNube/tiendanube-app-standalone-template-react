import { createContext } from "react";
import { IAuth } from "@/hooks/useAuth/useAuth.types";

export type AuthStatus = "loading" | "authenticated" | "anonymous" | "error";

export interface IAuthContext {
  auth: IAuth | null;
  status: AuthStatus;
  refreshSession: () => Promise<void>;
  clearAuth: () => void;
  logout: () => Promise<void>;
}

export const AuthContext = createContext<IAuthContext | null>(null);
