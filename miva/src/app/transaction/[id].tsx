import { PendingScreen } from '../../components/PendingScreen';
import { useI18n } from '../../i18n';

export default function Screen() {
  const { s } = useI18n();
  return <PendingScreen title={s.screens.transaction} showBack />;
}
