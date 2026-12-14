import { useState } from "react";
import { Modal, Pressable, ScrollView, StyleSheet, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import AppText from "@/components/ui/AppText";
import Button from "@/components/ui/Button";
import Chip from "@/components/ui/Chip";
import { mergeOptions, toggleValue } from "@/components/profile/accountRules";
import FormField from "@/components/profile/FormField";
import RegionPicker from "@/components/profile/RegionPicker";
import { updateMyProfile, type MeProfile } from "@/services/profile/profileApi";
import { useCatalogStore } from "@/stores/catalogStore";
import { colors, spacing } from "@/theme";

type Props = {
  open: boolean;
  profile: MeProfile;
  onClose: () => void;
  onSaved: (profile: MeProfile) => void;
};

/** 프로필 수정 시트 (웹 ProfileEditModal 대응). 열릴 때마다 프로필 값으로 새로 채운다. */
export default function ProfileEditModal({ open, profile, onClose, onSaved }: Props) {
  return (
    <Modal visible={open} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      {open ? <EditForm profile={profile} onClose={onClose} onSaved={onSaved} /> : null}
    </Modal>
  );
}

function EditForm({ profile, onClose, onSaved }: Omit<Props, "open">) {
  const [displayName, setDisplayName] = useState(profile.displayName || profile.username.split("@")[0] || "");
  const [regionIds, setRegionIds] = useState<string[]>(profile.regionIds ?? []);
  const [interests, setInterests] = useState<string[]>(profile.interests ?? []);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const managedInterests = useCatalogStore((s) => s.interests);
  const interestOptions = mergeOptions(
    managedInterests.map((i) => i.name),
    interests
  );

  const save = () => {
    setBusy(true);
    setError(null);
    void updateMyProfile({ displayName: displayName.trim(), regionIds, interests })
      .then((next) => {
        onSaved(next);
        onClose();
      })
      .catch((e: unknown) => setError(e instanceof Error ? e.message : "저장하지 못했어요."))
      .finally(() => setBusy(false));
  };

  return (
    <SafeAreaView style={styles.root} edges={["top", "bottom"]}>
      <View style={styles.header}>
        <AppText variant="title">프로필 수정</AppText>
        <Pressable accessibilityRole="button" accessibilityLabel="닫기" hitSlop={10} onPress={onClose}>
          <AppText variant="title" color={colors.text700}>
            ×
          </AppText>
        </Pressable>
      </View>
      <ScrollView contentContainerStyle={styles.body} keyboardShouldPersistTaps="handled">
        <FormField
          label="이름"
          value={displayName}
          maxLength={80}
          onChangeText={setDisplayName}
          placeholder="화면에 표시할 이름"
          autoCapitalize="sentences"
        />
        <View style={styles.field}>
          <AppText variant="body2" style={styles.label}>
            주 활동 지역
          </AppText>
          <RegionPicker
            selectedIds={regionIds}
            onToggle={(id) => setRegionIds((v) => toggleValue(v, id))}
            hint="활동 지역을 선택해 주세요. 선택된 지역을 다시 누르면 해제됩니다."
          />
        </View>
        <View style={styles.field}>
          <AppText variant="body2" style={styles.label}>
            관심사
          </AppText>
          <View style={styles.chips}>
            {interestOptions.map((interest) => (
              <Chip
                key={interest}
                label={interest}
                selected={interests.includes(interest)}
                onPress={() => setInterests((v) => toggleValue(v, interest))}
              />
            ))}
          </View>
        </View>
        {error ? (
          <AppText variant="caption" color={colors.danger}>
            {error}
          </AppText>
        ) : null}
      </ScrollView>
      <View style={styles.footer}>
        <Button
          title={busy ? "저장 중…" : "저장하기"}
          size="lg"
          loading={busy}
          disabled={!displayName.trim()}
          onPress={save}
        />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.warmCream },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
  },
  body: { paddingHorizontal: spacing.lg, paddingBottom: spacing.xl, gap: spacing.xl },
  field: { gap: spacing.sm },
  label: { fontWeight: "700" },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm },
  footer: { paddingHorizontal: spacing.lg, paddingVertical: spacing.md },
});
