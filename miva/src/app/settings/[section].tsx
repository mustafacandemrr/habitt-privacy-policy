import { useLocalSearchParams } from 'expo-router';
import { PendingScreen } from '../../components/PendingScreen';
import { useI18n } from '../../i18n';

const titles = { account: 'account', plan: 'plan', preferences: 'preferences', data: 'dataBackup', security: 'security', help: 'help' } as const;

/** Profile sub-screens (profile-screens.png, settings-suite.png) come in the "Profile and settings" group. */
export default function Screen() {
  const { section } = useLocalSearchParams<{ section: keyof typeof titles }>();
  const { s } = useI18n();
  return <PendingScreen title={s.profile[titles[section] ?? 'preferences']} showBack />;
}
