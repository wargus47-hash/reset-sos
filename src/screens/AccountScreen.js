import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  ActivityIndicator,
  Alert,
  Platform,
} from 'react-native';
import { Colors } from '../theme/colors';
import { Fonts } from '../theme/typography';
import { useAuth } from '../context/AuthContext';
import { signIn, signUp, logOut, resetPassword } from '../services/auth';

const MODE = { SIGN_IN: 'signIn', SIGN_UP: 'signUp', PROFILE: 'profile' };

export default function AccountScreen({ navigation }) {
  const { user } = useAuth();
  const [mode, setMode] = useState(user ? MODE.PROFILE : MODE.SIGN_IN);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function handleSignIn() {
    if (!email || !password) { setError('Remplis tous les champs.'); return; }
    setLoading(true); setError('');
    try {
      await signIn(email, password);
      navigation.goBack();
    } catch (e) {
      setError(friendlyError(e.code));
    } finally { setLoading(false); }
  }

  async function handleSignUp() {
    if (!email || !password) { setError('Remplis tous les champs.'); return; }
    if (password.length < 6) { setError('Le mot de passe doit faire au moins 6 caractères.'); return; }
    setLoading(true); setError('');
    try {
      await signUp(email, password, name || undefined);
      navigation.goBack();
    } catch (e) {
      setError(friendlyError(e.code));
    } finally { setLoading(false); }
  }

  async function handleLogout() {
    setLoading(true);
    await logOut();
    setLoading(false);
    navigation.goBack();
  }

  async function handleReset() {
    if (!email) { setError('Entre ton email pour recevoir le lien.'); return; }
    setLoading(true); setError('');
    try {
      await resetPassword(email);
      setError('Email envoyé ! Vérifie ta boîte.');
    } catch (e) {
      setError(friendlyError(e.code));
    } finally { setLoading(false); }
  }

  // ── Logged-in profile view ──────────────────────────────────────────────────
  if (user) {
    return (
      <View style={styles.container}>
        <TouchableOpacity style={styles.back} onPress={() => navigation.goBack()}>
          <Text style={styles.backText}>‹ Retour</Text>
        </TouchableOpacity>
        <Text style={styles.title}>Mon compte</Text>
        <View style={styles.card}>
          <Text style={styles.label}>Connecté en tant que</Text>
          <Text style={styles.email}>{user.email}</Text>
          {user.displayName ? <Text style={styles.sub}>{user.displayName}</Text> : null}
        </View>
        <View style={styles.card}>
          <Text style={styles.infoText}>
            Ton journal est synchronisé sur tous tes appareils. Les entrées locales ont été transférées dans le cloud.
          </Text>
        </View>
        <TouchableOpacity style={styles.outlineBtn} onPress={handleLogout} disabled={loading}>
          {loading
            ? <ActivityIndicator color={Colors.bronze} />
            : <Text style={styles.outlineBtnText}>Se déconnecter</Text>}
        </TouchableOpacity>
      </View>
    );
  }

  // ── Auth forms ──────────────────────────────────────────────────────────────
  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
      <TouchableOpacity style={styles.back} onPress={() => navigation.goBack()}>
        <Text style={styles.backText}>‹ Retour</Text>
      </TouchableOpacity>

      <Text style={styles.title}>
        {mode === MODE.SIGN_IN ? 'Connexion' : 'Créer un compte'}
      </Text>
      <Text style={styles.sub}>
        Synchronise ton journal sur tous tes appareils.
      </Text>

      {mode === MODE.SIGN_UP && (
        <TextInput
          style={styles.input}
          placeholder="Prénom (facultatif)"
          placeholderTextColor={Colors.gray}
          value={name}
          onChangeText={setName}
          autoCapitalize="words"
        />
      )}
      <TextInput
        style={styles.input}
        placeholder="Email"
        placeholderTextColor={Colors.gray}
        value={email}
        onChangeText={setEmail}
        keyboardType="email-address"
        autoCapitalize="none"
        autoCorrect={false}
      />
      <TextInput
        style={styles.input}
        placeholder="Mot de passe"
        placeholderTextColor={Colors.gray}
        value={password}
        onChangeText={setPassword}
        secureTextEntry
      />

      {error ? <Text style={styles.error}>{error}</Text> : null}

      <TouchableOpacity style={styles.primaryBtn} onPress={mode === MODE.SIGN_IN ? handleSignIn : handleSignUp} disabled={loading}>
        {loading
          ? <ActivityIndicator color={Colors.porcelaine} />
          : <Text style={styles.primaryBtnText}>{mode === MODE.SIGN_IN ? 'Se connecter' : 'Créer mon compte'}</Text>}
      </TouchableOpacity>

      {mode === MODE.SIGN_IN && (
        <TouchableOpacity onPress={handleReset} style={styles.linkBtn}>
          <Text style={styles.linkText}>Mot de passe oublié ?</Text>
        </TouchableOpacity>
      )}

      <TouchableOpacity onPress={() => { setMode(mode === MODE.SIGN_IN ? MODE.SIGN_UP : MODE.SIGN_IN); setError(''); }} style={styles.linkBtn}>
        <Text style={styles.linkText}>
          {mode === MODE.SIGN_IN ? "Pas encore de compte ? Créer" : 'Déjà un compte ? Se connecter'}
        </Text>
      </TouchableOpacity>

      <Text style={styles.disclaimer}>
        Sans compte, l'appli fonctionne normalement — tes données restent sur cet appareil.
      </Text>
    </ScrollView>
  );
}

