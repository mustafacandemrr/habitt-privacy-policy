import { useEffect } from 'react';
import { useFinance } from '../data/FinanceProvider';
import { useI18n } from '../i18n';
import { pushSignature, pushSupported, syncPush } from './push';

/** Keeps the phone's scheduled reminders in step with the data (renders nothing). */
export function PushSync() {
  const { state } = useFinance();
  const { s, lang, locale } = useI18n();
  const data = state.status === 'ready' ? state.data : null;
  const sig = data ? pushSignature(data, lang) : '';
  useEffect(() => {
    if (!pushSupported || !data) return;
    syncPush(data, s, locale);
    // Only re-schedule when the signature changes, not on every edit.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sig]);
  return null;
}
