import { StatusScreen } from '../components/StatusScreen';
import { router } from 'expo-router';
import { useState } from 'react';
import { Image, KeyboardAvoidingView, Platform, ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Button } from '../components/Button';
import { FieldLabel, TextField } from '../components/FormRow';
import { ScreenHeader } from '../components/ScreenHeader';
import { Text } from '../components/Text';
import { useFinance } from '../data/FinanceProvider';
import { useI18n } from '../i18n';
import { mascots } from '../theme/mascots';
import { colors, radius, spacing } from '../theme/tokens';

/**
 * Edit Profile — reference: latest/profile-screens.png "Edit Profile". Name and bio only:
 * there is no account (no username) and Pink is the only theme so far (see DECISIONS.md).
 */
export default function EditProfile() {
  const { state, retry } = useFinance();
  const { s } = useI18n();
  if (state.status !== 'ready') return <StatusScreen title={s.screens.editProfile} status={state.status} onRetry={retry} />;
  return <Form name={state.data.userName} bio={state.data.bio ?? ''} />;
}

function Form({ name: initialName, bio: initialBio }: { name: string; bio: string }) {
  const { s } = useI18n();
  const { updateProfile } = useFinance();
  const [name, setName] = useState(initialName);
  const [bio, setBio] = useState(initialBio);
  const [error, setError] = useState<string>();
  const save = () => {
    if (!name.trim()) return setError(s.editProfile.nameRequired);
    updateProfile({ userName: name.trim(), bio: bio.trim() || undefined });
    router.back();
  };
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }} edges={['top', 'bottom']}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={{ paddingHorizontal: spacing.lg, paddingTop: spacing.sm }}>
          <ScreenHeader title={s.screens.editProfile} />
        </View>
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingHorizontal: spacing.lg, paddingBottom: spacing.lg, gap: spacing.sm }}>
          <Image source={mascots.avatar} accessible={false} style={{ width: 104, height: 104, borderRadius: radius.pill, borderWidth: 3, borderColor: colors.surfaceBorder, alignSelf: 'center', marginBottom: spacing.sm }} />
          <FieldLabel>{s.editProfile.name}</FieldLabel>
          <TextField label={s.editProfile.name} value={name} onChange={(v) => { setName(v); setError(undefined); }} placeholder={s.editProfile.name} maxLength={40} error={!!error} />
          {error ? <Text variant="caption" accessibilityRole="alert" style={{ color: colors.error }}>{error}</Text> : null}
          <FieldLabel hint={s.common.optional}>{s.editProfile.bio}</FieldLabel>
          <TextField label={s.editProfile.bio} value={bio} onChange={setBio} placeholder={s.editProfile.bioPlaceholder} maxLength={80} />
        </ScrollView>
        <View style={{ paddingHorizontal: spacing.lg, paddingTop: spacing.sm, paddingBottom: spacing.md }}>
          <Button label={s.editProfile.save} onPress={save} />
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
