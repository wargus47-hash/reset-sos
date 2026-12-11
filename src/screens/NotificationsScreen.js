import React, { useEffect, useState } from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet, Switch,
  TextInput, Platform, ScrollView, ActivityIndicator,
} from 'react-native';
import { Colors } from '../theme/colors';
import { Fonts } from '../theme/typography';
import {
  getNotifSettings,
  saveNotifSettings,
  enableNotifications,
  disableNotifications,
} from '../services/notifications';

export default function NotificationsScreen({ navigation }) {
  const [enabled, setEnabled]   = useState(false);
  const [time, setTime]         = useState('09:00');
  const [loading, setLoading]   = useState(true);
  const [saving, setSaving]     = useState(false);
  const [status, setStatus]     = useState(''); // message de feedback

  useEffect(() => {
    getNotifSettings().then(s => {
      setEnabled(s.enabled);
      setTime(s.time);
      setLoading(false);
    });
  }, []);

  async function handleToggle(value) {
    setSaving(true);
    setStatus('');
    try {
      if (value) {
        const ok = await enableNotifications(time);
        if (ok) {
          setEnabled(true);
          await saveNotifSettings({ enabled: true, time });
          setStatus(`✓ Rappel activé à ${time} chaque jour.`);
        } else {
          setStatus('Notifications refusées. Vérifie les permissions de ton navigateur / appareil.');
        }
      } else {
        await disableNotifications();
        setEnabled(false);
        await saveNotifSettings({ enabled: false, time });
        setStatus('Rappel désactivé.');
      }
    } finally {
      setSaving(false);
    }
  }

  async function handleTimeChange(newTime) {
    // Valide le format HH:MM
    setTime(newTime);
    if (!/^\d{2}:\d{2}$/.test(newTime)) return;
    const [h, m] = newTime.split(':').map(Number);
    if (h > 23 || m > 59) return;

    if (enabled) {
      setSaving(true);
      setStatus('');
      try {
        await enableNotifications(newTime);
        await saveNotifSettings({ enabled: true, time: newTime });
        setStatus(`✓ Rappel mis à jour à ${newTime}.`);
      } finally {
        setSaving(false);
      }
    } else {
      await saveNotifSettings({ enabled: false, time: newTime });
    }
  }

  if (loading) {
    return (
      <View style={[styles.container, { justifyContent: 'center', alignItems: 'center' }]}>
        <ActivityIndicator color={Colors.turquoise} />
      </View>
    );
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.scroll}>

      <TouchableOpacity style={styles.back} onPress={() => navigation.goBack()}>
        <Text style={styles.backText}>‹ Retour</Text>
      </TouchableOpacity>

      <Text style={styles.title}>Rappels de pratique</Text>
      <Text style={styles.sub}>Reçois une notification chaque jour pour pratiquer RESET.</Text>

      {/* Toggle principal */}
      <View style={styles.card}>
        <View style={styles.row}>
          <View style={{ flex: 1 }}>
            <Text style={styles.cardTitle}>Rappel quotidien</Text>
            <Text style={styles.cardSub}>
              {enabled ? `Activé · ${time} tous les jours` : 'Désactivé'}
            </Text>
          </View>
          {saving
            ? <ActivityIndicator color={Colors.turquoise} style={{ marginLeft: 8 }} />
            : <Switch
                value={enabled}
                onValueChange={handleToggle}
                trackColor={{ false: 'rgba(253,250,244,0.1)', true: Colors.turquoise }}
                thumbColor={enabled ? Colors.porcelaine : 'rgba(253,250,244,0.4)'}
              />
          }
        </View>
      </View>

      {/* Sélecteur d'heure */}
      <View style={[styles.card, !enabled && styles.cardDisabled]}>
        <Text style={styles.cardTitle}>Heure du rappel</Text>
        <Text style={styles.cardSub}>Format 24h — ex. 08:30 ou 20:00</Text>
        <TextInput
          style={[styles.timeInput, !enabled && styles.timeInputDisabled]}
          value={time}
          onChangeText={handleTimeChange}
          keyboardType="numeric"
          maxLength={5}
          placeholder="09:00"
          placeholderTextColor={Colors.gray}
          editable={enabled}
        />
      </View>

      {/* Message de statut */}
      {status ? (
        <Text style={[
          styles.statusText,
          status.startsWith('✓') ? styles.statusOk : styles.statusErr,
        ]}>
          {status}
        </Text>
      ) : null}

      {/* Note web */}
      {Platform.OS === 'web' && (
        <View style={styles.infoBox}>
          <Text style={styles.infoText}>
            💡 Sur le web, le rappel s'affiche si l'application est ouverte dans ton navigateur à l'heure choisie. Pour un rappel garanti, installe l'application sur ton écran d'accueil.
          </Text>
        </View>
      )}

      {/* Note iOS/Android */}
      {Platform.OS !== 'web' && (
        <View style={styles.infoBox}>
          <Text style={styles.infoText}>
            💡 Le rappel s'affiche même si l'application est fermée.
          </Text>
        </View>
      )}

    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container:       { flex: 1, backgroundColor: Colors.darkBlue },
  scroll:          { padding: 24, paddingBottom: 48 },
  back:            { marginTop: 16, marginBottom: 8 },
  backText:        { color: Colors.bronze, fontFamily: Fonts.bodyRegular, fontSize: 16 },
  title:           { fontFamily: Fonts.titleBold, fontSize: 28, color: Colors.porcelaine, marginBottom: 8, marginTop: 8 },
  sub:             { fontFamily: Fonts.bodyLight, fontSize: 14, color: Colors.gray, marginBottom: 24, lineHeight: 20 },
  card:            { backgroundColor: 'rgba(253,250,244,0.05)', borderRadius: 14, padding: 16, marginBottom: 12, borderWidth: 1, borderColor: 'rgba(253,250,244,0.08)' },
  cardDisabled:    { opacity: 0.4 },
  cardTitle:       { fontFamily: Fonts.bodyRegular, fontSize: 15, color: Colors.porcelaine, fontWeight: '600', marginBottom: 2 },
  cardSub:         { fontFamily: Fonts.bodyLight, fontSize: 12, color: Colors.gray, marginBottom: 12 },
  row:             { flexDirection: 'row', alignItems: 'center' },
  timeInput:       {
    borderWidth: 1,
    borderColor: Colors.turquoise,
    borderRadius: 10,
    padding: 12,
    color: Colors.porcelaine,
    fontFamily: Fonts.titleBold,
    fontSize: 28,
    textAlign: 'center',
    marginTop: 4,
    letterSpacing: 2,
    backgroundColor: 'rgba(1,219,238,0.05)',
  },
  timeInputDisabled: { borderColor: 'rgba(253,250,244,0.1)', color: Colors.gray },
  statusText:      { fontFamily: Fonts.bodyRegular, fontSize: 13, textAlign: 'center', marginBottom: 16 },
  statusOk:        { color: Colors.turquoise },
  statusErr:       { color: '#FF6B6B' },
  infoBox:         { backgroundColor: 'rgba(253,250,244,0.03)', borderRadius: 10, padding: 14, borderWidth: 1, borderColor: 'rgba(253,250,244,0.06)', marginTop: 8 },
  infoText:        { fontFamily: Fonts.bodyLight, fontSize: 12, color: Colors.gray, lineHeight: 18 },
});
