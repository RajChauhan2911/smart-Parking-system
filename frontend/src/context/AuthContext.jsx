import {
  useEffect,
  useState,
} from "react";

import {
  createUserWithEmailAndPassword,
  GoogleAuthProvider,
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
  signInWithPopup,
  updateProfile,
} from "firebase/auth";

import { auth } from "../fb";
import api from "../api/axios";
import { AuthContext } from "./contextStore";

const getAuthErrorMessage = (error, fallback) => {
  const messages = {
    "auth/network-request-failed":
      "Could not reach Firebase Authentication. Check your internet connection, VPN or ad blocker, and allow requests to identitytoolkit.googleapis.com. Also confirm your app's domain is listed under Firebase Console > Authentication > Settings > Authorized domains.",
    "auth/unauthorized-domain":
      "This domain is not authorized for Firebase sign-in. Add it under Firebase Console > Authentication > Settings > Authorized domains.",
    "auth/operation-not-allowed":
      "This sign-in method is disabled. Enable it under Firebase Console > Authentication > Sign-in method.",
    "auth/invalid-credential": "Invalid email or password.",
    "auth/user-not-found": "No account found with this email.",
    "auth/wrong-password": "Incorrect password.",
    "auth/invalid-email": "Please enter a valid email address.",
    "auth/weak-password": "Password must be at least 6 characters.",
    "auth/email-already-in-use": "This email is already registered.",
    "auth/too-many-requests":
      "Too many login attempts. Please try again later.",
  };

  return messages[error?.code] || error?.message || fallback;
};

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  // --------------------------------------------------
  // Firebase user -> MySQL user
  // --------------------------------------------------
  const syncUserWithBackend = async (firebaseUser, name = null) => {
    if (!firebaseUser) {
      return null;
    }

    try {
      const token = await firebaseUser.getIdToken(true);

      const response = await api.post(
        "/auth/sync",
        {
          name:
            name ||
            firebaseUser.displayName ||
            firebaseUser.email?.split("@")[0] ||
            "User",
        },
        {
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
        }
      );

      if (!response.data?.success) {
        throw new Error(
          response.data?.message || "Backend synchronization failed"
        );
      }

      return response.data.user;
    } catch (error) {
      console.error("Backend sync error:", error);

      if (error.response) {
        console.error("Backend status:", error.response.status);
        console.error("Backend response:", error.response.data);

        throw new Error(
          error.response.data?.message ||
            "Backend authentication failed",
          { cause: error }
        );
      }

      if (error.request) {
        throw new Error(
          "Cannot connect to backend. Make sure Flask is running on port 5000.",
          { cause: error }
        );
      }

      throw error;
    }
  };

  // --------------------------------------------------
  // REGISTER
  // --------------------------------------------------
  const register = async (name, email, password) => {
    try {
      const result = await createUserWithEmailAndPassword(
        auth,
        email,
        password
      );

      await updateProfile(result.user, {
        displayName: name,
      });

      const databaseUser = await syncUserWithBackend(
        result.user,
        name
      );

      setUser(databaseUser);

      return databaseUser;
    } catch (error) {
      console.error("Register error:", error);
      throw new Error(getAuthErrorMessage(error, "Registration failed."), {
        cause: error,
      });
    }
  };

  // --------------------------------------------------
  // LOGIN
  // --------------------------------------------------
  const login = async (email, password) => {
    try {
      const result = await signInWithEmailAndPassword(
        auth,
        email,
        password
      );

      const databaseUser = await syncUserWithBackend(
        result.user
      );

      setUser(databaseUser);

      return databaseUser;
    } catch (error) {
      console.error("Login error:", error);
      throw new Error(getAuthErrorMessage(error, "Login failed."), {
        cause: error,
      });
    }
  };

  // --------------------------------------------------
  // GOOGLE LOGIN
  // --------------------------------------------------
  const loginWithGoogle = async () => {
    try {
      const provider = new GoogleAuthProvider();

      provider.setCustomParameters({
        prompt: "select_account",
      });

      const result = await signInWithPopup(auth, provider);
      const databaseUser = await syncUserWithBackend(result.user);

      setUser(databaseUser);

      return databaseUser;
    } catch (error) {
      console.error("Google login error:", error);
      throw new Error(getAuthErrorMessage(error, "Google sign-in failed."), {
        cause: error,
      });
    }
  };
  // --------------------------------------------------
  // LOGOUT
  // --------------------------------------------------
  const logout = async () => {
    try {
      await signOut(auth);
      setUser(null);
    } catch (error) {
      console.error("Logout error:", error);
      throw new Error("Logout failed.", { cause: error });
    }
  };
  const updateUserProfile = async (profileData) => {

  if (!auth.currentUser) {
    throw new Error("User is not authenticated");
  }

  const token = await auth.currentUser.getIdToken(true);

  const response = await api.put(
    "/auth/profile",
    profileData,
    {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    }
  );

  const updatedUser = response.data.user;

  setUser(updatedUser);

  return updatedUser;
};
  // --------------------------------------------------
  // RESTORE LOGIN SESSION
  // --------------------------------------------------
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(
      auth,
      async (firebaseUser) => {
        try {
          if (firebaseUser) {
            const databaseUser =
              await syncUserWithBackend(firebaseUser);

            setUser(databaseUser);
          } else {
            setUser(null);
          }
        } catch (error) {
          console.error(
            "Session synchronization failed:",
            error
          );

          setUser(null);
        } finally {
          setLoading(false);
        }
      }
    );

    return () => unsubscribe();
  }, []);

  const updateUser = async (profileData) => {
    const updatedUser = await updateUserProfile(profileData);
    return updatedUser;
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: Boolean(user),
        loading,
        register,
        login,
        loginWithGoogle,
        logout,
        updateUser,
        updateUserProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
