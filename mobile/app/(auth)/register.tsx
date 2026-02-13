import { View, Text, TextInput, Pressable, StyleSheet, ScrollView, Alert, KeyboardAvoidingView, Platform, Share } from 'react-native';
import { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { Ionicons } from '@expo/vector-icons';
import { API_CONFIG, API_ENDPOINTS, buildUrl, getDefaultHeaders } from '../../src/config/api';
import COLORS from '../../src/constants/colors';
import { useSafeRouter } from '../../src/hooks/useSafeRouter';

const DEBOUNCE_MS = 400;
const MIN_NAME_LENGTH = 2;

type NameStatus = 'idle' | 'checking' | 'available' | 'taken' | 'too_short' | 'error';

export default function RegisterScreen() {
  const router = useSafeRouter();
  const [organizationName, setOrganizationName] = useState('');
  const [email, setEmail] = useState('');
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [nameStatus, setNameStatus] = useState<NameStatus>('idle');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<{ generatedPassword: string; email: string } | null>(null);

  const checkName = useCallback(async (name: string) => {
    const trimmed = name.trim();
    if (trimmed.length < MIN_NAME_LENGTH) {
      setNameStatus('too_short');
      return;
    }
    setNameStatus('checking');
    try {
      const url = `${buildUrl(API_CONFIG.BASE_URL, API_ENDPOINTS.AUTH.ORGANIZATION_NAME_AVAILABLE)}?name=${encodeURIComponent(trimmed)}`;
      const res = await fetch(url, { method: 'GET', headers: getDefaultHeaders() });
      const text = await res.text();
      let json: { available?: boolean; data?: { available?: boolean } } = {};
      try {
        json = text ? JSON.parse(text) : {};
      } catch {
        setNameStatus('available');
        return;
      }
      if (!res.ok) {
        setNameStatus('available');
        return;
      }
      const available = json?.available === true || json?.data?.available === true;
      setNameStatus(available ? 'available' : 'taken');
    } catch {
      setNameStatus('available');
    }
  }, []);

  useEffect(() => {
    if (!organizationName.trim()) {
      setNameStatus('idle');
      return;
    }
    if (organizationName.trim().length < MIN_NAME_LENGTH) {
      setNameStatus('too_short');
      return;
    }
    const t = setTimeout(() => checkName(organizationName), DEBOUNCE_MS);
    return () => clearTimeout(t);
  }, [organizationName, checkName]);

  const handleSubmit = async () => {
    setError(null);
    const canSubmit = nameStatus === 'available' || (nameStatus === 'error' && organizationName.trim().length >= MIN_NAME_LENGTH);
    if (!canSubmit) {
      if (nameStatus === 'taken') setError('This organization name is already taken.');
      else if (organizationName.trim().length < MIN_NAME_LENGTH) setError(`Organization name must be at least ${MIN_NAME_LENGTH} characters.`);
      else setError('Please choose an available organization name.');
      return;
    }
    const trimmedOrg = organizationName.trim();
    const trimmedEmail = email.trim();
    if (!trimmedOrg || !trimmedEmail) {
      setError('Organization name and email are required.');
      return;
    }
    setSubmitting(true);
    try {
      const url = buildUrl(API_CONFIG.BASE_URL, API_ENDPOINTS.AUTH.SIGNUP);
      const res = await fetch(url, {
        method: 'POST',
        headers: getDefaultHeaders(),
        body: JSON.stringify({
          organizationName: trimmedOrg,
          email: trimmedEmail,
          firstName: firstName.trim() || undefined,
          lastName: lastName.trim() || undefined,
        }),
      });
      const json = await res.json().catch(() => ({}));
      const data = json.data || json;
      if (!res.ok) {
        const msg = json.error?.message ?? json.detail ?? json.message ?? 'Registration failed';
        throw new Error(typeof msg === 'string' ? msg : 'Registration failed');
      }
      const generatedPassword = data.generatedPassword;
      const userEmail = data.user?.email ?? trimmedEmail;
      if (!generatedPassword) throw new Error('No password returned');
      setSuccess({ generatedPassword, email: userEmail });
    } catch (e: any) {
      setError(e?.message ?? 'Registration failed');
    } finally {
      setSubmitting(false);
    }
  };

  const sharePassword = async () => {
    if (success?.generatedPassword) {
      try {
        await Share.share({
          message: `Your Zintli login password: ${success.generatedPassword}\n\nSave this and use it to sign in.`,
          title: 'Zintli password',
        });
      } catch {
        // User cancelled or share not available
      }
    }
  };

  if (success) {
    return (
      <View style={styles.container}>
        <StatusBar style="light" />
        <ScrollView contentContainerStyle={styles.successScroll} keyboardShouldPersistTaps="handled">
          <View style={styles.header}>
            <Ionicons name="checkmark-circle" size={64} color={COLORS.success} />
            <Text style={styles.title}>Account created</Text>
            <Text style={styles.subtitle}>
              A verification email was sent to {success.email}. Save your password below to sign in.
            </Text>
          </View>
          <View style={styles.passwordBox}>
            <Text style={styles.passwordLabel}>Your generated password</Text>
            <View style={styles.passwordRow}>
              <Text style={styles.passwordValue} selectable>{success.generatedPassword}</Text>
              <Pressable style={styles.copyButton} onPress={sharePassword}>
                <Ionicons name="share-outline" size={22} color={COLORS.primary} />
                <Text style={styles.copyText}>Share</Text>
              </Pressable>
            </View>
            <Text style={styles.passwordHint}>You will need this to sign in. We recommend changing it after your first login.</Text>
          </View>
          <Pressable style={styles.button} onPress={() => router.replace('/login')}>
            <Text style={styles.buttonText}>Go to sign in</Text>
          </Pressable>
        </ScrollView>
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 60 : 0}
    >
      <StatusBar style="light" />
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <Pressable style={styles.backButton} onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={24} color={COLORS.foreground} />
          <Text style={styles.backText}>Back</Text>
        </Pressable>

        <View style={styles.header}>
          <Text style={styles.title}>Register your organization</Text>
          <Text style={styles.subtitle}>Create an organization and admin account. A password will be generated for you.</Text>
        </View>

        <View style={styles.form}>
          {error ? (
            <View style={styles.errorBox}>
              <Text style={styles.errorText}>{error}</Text>
            </View>
          ) : null}

          <View style={styles.inputContainer}>
            <Text style={styles.label}>Organization name</Text>
            <TextInput
              style={styles.input}
              placeholder="My Company"
              placeholderTextColor={COLORS.textMuted}
              value={organizationName}
              onChangeText={setOrganizationName}
              autoCapitalize="words"
              autoCorrect={false}
              autoComplete="off"
              editable={!submitting}
            />
            {nameStatus === 'checking' && <Text style={styles.hint}>Checking availability...</Text>}
            {nameStatus === 'available' && <Text style={styles.available}>This name is available.</Text>}
            {nameStatus === 'taken' && <Text style={styles.taken}>This organization name is already taken.</Text>}
            {nameStatus === 'too_short' && organizationName.trim().length > 0 && (
              <Text style={styles.hint}>Enter at least {MIN_NAME_LENGTH} characters.</Text>
            )}
            {nameStatus === 'error' && (
              <Text style={styles.hint}>Could not check availability. Try again or create an account; we will check on submit.</Text>
            )}
          </View>

          <View style={styles.inputContainer}>
            <Text style={styles.label}>Email</Text>
            <TextInput
              style={styles.input}
              placeholder="you@example.com"
              placeholderTextColor={COLORS.textMuted}
              value={email}
              onChangeText={setEmail}
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
              autoComplete="email"
              editable={!submitting}
            />
          </View>

          <View style={styles.row}>
            <View style={[styles.inputContainer, styles.half]}>
              <Text style={styles.label}>First name</Text>
              <TextInput
                style={styles.input}
                placeholder="Optional"
                placeholderTextColor={COLORS.textMuted}
                value={firstName}
                onChangeText={setFirstName}
                autoComplete="name-given"
                editable={!submitting}
              />
            </View>
            <View style={[styles.inputContainer, styles.half]}>
              <Text style={styles.label}>Last name</Text>
              <TextInput
                style={styles.input}
                placeholder="Optional"
                placeholderTextColor={COLORS.textMuted}
                value={lastName}
                onChangeText={setLastName}
                autoComplete="name-family"
                editable={!submitting}
              />
            </View>
          </View>

          <Pressable
            style={[
              styles.button,
              (submitting || (nameStatus !== 'available' && nameStatus !== 'error') || organizationName.trim().length < MIN_NAME_LENGTH) && styles.buttonDisabled,
            ]}
            onPress={handleSubmit}
            disabled={
              submitting ||
              (nameStatus !== 'available' && nameStatus !== 'error') ||
              organizationName.trim().length < MIN_NAME_LENGTH
            }
          >
            <Text style={styles.buttonText}>{submitting ? 'Creating account...' : 'Create account'}</Text>
          </Pressable>

          <Pressable style={styles.linkButton} onPress={() => router.back()}>
            <Text style={styles.linkText}>Already have an account? Sign in</Text>
          </Pressable>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  scrollContent: {
    paddingHorizontal: 24,
    paddingTop: 56,
    paddingBottom: 40,
  },
  successScroll: {
    paddingHorizontal: 24,
    paddingTop: 80,
    paddingBottom: 40,
  },
  backButton: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    marginBottom: 24,
    gap: 8,
  },
  backText: {
    fontSize: 16,
    color: COLORS.foreground,
  },
  header: {
    marginBottom: 28,
  },
  title: {
    fontSize: 26,
    fontWeight: 'bold',
    color: COLORS.foreground,
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 15,
    color: COLORS.textSecondary,
    lineHeight: 22,
  },
  form: {
    gap: 20,
  },
  errorBox: {
    backgroundColor: 'rgba(239, 68, 68, 0.15)',
    borderWidth: 1,
    borderColor: COLORS.error,
    borderRadius: 12,
    padding: 14,
  },
  errorText: {
    color: COLORS.error,
    fontSize: 14,
  },
  inputContainer: {
    gap: 8,
  },
  row: {
    flexDirection: 'row',
    gap: 16,
  },
  half: {
    flex: 1,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.textSecondary,
    marginLeft: 4,
  },
  input: {
    backgroundColor: COLORS.backgroundLight,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    paddingVertical: 16,
    paddingHorizontal: 16,
    fontSize: 16,
    color: COLORS.foreground,
  },
  hint: {
    fontSize: 12,
    color: COLORS.textMuted,
    marginLeft: 4,
  },
  available: {
    fontSize: 12,
    color: COLORS.success,
    marginLeft: 4,
  },
  taken: {
    fontSize: 12,
    color: COLORS.error,
    marginLeft: 4,
  },
  button: {
    backgroundColor: COLORS.primary,
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 12,
  },
  buttonDisabled: {
    opacity: 0.6,
  },
  buttonText: {
    color: COLORS.background,
    fontSize: 18,
    fontWeight: '600',
  },
  linkButton: {
    alignItems: 'center',
    paddingVertical: 16,
  },
  linkText: {
    color: COLORS.primary,
    fontSize: 14,
    fontWeight: '600',
  },
  passwordBox: {
    backgroundColor: COLORS.backgroundLight,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    padding: 20,
    marginBottom: 24,
  },
  passwordLabel: {
    fontSize: 12,
    color: COLORS.textMuted,
    marginBottom: 8,
  },
  passwordRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  passwordValue: {
    flex: 1,
    fontSize: 16,
    fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
    color: COLORS.foreground,
  },
  copyButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 8,
    paddingHorizontal: 12,
  },
  copyText: {
    color: COLORS.primary,
    fontSize: 14,
    fontWeight: '600',
  },
  passwordHint: {
    fontSize: 12,
    color: COLORS.textMuted,
    marginTop: 12,
    lineHeight: 18,
  },
});
