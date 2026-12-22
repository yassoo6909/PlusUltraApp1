import ProgressScreen from '../screens/ProgressScreen';
import React from 'react';
import { KeyboardAvoidingView, Platform, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { useAppContext } from '../context/AppContext';
import { c, s } from '../theme/colors';
import DashboardScreen from '../screens/DashboardScreen';
import CheckInScreen from '../screens/CheckInScreen';
import WorkoutScreen from '../screens/WorkoutScreen';
import ProgramsScreen from '../screens/ProgramsScreen';
import ProgramBuilderScreen from '../screens/ProgramBuilderScreen';
import HistoryScreen, { SummaryScreen } from '../screens/HistoryScreen';
import ProfileScreen from '../screens/ProfileScreen';
import TabBar, { TabKey } from '../components/TabBar';
import { Reveal } from '../components/UI';

const screens: Record<string, React.ComponentType> = {
  progress: ProgressScreen,
  dashboard: DashboardScreen,
  checkin: CheckInScreen,
  workout: WorkoutScreen,
  programs: ProgramsScreen,
  'program-builder': ProgramBuilderScreen,
  history: HistoryScreen,
  summary: SummaryScreen,
  profile: ProfileScreen,
};

export default function AppNavigator() {
  const { state, dispatch, storageWarning } = useAppContext();
  const root = ['dashboard', 'programs', 'history', 'profile'].includes(state.screen);
  const Screen = screens[state.screen] ?? DashboardScreen;
  return (
    <SafeAreaView style={[s.fill, { backgroundColor: c.bg }]}>
      <StatusBar style="light" />
      {state.isHydrated && (
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={s.fill}>
          <View style={{ flex: 1, width: '100%', maxWidth: 540, alignSelf: 'center' }}>
            {!!storageWarning && (
              <Text accessibilityRole="alert" style={[s.muted, { color: c.red, padding: 12 }]}>
                {storageWarning}
              </Text>
            )}
            <Reveal key={state.screen} detail={!root}>
              <Screen />
            </Reveal>
            {root && (
              <TabBar
                activeTab={state.screen as TabKey}
                onChange={(tab) => dispatch({ type: 'NAVIGATE', payload: tab })}
              />
            )}
          </View>
        </KeyboardAvoidingView>
      )}
    </SafeAreaView>
  );
}
