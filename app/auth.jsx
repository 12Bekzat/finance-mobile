import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { Redirect, useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import { useAuth } from '@/context/auth-context';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const DEMO_ACCOUNT = {
  fullName: 'Demo User',
  email: 'demo@finance.local',
  password: '123456',
};

export default function AuthScreen() {
  const router = useRouter();
  const { signIn, signUp, user, loading } = useAuth();
  const [mode, setMode] = useState('signIn');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitLoading, setSubmitLoading] = useState(false);
  const [errorText, setErrorText] = useState('');

  const isSignIn = mode === 'signIn';
  const primaryButtonText = useMemo(() => (isSignIn ? 'Sign In' : 'Create Account'), [isSignIn]);

  function validateFields() {
    if (!isSignIn && fullName.trim().length < 2) {
      return 'Enter your name (at least 2 characters).';
    }

    if (!EMAIL_REGEX.test(email.trim())) {
      return 'Enter a valid email address.';
    }

    if (password.trim().length < 6) {
      return 'Password must be at least 6 characters.';
    }

    return '';
  }

  async function handleSubmit() {
    const validationMessage = validateFields();
    if (validationMessage) {
      setErrorText(validationMessage);
      return;
    }

    setSubmitLoading(true);
    setErrorText('');

    try {
      if (isSignIn) {
        await signIn({ email, password });
      } else {
        await signUp({ fullName, email, password });
      }

      router.replace('/(tabs)');
    } catch (error) {
      setErrorText(error instanceof Error ? error.message : 'Something went wrong. Please try again.');
    } finally {
      setSubmitLoading(false);
    }
  }

  async function handleGoogleDemoAuth() {
    setSubmitLoading(true);
    setErrorText('');

    try {
      try {
        await signIn(DEMO_ACCOUNT);
      } catch {
        await signUp(DEMO_ACCOUNT);
      }

      router.replace('/(tabs)');
    } catch (error) {
      setErrorText(error instanceof Error ? error.message : 'Sign in failed. Please try again.');
    } finally {
      setSubmitLoading(false);
    }
  }

  function switchMode(nextMode) {
    setMode(nextMode);
    setErrorText('');
    setPassword('');
  }

  if (!loading && user) {
    return <Redirect href="/(tabs)" />;
  }

  return (
    <LinearGradient colors={['#A41CF0', '#2563EB']} style={styles.gradient}>
      <KeyboardAvoidingView
        style={styles.keyboardContainer}
        behavior={Platform.select({ ios: 'padding', android: undefined })}>
        <ScrollView
          contentContainerStyle={styles.scrollContainer}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}>
          <View style={styles.logoCircle}>
            <Text style={styles.logoEmoji}>$</Text>
          </View>

          <Text style={styles.title}>Finance Manager</Text>
          <Text style={styles.subtitle}>Manage your income and expenses in one place</Text>

          <View style={styles.card}>
            <View style={styles.segmentedControl}>
              <Pressable
                onPress={() => switchMode('signIn')}
                style={[styles.segmentButton, isSignIn && styles.segmentButtonActive]}>
                <Text style={[styles.segmentLabel, isSignIn && styles.segmentLabelActive]}>Sign In</Text>
              </Pressable>
              <Pressable
                onPress={() => switchMode('signUp')}
                style={[styles.segmentButton, !isSignIn && styles.segmentButtonActive]}>
                <Text style={[styles.segmentLabel, !isSignIn && styles.segmentLabelActive]}>Sign Up</Text>
              </Pressable>
            </View>

            {!isSignIn && (
              <View style={styles.inputBlock}>
                <Text style={styles.inputLabel}>Name</Text>
                <TextInput
                  placeholder="Enter your name"
                  placeholderTextColor="#9CA3AF"
                  style={styles.input}
                  value={fullName}
                  onChangeText={setFullName}
                  autoCapitalize="words"
                />
              </View>
            )}

            <View style={styles.inputBlock}>
              <Text style={styles.inputLabel}>Email</Text>
              <TextInput
                placeholder="example@mail.com"
                placeholderTextColor="#9CA3AF"
                style={styles.input}
                value={email}
                onChangeText={setEmail}
                keyboardType="email-address"
                autoCapitalize="none"
                autoCorrect={false}
              />
            </View>

            <View style={styles.inputBlock}>
              <Text style={styles.inputLabel}>Password</Text>
              <View style={styles.passwordInputWrap}>
                <TextInput
                  placeholder="At least 6 characters"
                  placeholderTextColor="#9CA3AF"
                  style={styles.passwordInput}
                  value={password}
                  onChangeText={setPassword}
                  secureTextEntry={!showPassword}
                  autoCapitalize="none"
                />
                <Pressable onPress={() => setShowPassword((prev) => !prev)} style={styles.eyeButton}>
                  <Ionicons name={showPassword ? 'eye-off-outline' : 'eye-outline'} size={20} color="#6B7280" />
                </Pressable>
              </View>
            </View>

            {!!errorText && <Text style={styles.errorText}>{errorText}</Text>}

            <Pressable
              onPress={handleSubmit}
              disabled={submitLoading}
              style={({ pressed }) => [styles.primaryButtonWrap, pressed && styles.primaryButtonPressed]}>
              <LinearGradient colors={['#A61FF1', '#2563EB']} style={styles.primaryButton}>
                {submitLoading ? (
                  <ActivityIndicator color="#FFFFFF" />
                ) : (
                  <Text style={styles.primaryButtonText}>{primaryButtonText}</Text>
                )}
              </LinearGradient>
            </Pressable>

            <View style={styles.dividerRow}>
              <View style={styles.dividerLine} />
              <Text style={styles.dividerText}>or</Text>
              <View style={styles.dividerLine} />
            </View>

            <Pressable
              onPress={handleGoogleDemoAuth}
              disabled={submitLoading}
              style={({ pressed }) => [styles.googleButton, pressed && styles.googleButtonPressed]}>
              <Ionicons name="logo-google" size={18} color="#FFFFFF" />
              <Text style={styles.googleButtonText}>Continue with Google</Text>
            </Pressable>

            <Text style={styles.termsText}>
              By tapping the button, you agree to the Terms of Use and Privacy Policy.
            </Text>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  gradient: {
    flex: 1,
  },
  keyboardContainer: {
    flex: 1,
  },
  scrollContainer: {
    flexGrow: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingVertical: 40,
  },
  logoCircle: {
    width: 56,
    height: 56,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  logoEmoji: {
    fontSize: 24,
    color: '#FFFFFF',
    fontWeight: '700',
  },
  title: {
    fontSize: 32,
    fontWeight: '800',
    color: '#FFFFFF',
    textAlign: 'center',
  },
  subtitle: {
    marginTop: 8,
    fontSize: 14,
    color: 'rgba(255,255,255,0.85)',
    textAlign: 'center',
    marginBottom: 22,
  },
  card: {
    width: '100%',
    maxWidth: 360,
    backgroundColor: '#FFFFFF',
    borderRadius: 22,
    padding: 18,
    shadowColor: '#1F2937',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.24,
    shadowRadius: 24,
    elevation: 8,
  },
  segmentedControl: {
    flexDirection: 'row',
    backgroundColor: '#ECECF3',
    borderRadius: 12,
    padding: 4,
    marginBottom: 14,
  },
  segmentButton: {
    flex: 1,
    borderRadius: 9,
    height: 38,
    alignItems: 'center',
    justifyContent: 'center',
  },
  segmentButtonActive: {
    backgroundColor: '#9820EF',
  },
  segmentLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#6B7280',
  },
  segmentLabelActive: {
    color: '#FFFFFF',
  },
  inputBlock: {
    marginBottom: 10,
  },
  inputLabel: {
    fontSize: 12,
    color: '#4B5563',
    marginBottom: 6,
    fontWeight: '500',
  },
  input: {
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: 10,
    paddingHorizontal: 12,
    height: 46,
    color: '#111827',
    fontSize: 14,
  },
  passwordInputWrap: {
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: 10,
    height: 46,
    flexDirection: 'row',
    alignItems: 'center',
    paddingLeft: 12,
  },
  passwordInput: {
    flex: 1,
    height: '100%',
    color: '#111827',
    fontSize: 14,
  },
  eyeButton: {
    width: 40,
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  errorText: {
    color: '#DC2626',
    fontSize: 12,
    marginBottom: 10,
  },
  primaryButtonWrap: {
    borderRadius: 12,
    overflow: 'hidden',
    marginTop: 4,
  },
  primaryButtonPressed: {
    opacity: 0.9,
  },
  primaryButton: {
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryButtonText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 15,
  },
  dividerRow: {
    marginVertical: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: '#E5E7EB',
  },
  dividerText: {
    color: '#9CA3AF',
    fontSize: 12,
  },
  googleButton: {
    height: 46,
    backgroundColor: '#F97316',
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: 8,
  },
  googleButtonPressed: {
    opacity: 0.92,
  },
  googleButtonText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 14,
  },
  termsText: {
    marginTop: 14,
    textAlign: 'center',
    fontSize: 11,
    color: '#9CA3AF',
    lineHeight: 15,
  },
});
