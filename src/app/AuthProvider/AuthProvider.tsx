import { ReactNode, useCallback, useEffect, useRef, useState } from "react";
import { isAxiosError } from "axios";
import axios from "@/app/Axios";
import useConfig from "@/hooks/useConfig";
import { IAuth } from "@/hooks/useAuth/useAuth.types";
import { AuthContext, AuthStatus } from "./AuthContext";

interface ISessionState {
  apiURL?: string;
  auth: IAuth | null;
  status: AuthStatus;
}

const AuthProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const { config } = useConfig();
  const apiURL = config?.apiURL;
  const pending = useRef<{ apiURL?: string; controller: AbortController }>();
  const [session, setSession] = useState<ISessionState>({
    auth: null,
    status: "loading",
  });
  const auth = session.apiURL === apiURL ? session.auth : null;
  let status = session.status;
  if (!apiURL) status = "anonymous";
  else if (session.apiURL !== apiURL) status = "loading";

  const clearAuth = useCallback(() => {
    if (pending.current?.apiURL === apiURL) pending.current?.controller.abort();
    setSession((current) => {
      if (current.apiURL !== apiURL) return current;
      return { apiURL, auth: null, status: "anonymous" };
    });
  }, [apiURL]);

  const refreshSession = useCallback(async () => {
    pending.current?.controller.abort();
    const controller = new AbortController();
    pending.current = { apiURL, controller };
    setSession({ apiURL, auth: null, status: apiURL ? "loading" : "anonymous" });
    if (!apiURL) return;

    try {
      const { data } = await axios.get<IAuth>("/auth/session", {
        baseURL: apiURL,
        timeout: 15000,
        signal: controller.signal,
      });
      if (
        data?.authenticated !== true ||
        !Number.isSafeInteger(data.user_id) || data.user_id < 1 ||
        typeof data.csrf_token !== "string" || !/^[a-f0-9]{64}$/.test(data.csrf_token)
      ) {
        throw new Error("Invalid session response");
      }
      if (!controller.signal.aborted) {
        setSession({
          apiURL,
          status: "authenticated",
          auth: {
            authenticated: true,
            user_id: data.user_id,
            csrf_token: data.csrf_token,
          },
        });
      }
    } catch (error) {
      if (!controller.signal.aborted) {
        setSession({
          apiURL,
          auth: null,
          status: isAxiosError(error) && error.response?.status === 401
            ? "anonymous"
            : "error",
        });
      }
    }
  }, [apiURL]);

  useEffect(() => {
    void refreshSession();
    return () => pending.current?.controller.abort();
  }, [refreshSession]);

  const logout = useCallback(async () => {
    if (!auth || !apiURL) return;
    try {
      await axios.post("/auth/logout", undefined, {
        baseURL: apiURL,
        timeout: 15000,
        headers: { "X-CSRF-Token": auth.csrf_token },
      });
    } catch (error) {
      if (!isAxiosError(error) || error.response?.status !== 401) throw error;
    }
    clearAuth();
  }, [apiURL, auth, clearAuth]);

  return (
    <AuthContext.Provider value={{ auth, status, refreshSession, clearAuth, logout }}>
      {children}
    </AuthContext.Provider>
  );
};

export default AuthProvider;
