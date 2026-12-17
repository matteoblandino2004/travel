import * as WebBrowser from 'expo-web-browser';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button, C, confirm, Field, T } from '@/components/ui';
import { supabase } from '@/lib/supabase';

const TERMS_URL = process.env.EXPO_PUBLIC_TERMS_URL ?? 'https://example.com/terms';
const PRIVACY_URL = process.env.EXPO_PUBLIC_PRIVACY_URL ?? 'https://example.com/privacy';

export default function SignInScreen() {
  const insets = useSafeAreaInsets();
  const [mode, setMode] = useState<'in' | 'up' | 'reset'>('up');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [username, setUsername] = useState('');
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);

  const usernameOk = /^[a-z0-9_.]{3,24}$/.test(username);
  const emailOk = /\S+@\S+\.\S+/.test(email);
  const ok =
    emailOk && password.length >= 8 && (mode === 'in' || (mode === 'up' && usernameOk) || (mode === 'reset' && /^\d{6,10}$/.test(code)));

  const submit = async () => {
    if (!supabase) return;
    setBusy(true);
    try {
      if (mode === 'up') {
        const { data, error } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: { data: { username, display_name: username } },
        });
        if (error) throw error;
        if (!data.session) confirm('Check your email', 'Tap the link we sent you to confirm your account, then sign in.');
      } else if (mode === 'reset') {
        // The code from the reset email signs the user in; then the new password is saved.
        const { error } = await supabase.auth.verifyOtp({ email: email.trim(), token: code.trim(), type: 'recovery' });
        if (error) throw error;
        const { error: updateError } = await supabase.auth.updateUser({ password });
        if (updateError) throw updateError;
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
        if (error) throw error;
      }
    } catch (e) {
      const title = mode === 'up' ? 'Could not sign up' : mode === 'reset' ? 'Could not reset password' : 'Could not sign in';
      confirm(title, (e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const forgot = async () => {
    if (!supabase || !emailOk) return confirm('Enter your email first');
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim());
    if (error) return confirm('Could not send the code', error.message);
    setPassword('');
    setCode('');
    setMode('reset');
    confirm('Check your email', 'We sent you a code. Enter it below with a new password.');
  };

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1, backgroundColor: C.bg }}>
      <View style={{ flex: 1, justifyContent: 'center', padding: 24, paddingTop: insets.top + 24, gap: 14 }}>
        <Text style={{ fontSize: 64, textAlign: 'center' }}>🌍</Text>
        <T v="hero" style={{ textAlign: 'center' }}>
          Wayfarer
        </T>
        <T v="dim" style={{ textAlign: 'center', marginBottom: 12 }}>
          Your travels on a globe, shared with friends.
        </T>
        <Field placeholder="Email" value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" autoComplete="email" />
        {mode === 'reset' ? (
          <Field
            placeholder="Code from the email"
            value={code}
            onChangeText={(t) => setCode(t.replace(/\D/g, ''))}
            keyboardType="number-pad"
            autoComplete="one-time-code"
            textContentType="oneTimeCode"
          />
        ) : null}
        <Field
          placeholder={mode === 'reset' ? 'New password (8+ characters)' : 'Password (8+ characters)'}
          value={password}
          onChangeText={setPassword}
          secureTextEntry
          autoComplete={mode === 'in' ? 'current-password' : 'new-password'}
        />
        {mode === 'up' ? (
          <Field
            placeholder="Username (friends find you by this)"
            value={username}
            onChangeText={(t) => setUsername(t.toLowerCase())}
            autoCapitalize="none"
            autoCorrect={false}
          />
        ) : null}
        <Button
          title={mode === 'up' ? 'Create account' : mode === 'reset' ? 'Set new password' : 'Sign in'}
          onPress={submit}
          disabled={!ok}
          loading={busy}
        />
        {mode === 'up' ? (
          <T v="small" style={{ textAlign: 'center' }}>
            By creating an account you agree to the{' '}
            <Text style={{ color: C.visited }} onPress={() => WebBrowser.openBrowserAsync(TERMS_URL)}>
              Terms
            </Text>{' '}
            (no objectionable or abusive content) and the{' '}
            <Text style={{ color: C.visited }} onPress={() => WebBrowser.openBrowserAsync(PRIVACY_URL)}>
              Privacy Policy
            </Text>
            .
          </T>
        ) : (
          <Pressable onPress={forgot}>
            <T v="small" style={{ textAlign: 'center' }}>
              {mode === 'reset' ? 'Send a new code' : 'Forgot password?'}
            </T>
          </Pressable>
        )}
        <Pressable onPress={() => setMode(mode === 'in' ? 'up' : 'in')} style={{ padding: 8 }}>
          <T style={{ textAlign: 'center', color: C.visited, fontWeight: '600' }}>
            {mode === 'up' ? 'I already have an account' : mode === 'reset' ? 'Back to sign in' : 'New here? Create an account'}
          </T>
        </Pressable>
      </View>
    </KeyboardAvoidingView>
  );
}
