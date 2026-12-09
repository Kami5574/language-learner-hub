import { createContext, useContext, useEffect, useState, ReactNode } from "react";
import {
  onAuthStateChanged,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut,
  GoogleAuthProvider,
  signInWithPopup,
  User,
} from "firebase/auth";
import { IS_MOCK_MODE, auth } from "@/lib/firebase";
import { createUserProfile, getUserProfile, UserProfile } from "@/lib/firebaseService";

interface MockUser {
  uid: string;
  email: string;
}

interface AuthContextType {
  user: MockUser | null;
  userProfile: UserProfile | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  loginWithGoogle: () => Promise<void>;
  register: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | null>(null);

const MOCK_USER_KEY = "lofi_mock_user";

function toMockUser(u: User): MockUser {
  return { uid: u.uid, email: u.email ?? "" };
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<MockUser | null>(null);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);

  const refreshProfile = async () => {
    if (user) {
      const profile = await getUserProfile(user.uid);
      setUserProfile(profile);
    }
  };

  useEffect(() => {
    if (IS_MOCK_MODE) {
      try {
        const saved = localStorage.getItem(MOCK_USER_KEY);
        if (saved) {
          const mockUser = JSON.parse(saved) as MockUser;
          setUser(mockUser);
          getUserProfile(mockUser.uid).then((p) => setUserProfile(p));
        }
      } catch {}
      setLoading(false);
      return;
    }

    if (!auth) {
      setLoading(false);
      return;
    }

    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      if (firebaseUser) {
        const mu = toMockUser(firebaseUser);
        setUser(mu);
        let profile = await getUserProfile(mu.uid);
        if (!profile) {
          await createUserProfile(mu.uid, firebaseUser.email || "");
          profile = await getUserProfile(mu.uid);
        }
        setUserProfile(profile);
      } else {
        setUser(null);
        setUserProfile(null);
      }
      setLoading(false);
    });
    return unsubscribe;
  }, []);

  const login = async (email: string, password: string) => {
    if (IS_MOCK_MODE) {
      const mockUser: MockUser = { uid: `mock_${email}`, email };
      localStorage.setItem(MOCK_USER_KEY, JSON.stringify(mockUser));
      setUser(mockUser);
      let profile = await getUserProfile(mockUser.uid);
      if (!profile) {
        await createUserProfile(mockUser.uid, email);
        profile = await getUserProfile(mockUser.uid);
      }
      setUserProfile(profile);
      return;
    }
    if (!auth) throw new Error("Firebase not configured. Please add your Firebase keys.");
    await signInWithEmailAndPassword(auth, email, password);
  };

  const register = async (email: string, password: string) => {
    if (IS_MOCK_MODE) {
      const mockUser: MockUser = { uid: `mock_${email}`, email };
      localStorage.setItem(MOCK_USER_KEY, JSON.stringify(mockUser));
      setUser(mockUser);
      await createUserProfile(mockUser.uid, email);
      const profile = await getUserProfile(mockUser.uid);
      setUserProfile(profile);
      return;
    }
    if (!auth) throw new Error("Firebase not configured. Please add your Firebase keys.");
    const cred = await createUserWithEmailAndPassword(auth, email, password);
    await createUserProfile(cred.user.uid, email);
  };

  const loginWithGoogle = async () => {
    console.log(">>> [AuthContext] loginWithGoogle called. IS_MOCK_MODE:", IS_MOCK_MODE);
    if (IS_MOCK_MODE) {
      const email = "mock-google@gmail.com";
      const mockUser: MockUser = { uid: `mock_google`, email };
      localStorage.setItem(MOCK_USER_KEY, JSON.stringify(mockUser));
      setUser(mockUser);
      let profile = await getUserProfile(mockUser.uid);
      if (!profile) {
        await createUserProfile(mockUser.uid, email);
        profile = await getUserProfile(mockUser.uid);
      }
      setUserProfile(profile);
      return;
    }
    if (!auth) throw new Error("Firebase not configured.");
    
    try {
      console.log(">>> [AuthContext] Triggering signInWithPopup");
      const provider = new GoogleAuthProvider();
      const cred = await signInWithPopup(auth, provider);
      console.log(">>> [AuthContext] signInWithPopup returned credentials for user:", cred.user?.uid);
      
      console.log(">>> [AuthContext] Fetching user profile from Firestore");
      const profile = await getUserProfile(cred.user.uid);
      if (!profile) {
        console.log(">>> [AuthContext] User profile does NOT exist in Firestore. Creating one...");
        await createUserProfile(cred.user.uid, cred.user.email ?? "");
        console.log(">>> [AuthContext] Profile successfully created for:", cred.user.uid);
      } else {
        console.log(">>> [AuthContext] Profile already exists:", profile);
      }
    } catch (error) {
      console.error(">>> [AuthContext] Error occurred during signInWithPopup or Firestore operation:", error);
      throw error;
    }
  };

  const logout = async () => {
    if (IS_MOCK_MODE) {
      localStorage.removeItem(MOCK_USER_KEY);
      setUser(null);
      setUserProfile(null);
      return;
    }
    if (!auth) return;
    await signOut(auth);
  };

  return (
    <AuthContext.Provider value={{ user, userProfile, loading, login, loginWithGoogle, register, logout, refreshProfile }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