function friendlyError(code) {
  const map = {
    'auth/invalid-email': 'Email invalide.',
    'auth/user-not-found': 'Aucun compte avec cet email.',
    'auth/wrong-password': 'Mot de passe incorrect.',
    'auth/email-already-in-use': 'Cet email est déjà utilisé.',
    'auth/weak-password': 'Mot de passe trop faible (6 caractères minimum).',
    'auth/too-many-requests': 'Trop de tentatives. Réessaie plus tard.',
    'auth/network-request-failed': 'Problème réseau. Vérifie ta connexion.',
    'auth/invalid-credential': 'Email ou mot de passe incorrect.',
  };
  return map[code] || 'Une erreur est survenue. Réessaie.';
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.darkBlue },
  scroll: { padding: 24, paddingBottom: 48 },
  back: { marginTop: 16, marginBottom: 8 },
  backText: { color: Colors.bronze, fontFamily: Fonts.bodyRegular, fontSize: 16 },
  title: { fontFamily: Fonts.titleBold, fontSize: 28, color: Colors.porcelaine, marginBottom: 8, marginTop: 8 },
  sub: { fontFamily: Fonts.bodyLight, fontSize: 14, color: Colors.gray, marginBottom: 24 },
  card: { backgroundColor: Colors.grayLight, borderRadius: 12, padding: 16, marginBottom: 16 },
  label: { fontFamily: Fonts.bodyLight, fontSize: 12, color: Colors.gray, marginBottom: 4 },
  email: { fontFamily: Fonts.bodyRegular, fontSize: 16, color: Colors.porcelaine },
  infoText: { fontFamily: Fonts.bodyLight, fontSize: 13, color: Colors.gray, lineHeight: 20 },
  input: {
    borderWidth: 1,
    borderColor: 'rgba(253,250,244,0.2)',
    borderRadius: 10,
    padding: 14,
    color: Colors.porcelaine,
    fontFamily: Fonts.bodyRegular,
    fontSize: 15,
    marginBottom: 12,
    backgroundColor: 'rgba(253,250,244,0.05)',
  },
  error: { fontFamily: Fonts.bodyRegular, fontSize: 13, color: '#FF6B6B', marginBottom: 12, textAlign: 'center' },
  primaryBtn: {
    backgroundColor: Colors.bronze,
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
    marginBottom: 12,
    marginTop: 4,
  },
  primaryBtnText: { fontFamily: Fonts.bodyRegular, fontSize: 16, color: Colors.porcelaine, fontWeight: '600' },
  outlineBtn: {
    borderWidth: 1,
    borderColor: Colors.bronze,
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
    marginTop: 8,
  },
  outlineBtnText: { fontFamily: Fonts.bodyRegular, fontSize: 15, color: Colors.bronze },
  linkBtn: { alignItems: 'center', paddingVertical: 10 },
  linkText: { fontFamily: Fonts.bodyRegular, fontSize: 14, color: Colors.cielPale },
  disclaimer: { fontFamily: Fonts.bodyLight, fontSize: 12, color: Colors.gray, textAlign: 'center', marginTop: 24, lineHeight: 18 },
});
