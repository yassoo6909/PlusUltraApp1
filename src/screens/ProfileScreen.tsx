import { watch } from '../watch';
// src/screens/ProfileScreen.tsx
// Profil utilisateur, préférences d'entraînement, santé et réinitialisation.

import React, { useMemo, useState } from 'react';
import { ActionSheetIOS, Platform, ScrollView, Text, View } from 'react-native';
import { Avatar, Button, Field, Link, Row, Sheet, Title } from '../components/UI';
import { appleHealth } from '../appleHealth';
import { makeExcel } from '../performanceExcel';
import { exportFile } from '../exportFile';
import { StrengthLevel } from '../components/StrengthLevel';
import { tonnage, count } from '../metrics';
import { Alert } from '../Alert';
import * as ImagePicker from 'expo-image-picker';
import { c, s } from '../theme/colors';
import { useAppContext } from '../context/AppContext';

const REST_PRESETS = [60, 90, 120, 180];

function formatMemberSince(iso: string) {
  return new Date(iso).toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' });
}

export default function ProfileScreen() {
  const { state, dispatch } = useAppContext();
  const { profile, preferences, healthSync, sessionHistory } = state;

  const [exporting, setExporting] = useState(false);
  const [connecting, setConnecting] = useState(false);
  const [healthMessage, setHealthMessage] = useState('');
  const failed = sessionHistory.filter((x) => x.healthStatus === 'failed').length;
  const pending = sessionHistory.some((x) => x.healthStatus === 'pending');
  async function download() {
    if (exporting) return;
    if (!sessionHistory.length && !state.restLog.length)
      return Alert.alert('Historique vide', 'Enregistre une séance ou un jour de repos avant l’export.');
    setExporting(true);
    try {
      const file = await makeExcel(sessionHistory, state.restLog);
      await exportFile(file, 'PlusUltra-' + new Date().toISOString().slice(0, 10) + '.xlsx');
    } catch {
      Alert.alert(
        'Export impossible',
        'Vérifie l’espace disponible et le partage de fichiers. Ton historique reste intact.'
      );
    } finally {
      setExporting(false);
    }
  }
  async function connect(retry = false) {
    if (!appleHealth || connecting) return;
    setConnecting(true);
    setHealthMessage('');
    try {
      const result = await appleHealth.authorize();
      if (result !== 'authorized') {
        setHealthMessage({
          unavailable: 'Santé est indisponible sur cet appareil.',
          denied: 'Accès refusé. Dans Santé, ouvre ton profil, puis Apps et services → PlusUltra. Active l’écriture des entraînements.',
          signature: 'La signature de cette version ne contient pas le droit HealthKit requis. Mets PlusUltra à jour avec un profil et une signature qui autorisent HealthKit. Garde l’app installée pour préserver tes séances. Modifier les réglages de Santé ne suffit pas.',
          error: 'Impossible de demander l’accès. Déverrouille ton iPhone et réessaie. Si aucune demande ne s’affiche, vérifie que la signature autorise HealthKit.',
        }[result]);
        return;
      }
      dispatch({ type: 'HEALTH_ENABLE', enabled: true });
      if (retry) dispatch({ type: 'HEALTH_RETRY' });
    } catch {
      setHealthMessage('Connexion impossible. Vérifie les autorisations dans Santé et réessaie.');
    } finally {
      setConnecting(false);
    }
  }
  const [picker, choose] = useState<'unit' | 'rest' | 'health' | 'reset'>();
  const [nameModalVisible, setNameModalVisible] = useState(false);
  const [nameDraft, setNameDraft] = useState(profile.displayName);
  const [avatarModalVisible, setAvatarModalVisible] = useState(false);

  const globalStats = useMemo(() => {
    const totalSessions = sessionHistory.length;
    const totalTonnage =
      Math.round(sessionHistory.reduce((sum, s) => sum + s.totalTonnage, 0) * 10) / 10;
    const totalSets = sessionHistory.reduce((sum, s) => sum + s.totalValidatedSets, 0);
    return { totalSessions, totalTonnage, totalSets };
  }, [sessionHistory]);

  const saveName = () => {
    const trimmed = nameDraft.trim();
    if (trimmed.length > 0) {
      dispatch({ type: 'UPDATE_PROFILE', payload: { displayName: trimmed } });
    }
    setNameModalVisible(false);
  };

  const setWeightUnit = (unit: 'kg' | 'lb') => {
    dispatch({ type: 'UPDATE_PREFERENCES', payload: { weightUnit: unit } });
  };

  const setDefaultRest = (seconds: number) => {
    dispatch({ type: 'UPDATE_PREFERENCES', payload: { defaultRestSeconds: seconds } });
  };

  const pickFromLibrary = async () => {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      Alert.alert(
        'Permission refusée',
        "Autorise l'accès à tes photos dans les réglages pour choisir une photo de profil."
      );
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.8,
    });
    if (!result.canceled && result.assets[0]?.uri) {
      dispatch({ type: 'UPDATE_PROFILE', payload: { avatarUri: result.assets[0].uri } });
    }
  };

  const pickFromCamera = async () => {
    const permission = await ImagePicker.requestCameraPermissionsAsync();
    if (!permission.granted) {
      Alert.alert(
        'Permission refusée',
        "Autorise l'accès à l'appareil photo dans les réglages pour prendre une photo."
      );
      return;
    }
    const result = await ImagePicker.launchCameraAsync({
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.8,
    });
    if (!result.canceled && result.assets[0]?.uri) {
      dispatch({ type: 'UPDATE_PROFILE', payload: { avatarUri: result.assets[0].uri } });
    }
  };

  const removeAvatar = () => {
    dispatch({ type: 'UPDATE_PROFILE', payload: { avatarUri: null } });
  };

  const handleAvatarPress = () => {
    if (Platform.OS === 'ios') {
      const options = profile.avatarUri
        ? ['Prendre une photo', 'Choisir dans la galerie', 'Supprimer la photo', 'Annuler']
        : ['Prendre une photo', 'Choisir dans la galerie', 'Annuler'];
      const cancelButtonIndex = options.length - 1;
      const destructiveButtonIndex = profile.avatarUri ? 2 : undefined;

      ActionSheetIOS.showActionSheetWithOptions(
        { options, cancelButtonIndex, destructiveButtonIndex },
        (index) => {
          if (index === 0) pickFromCamera();
          else if (index === 1) pickFromLibrary();
          else if (profile.avatarUri && index === 2) removeAvatar();
        }
      );
    } else {
      setAvatarModalVisible(true);
    }
  };

  const close = () => choose(undefined);
  const title =
    picker === 'unit'
      ? 'Unité de poids'
      : picker === 'rest'
        ? 'Repos par défaut'
        : picker === 'health'
          ? 'Apple Santé'
          : 'Réinitialiser les données ?';
  const options = picker === 'unit' ? ['kg', 'lb'] : REST_PRESETS.map((n) => n + ' s');
  const current = picker === 'unit' ? preferences.weightUnit : preferences.defaultRestSeconds + ' s';
  return (
    <>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={s.content}>
        <Title>Profil</Title>
        <View style={[s.row, { gap: 18 }]}>
          <Avatar profile={profile} size={80} onPress={handleAvatarPress} />
          <View style={s.fill}>
            <Text style={s.section}>{profile.displayName}</Text>
            <Text style={s.muted}>Depuis {formatMemberSince(profile.memberSince)}</Text>
            <Link
              icon="edit"
              label="Modifier le nom"
              onPress={() => {
                setNameDraft(profile.displayName);
                setNameModalVisible(true);
              }}
            />
          </View>
        </View>
        <View style={s.card}>
          <Text style={s.label}>Tonnage cumulé</Text>
          <Text style={[s.title, { color: c.accent }]}>
            {tonnage(globalStats.totalTonnage, preferences.weightUnit)}
          </Text>
          <Text style={s.body}>
            {count(globalStats.totalSessions, 'séance')} · {count(globalStats.totalSets, 'série')}
          </Text>
        </View>
        <Text style={s.section}>Préférences</Text>
        <View style={s.list}>
          <StrengthLevel />
          <View style={s.divider} />
          <Row
            icon="weight"
            title="Unité de poids"
            tail={<Text style={s.muted}>{preferences.weightUnit}</Text>}
            onPress={() => choose('unit')}
          />
          <View style={s.divider} />
          <Row
            icon="clock"
            title="Repos par défaut"
            tail={<Text style={s.muted}>{preferences.defaultRestSeconds} s</Text>}
            onPress={() => choose('rest')}
          />
        </View>
        <Text style={s.section}>Données</Text>
        <View style={s.list}>
          <Row
            icon="chart"
            title={exporting ? 'Préparation du classeur…' : 'Exporter vers Excel'}
            sub="Historique complet · 5 onglets · kg"
            onPress={exporting ? undefined : download}
          />
          <View style={s.divider} />
          <Row
            title="Apple Watch"
            icon="clock"
            sub={
              !watch
                ? 'Application iPhone et compagnon watchOS requis'
                : preferences.watchEnabled
                  ? 'Commandes activées · toucher pour désactiver'
                  : 'Activer la validation des séries et le repos sur la montre jumelée'
            }
            onPress={
              watch
                ? () =>
                    dispatch({
                      type: 'UPDATE_PREFERENCES',
                      payload: { watchEnabled: !preferences.watchEnabled },
                    })
                : undefined
            }
          />
          <View style={s.divider} />
          <Row
            title="Apple Santé"
            icon="heart"
            sub={
              !appleHealth
                ? Platform.OS === 'ios' ? 'Module HealthKit absent' : 'Application iPhone requise'
                : !healthSync.enabled
                  ? 'Non connecté'
                  : failed
                    ? count(failed, 'échec') + ' · Réessayer'
                    : pending
                      ? 'Envoi en cours…'
                      : 'Partage activé'
            }
            onPress={() => {
              setHealthMessage('');
              choose('health');
            }}
          />
          <View style={s.divider} />
          <Row
            icon="trash"
            title="Réinitialiser les données"
            color={c.red}
            onPress={() => choose('reset')}
          />
        </View>
      </ScrollView>
      <Sheet
        title="Modifier ton nom"
        visible={nameModalVisible}
        close={() => setNameModalVisible(false)}
      >
        <Field
          autoFocus
          placeholder="Ton nom"
          value={nameDraft}
          onChangeText={setNameDraft}
          onSubmitEditing={saveName}
        />
        <Button label="Enregistrer" disabled={!nameDraft.trim()} onPress={saveName} />
      </Sheet>
      <Sheet
        title="Photo de profil"
        visible={avatarModalVisible}
        close={() => setAvatarModalVisible(false)}
      >
        <Button
          label="Prendre une photo"
          variant="secondary"
          onPress={() => {
            setAvatarModalVisible(false);
            pickFromCamera();
          }}
        />
        <Button
          label="Choisir dans la galerie"
          variant="secondary"
          onPress={() => {
            setAvatarModalVisible(false);
            pickFromLibrary();
          }}
        />
        {!!profile.avatarUri && (
          <Button
            label="Supprimer la photo"
            variant="danger"
            onPress={() => {
              setAvatarModalVisible(false);
              removeAvatar();
            }}
          />
        )}
      </Sheet>
      <Sheet title={title} visible={!!picker} close={close}>
        {picker === 'reset' ? (
          <>
            <Text style={s.body}>
              Ton historique, tes programmes, tes préférences, tes mesures, tes photos de progression et
              ton journal des gênes seront définitivement supprimés. Ton profil sera conservé.
              {state.workoutStart ? ' La séance en cours sera également supprimée.' : ''}
            </Text>
            <Button
              label="Réinitialiser"
              variant="danger"
              onPress={() => {
                dispatch({ type: 'RESET_ALL_DATA' });
                close();
              }}
            />
            <Button label="Annuler" variant="secondary" onPress={close} />
          </>
        ) : picker === 'health' ? (
          <>
            <Text style={s.body}>
              Avec ton accord, PlusUltra envoie à Santé chaque nouvelle séance terminée comme un
              entraînement de musculation, du lancement à la fin, pauses et cardio compris.
            </Text>
            <Text style={s.muted}>
              Les séries, charges et notes restent dans PlusUltra. Aucune lecture des données Santé.
              Supprimer une séance ici ne la supprime pas de Santé.
            </Text>
            {!appleHealth ? (
              <Text style={s.action}>
                Cette fonction nécessite la version iPhone de PlusUltra compilée avec HealthKit. Elle est
                indisponible sur le web et dans Expo Go.
              </Text>
            ) : (
              <>
                {!!healthSync.lastSyncDate && (
                  <Text style={s.muted}>
                    Dernier envoi · {new Date(healthSync.lastSyncDate).toLocaleString('fr-FR')}
                  </Text>
                )}
                {!!failed && (
                  <Button
                    disabled={connecting}
                    label={'Réessayer · ' + count(failed, 'séance')}
                    onPress={() => connect(true)}
                  />
                )}
                {!!healthMessage && <Text style={[s.body, { color: c.red }]}>{healthMessage}</Text>}
                <Button
                  disabled={connecting}
                  label={
                    connecting
                      ? 'Autorisation…'
                      : healthSync.enabled
                        ? 'Désactiver le partage'
                        : 'Autoriser dans Santé'
                  }
                  variant={healthSync.enabled ? 'secondary' : 'primary'}
                  onPress={() =>
                    healthSync.enabled ? dispatch({ type: 'HEALTH_ENABLE', enabled: false }) : connect()
                  }
                />
              </>
            )}
          </>
        ) : (
          options.map((option, i) => (
            <Button
              key={option}
              label={option}
              variant={option === current ? 'primary' : 'secondary'}
              icon={option === current ? 'check' : undefined}
              onPress={() => {
                if (picker === 'unit') setWeightUnit(i ? 'lb' : 'kg');
                else setDefaultRest(REST_PRESETS[i]);
                close();
              }}
            />
          ))
        )}
      </Sheet>
    </>
  );
}
