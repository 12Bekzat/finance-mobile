import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useContext, useEffect, useMemo, useState } from 'react';

const USERS_STORAGE_KEY = '@finance/users';
const SESSION_STORAGE_KEY = '@finance/session';
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const AuthContext = createContext(null);

function sanitizeUser(user) {
  if (!user) {
    return null;
  }

  return {
    id: user.id,
    fullName: user.fullName,
    email: user.email,
    createdAt: user.createdAt,
  };
}

async function readUsers() {
  const raw = await AsyncStorage.getItem(USERS_STORAGE_KEY);

  if (!raw) {
    return [];
  }

  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

async function writeUsers(users) {
  await AsyncStorage.setItem(USERS_STORAGE_KEY, JSON.stringify(users));
}

function buildValidationError(message) {
  return new Error(message);
}

function normalizeEmail(email) {
  return String(email ?? '')
    .trim()
    .toLowerCase();
}

function normalizePassword(password) {
  return String(password ?? '').trim();
}

function normalizeName(fullName) {
  return String(fullName ?? '').trim();
}

function assertSignUpPayload({ fullName, email, password }) {
  const normalizedName = normalizeName(fullName);
  const normalizedEmail = normalizeEmail(email);
  const normalizedPassword = normalizePassword(password);

  if (normalizedName.length < 2) {
    throw buildValidationError('Name must be at least 2 characters.');
  }

  if (!EMAIL_REGEX.test(normalizedEmail)) {
    throw buildValidationError('Please enter a valid email address.');
  }

  if (normalizedPassword.length < 6) {
    throw buildValidationError('Password must be at least 6 characters.');
  }

  return {
    fullName: normalizedName,
    email: normalizedEmail,
    password: normalizedPassword,
  };
}

function assertSignInPayload({ email, password }) {
  const normalizedEmail = normalizeEmail(email);
  const normalizedPassword = normalizePassword(password);

  if (!EMAIL_REGEX.test(normalizedEmail)) {
    throw buildValidationError('Please enter a valid email address.');
  }

  if (normalizedPassword.length < 6) {
    throw buildValidationError('Password must be at least 6 characters.');
  }

  return {
    email: normalizedEmail,
    password: normalizedPassword,
  };
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;

    async function bootstrapSession() {
      try {
        const [sessionRaw, users] = await Promise.all([
          AsyncStorage.getItem(SESSION_STORAGE_KEY),
          readUsers(),
        ]);

        if (!sessionRaw || cancelled) {
          return;
        }

        let session = null;
        try {
          session = JSON.parse(sessionRaw);
        } catch {
          await AsyncStorage.removeItem(SESSION_STORAGE_KEY);
          return;
        }

        if (!session?.userId) {
          await AsyncStorage.removeItem(SESSION_STORAGE_KEY);
          return;
        }

        const sessionUser = users.find((item) => item.id === session.userId);

        if (sessionUser && !cancelled) {
          setUser(sanitizeUser(sessionUser));
        } else if (!sessionUser) {
          await AsyncStorage.removeItem(SESSION_STORAGE_KEY);
        }
      } catch {
        if (!cancelled) {
          setUser(null);
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    bootstrapSession();

    return () => {
      cancelled = true;
    };
  }, []);

  const value = useMemo(
    () => ({
      user,
      loading,
      async signIn({ email, password }) {
        const normalizedPayload = assertSignInPayload({ email, password });
        const users = await readUsers();
        const existingUser = users.find(
          (item) =>
            item.email.toLowerCase() === normalizedPayload.email &&
            item.password === normalizedPayload.password
        );

        if (!existingUser) {
          throw new Error('Incorrect email or password.');
        }

        await AsyncStorage.setItem(
          SESSION_STORAGE_KEY,
          JSON.stringify({
            userId: existingUser.id,
            createdAt: new Date().toISOString(),
          })
        );

        setUser(sanitizeUser(existingUser));
      },
      async signUp({ fullName, email, password }) {
        const normalizedPayload = assertSignUpPayload({ fullName, email, password });
        const users = await readUsers();
        const duplicatedUser = users.find(
          (item) => item.email.toLowerCase() === normalizedPayload.email
        );

        if (duplicatedUser) {
          throw new Error('A user with this email already exists.');
        }

        const newUser = {
          id: `usr_${Date.now()}`,
          fullName: normalizedPayload.fullName,
          email: normalizedPayload.email,
          password: normalizedPayload.password,
          createdAt: new Date().toISOString(),
        };

        const nextUsers = [...users, newUser];
        await writeUsers(nextUsers);
        await AsyncStorage.setItem(
          SESSION_STORAGE_KEY,
          JSON.stringify({
            userId: newUser.id,
            createdAt: new Date().toISOString(),
          })
        );

        setUser(sanitizeUser(newUser));
      },
      async signOut() {
        await AsyncStorage.removeItem(SESSION_STORAGE_KEY);
        setUser(null);
      },
      async clearLocalAuthData() {
        await Promise.all([
          AsyncStorage.removeItem(SESSION_STORAGE_KEY),
          AsyncStorage.removeItem(USERS_STORAGE_KEY),
        ]);
        setUser(null);
      },
    }),
    [loading, user]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error('useAuth must be used inside AuthProvider');
  }

  return context;
}
