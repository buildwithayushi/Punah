import {
  createContext,
  useCallback,
  useContext,
  useState,
  type ReactNode,
} from "react";
import {
  MOCK_AUTH_USER,
  logIn as apiLogIn,
  logOut as apiLogOut,
  signUp as apiSignUp,
  type AuthUser,
} from "@/services/authService";
import type { Hostel } from "@/data/hostels.js";

interface AuthContextValue {
  isLoggedIn: boolean;
  user: AuthUser | null;
  role: "student" | "admin" | null;
  login: (email: string, password: string) => Promise<AuthUser>;
  signup: (payload: {
    name: string;
    email: string;
    department: string;
    year: string;
    hostelId: Hostel["id"];
    collegeId: string;
  }) => Promise<AuthUser>;
  logout: () => Promise<void>;
  savedIds: string[];
  toggleSaved: (id: string) => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  // UI-only auth state initialized with a mock student so app screens can be previewed directly
  const [user, setUser] = useState<AuthUser | null>(MOCK_AUTH_USER);
  const [savedIds, setSavedIds] = useState<string[]>(["lst-1", "lst-2"]);

  const login = useCallback(async (email: string, password: string) => {
    const nextUser = await apiLogIn(email, password);
    setUser(nextUser);
    return nextUser;
  }, []);

  const signup = useCallback(
    async (payload: {
      name: string;
      email: string;
      department: string;
      year: string;
      hostelId: Hostel["id"];
      collegeId: string;
    }) => {
      const nextUser = await apiSignUp(payload);
      setUser(nextUser);
      return nextUser;
    },
    []
  );

  const logout = useCallback(async () => {
    await apiLogOut();
    setUser(null);
  }, []);

  const toggleSaved = useCallback((id: string) => {
    setSavedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  }, []);

  return (
    <AuthContext.Provider
      value={{
        isLoggedIn: Boolean(user),
        user,
        role: user?.role ?? null,
        login,
        signup,
        logout,
        savedIds,
        toggleSaved,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used inside AuthProvider");
  }
  return ctx;
}
