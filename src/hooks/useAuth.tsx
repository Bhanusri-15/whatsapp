import { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import {
  User,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signInWithPopup,
  GoogleAuthProvider,
  signOut as firebaseSignOut,
  onAuthStateChanged,
  updateProfile,
} from 'firebase/auth';
import { auth } from '@/lib/firebase';
import { createUserDocument, getUserDocument } from '@/lib/firestore-utils';
import { AuthContextType } from '@/types/firebase';

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    console.log('Setting up auth state listener');

    const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
      console.log('Auth state changed:', firebaseUser?.uid || 'No user');
      setUser(firebaseUser);
      setLoading(false);
    });

    return () => {
      console.log('Cleaning up auth state listener');
      unsubscribe();
    };
  }, []);

  const signUp = async (email: string, password: string, fullName: string) => {
    try {
      console.log('Starting signup process for:', email);

      // Create user account
      const userCredential = await createUserWithEmailAndPassword(auth, email, password);
      const user = userCredential.user;

      console.log('User account created:', user.uid);

      // Update user profile with display name
      await updateProfile(user, {
        displayName: fullName,
      });

      console.log('User profile updated with name:', fullName);

      // Create Firestore user document
      await createUserDocument(user.uid, fullName, email, null);

      console.log('Signup completed successfully for:', email);
      return { error: null };
    } catch (error: any) {
      console.error('Signup error:', error.code, error.message);

      // Map Firebase error codes to user-friendly messages
      let errorMessage = error.message;

      switch (error.code) {
        case 'auth/email-already-in-use':
          errorMessage = 'This email is already registered. Please sign in instead.';
          break;
        case 'auth/weak-password':
          errorMessage = 'Password should be at least 6 characters.';
          break;
        case 'auth/invalid-email':
          errorMessage = 'Invalid email address.';
          break;
        case 'auth/operation-not-allowed':
          errorMessage = 'Email/password sign-up is not enabled. Please contact support.';
          break;
        default:
          errorMessage = `Signup failed: ${error.message}`;
      }

      return { error: new Error(errorMessage) };
    }
  };

  const signIn = async (email: string, password: string) => {
    try {
      console.log('Starting sign-in process for:', email);

      const userCredential = await signInWithEmailAndPassword(auth, email, password);

      console.log('Sign-in successful for:', userCredential.user.uid);
      return { error: null };
    } catch (error: any) {
      console.error('Sign-in error:', error.code, error.message);

      // Map Firebase error codes to user-friendly messages
      let errorMessage = error.message;

      switch (error.code) {
        case 'auth/invalid-credential':
        case 'auth/wrong-password':
        case 'auth/user-not-found':
          errorMessage = 'Invalid email or password.';
          break;
        case 'auth/invalid-email':
          errorMessage = 'Invalid email address.';
          break;
        case 'auth/user-disabled':
          errorMessage = 'This account has been disabled.';
          break;
        case 'auth/too-many-requests':
          errorMessage = 'Too many failed login attempts. Please try again later.';
          break;
        default:
          errorMessage = `Sign-in failed: ${error.message}`;
      }

      return { error: new Error(errorMessage) };
    }
  };

  const signInWithGoogle = async () => {
    try {
      console.log('Starting Google sign-in process');

      const provider = new GoogleAuthProvider();
      const result = await signInWithPopup(auth, provider);
      const user = result.user;

      console.log('Google sign-in successful:', user.uid);

      // Check if user document exists
      const existingUser = await getUserDocument(user.uid);

      if (!existingUser) {
        console.log('First time Google user, creating Firestore document');

        // First time user - create Firestore document
        await createUserDocument(
          user.uid,
          user.displayName || 'User',
          user.email || '',
          user.photoURL
        );

        console.log('Firestore document created for Google user');
      } else {
        console.log('Existing Google user, document already exists');
      }

      return { error: null };
    } catch (error: any) {
      console.error('Google sign-in error:', error.code, error.message);

      // Map Firebase error codes to user-friendly messages
      let errorMessage = error.message;

      switch (error.code) {
        case 'auth/popup-closed-by-user':
          errorMessage = 'Sign-in popup was closed. Please try again.';
          break;
        case 'auth/popup-blocked':
          errorMessage = 'Sign-in popup was blocked by your browser. Please allow popups and try again.';
          break;
        case 'auth/cancelled-popup-request':
          errorMessage = 'Sign-in was cancelled. Please try again.';
          break;
        case 'auth/account-exists-with-different-credential':
          errorMessage = 'An account already exists with this email using a different sign-in method.';
          break;
        default:
          errorMessage = `Google sign-in failed: ${error.message}`;
      }

      return { error: new Error(errorMessage) };
    }
  };

  const signOut = async () => {
    try {
      console.log('Starting sign-out process');
      await firebaseSignOut(auth);
      console.log('Sign-out successful');
    } catch (error: any) {
      console.error('Sign-out error:', error);
    }
  };

  return (
    <AuthContext.Provider value={{ user, loading, signUp, signIn, signInWithGoogle, signOut }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within AuthProvider');
  return context;
}
