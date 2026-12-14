import { Redirect, router, Stack } from "expo-router";
import { useEffect, useState } from "react";
import { ActivityIndicator, Pressable, StyleSheet, TextInput, View } from "react-native";
import AppText from "@/components/ui/AppText";
import Button from "@/components/ui/Button";
import Chip from "@/components/ui/Chip";
import Screen from "@/components/ui/Screen";
import { mergeOptions, toggleValue } from "@/components/profile/accountRules";
import CredentialListField from "@/components/profile/CredentialListField";
import {
  addCustomClassType,
  formatOpeningDateInput,
  isExpertDraftValid,
  isOpeningDateValid,
  mergeExpertDraft,
  sanitizeBusinessNumber,
} from "@/components/profile/expertDraft";
import FormField from "@/components/profile/FormField";
import RegionPicker from "@/components/profile/RegionPicker";
import {
  fetchMyExpertProfile,
  fetchMyProfile,
  updateMyExpertProfile,
  type ExpertProfileDraft,
  type MeProfile,
} from "@/services/profile/profileApi";
import { useAuthStore } from "@/stores/authStore";
import { useCatalogStore } from "@/stores/catalogStore";
import { toast } from "@/stores/toastStore";
import { colors, radii, shadow, spacing, typography } from "@/theme";
import { useAccent } from "@/theme/accent";

type Loaded = { profile: MeProfile; draft: ExpertProfileDraft } | { error: string };

/** 전문가 프로필 작성·수정 (웹 ExpertProfileEditorPage, 웹 경로 /profile/expert). 로그인이 필요하다. */
export default function ExpertProfileEditorScreen() {
  const accent = useAccent();
  const accessToken = useAuthStore((s) => s.accessToken);
  const [loaded, setLoaded] = useState<Loaded | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    if (!accessToken) return;
    let cancelled = false;
    void Promise.all([fetchMyProfile(), fetchMyExpertProfile()])
      .then(([me, expert]) => {
        if (!cancelled) setLoaded({ profile: me, draft: mergeExpertDraft(me, expert) });
      })
      .catch((e: unknown) => {
        if (!cancelled) setLoaded({ error: e instanceof Error ? e.message : "정보를 불러오지 못했어요." });
      });
    return () => {
      cancelled = true;
    };
  }, [accessToken, reloadKey]);

  if (!accessToken) return <Redirect href="/profile" />;

  if (!loaded || "error" in loaded) {
    return (
      <Screen edges={["left", "right"]}>
        <View style={styles.state}>
          {!loaded ? (
            <>
              <ActivityIndicator color={accent.p600} />
              <AppText variant="body1" color={colors.text700}>
                전문가 정보를 불러오는 중…
              </AppText>
            </>
          ) : (
            <>
              <AppText variant="body1" color={colors.text700} style={styles.centerText}>
                {loaded.error}
              </AppText>
              <Button
                title="다시 시도"
                variant="secondary"
                onPress={() => {
                  setLoaded(null);
                  setReloadKey((k) => k + 1);
                }}
              />
            </>
          )}
        </View>
      </Screen>
    );
  }

  return <EditorForm profile={loaded.profile} initialDraft={loaded.draft} />;
}

function EditorForm({ profile, initialDraft }: { profile: MeProfile; initialDraft: ExpertProfileDraft }) {
  const accent = useAccent();
  const [draft, setDraft] = useState(initialDraft);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ text: string; error?: boolean } | null>(null);
  const [customClassType, setCustomClassType] = useState("");
  const managedInterests = useCatalogStore((s) => s.interests);
  const isConversion = !profile.expertProfileId;

  // 관리자 목록 + 예전에 직접 넣어 둔 주제 (관리자가 내려도 선택값이 사라지지 않게)
  const classTypeOptions = mergeOptions(
    managedInterests.map((i) => i.name),
    draft.classTypes
  );
  const patch = (p: Partial<ExpertProfileDraft>) => setDraft((d) => ({ ...d, ...p }));
  const dateInvalid = !isOpeningDateValid(draft.businessOpeningDate);
  const valid = isExpertDraftValid(draft) && !dateInvalid;

  const save = () => {
    setBusy(true);
    setMessage(null);
    void updateMyExpertProfile(draft)
      .then(() => {
        toast.success(isConversion ? "전문가로 전환이 성공했습니다!" : "전문가 정보를 저장했습니다.");
        setMessage({ text: isConversion ? "명상 전문가로 전환됐어요." : "전문가 프로필을 저장했어요." });
        // 안내를 볼 시간을 주고 마이 페이지로 돌아간다
        setTimeout(() => {
          if (router.canGoBack()) router.back();
          else router.replace("/profile");
        }, isConversion ? 1500 : 700);
      })
      .catch((e: unknown) => {
        const text = e instanceof Error ? e.message : "저장하지 못했어요.";
        setMessage({ text, error: true });
        toast.error(text);
      })
      .finally(() => setBusy(false));
  };

  const addCustom = () => {
    patch({ classTypes: addCustomClassType(draft.classTypes, customClassType) });
    setCustomClassType("");
  };

  return (
    <Screen edges={["left", "right"]}>
      <Stack.Screen options={{ title: isConversion ? "명상 전문가로 전환" : "전문가 프로필 수정" }} />
      <View style={styles.root}>
        <AppText variant="body2" color={colors.text700}>
          작성한 내용은 명상 전문가 목록과 상세 페이지에 공개됩니다.
        </AppText>

        <Card title="공개 설정" desc="내 전문가 프로필을 명상 전문가 목록·상세에 공개할지 선택하세요. 숨김으로 두면 다른 사용자에게 표시되지 않습니다.">
          <ChoiceRow
            options={[
              { label: "공개 (노출)", selected: !draft.hidden, onPress: () => patch({ hidden: false }) },
              { label: "숨김", selected: draft.hidden, onPress: () => patch({ hidden: true }) },
            ]}
          />
        </Card>

        <Card title="기본 정보" desc="전문가 페이지에 표시될 활동명과 소개를 작성해 주세요.">
          <FormField label="활동명" value={draft.name} maxLength={80} onChangeText={(name) => patch({ name })} autoCapitalize="sentences" />
          <FormField
            label="자기소개"
            hint="마크다운 문법(# 제목, - 목록, **굵게**)을 쓰면 상세 페이지에 모양이 반영됩니다."
            value={draft.intro}
            onChangeText={(intro) => patch({ intro })}
            placeholder="명상을 시작하게 된 계기와 수업 철학을 소개해 주세요."
            multiline
            minHeight={180}
            autoCapitalize="sentences"
          />
        </Card>

        <Card title="이력과 전문 분야" desc="항목마다 제목과 내용을 나눠 적고, 더 있으면 아래 버튼으로 줄을 추가해 주세요.">
          <Field label="학위">
            <CredentialListField
              initialValue={initialDraft.degrees}
              onChange={(degrees) => patch({ degrees })}
              titlePlaceholder="○○대학교 상담심리학과"
              detailPlaceholder="명상심리 전공 · 석사"
              addLabel="학위 추가"
            />
          </Field>
          <Field label="자격증·이수 교육과정">
            <CredentialListField
              initialValue={initialDraft.certificates}
              onChange={(certificates) => patch({ certificates })}
              titlePlaceholder="명상지도사 1급"
              detailPlaceholder="한국명상학회 · 2024"
              addLabel="자격증·과정 추가"
            />
          </Field>
          <Field label="경력">
            <CredentialListField
              initialValue={initialDraft.careers}
              onChange={(careers) => patch({ careers })}
              titlePlaceholder="○○명상센터"
              detailPlaceholder="수석 지도자 · 2020~2024"
              addLabel="경력 추가"
            />
          </Field>
          <Field label="관심사" hint="가르치는 주제를 고르세요. 목록에 없으면 아래에 직접 적어 추가할 수 있습니다.">
            <View style={styles.chips}>
              {classTypeOptions.map((item) => (
                <Chip
                  key={item}
                  label={item}
                  selected={draft.classTypes.includes(item)}
                  onPress={() => patch({ classTypes: toggleValue(draft.classTypes, item) })}
                />
              ))}
            </View>
            <View style={styles.customRow}>
              <TextInput
                value={customClassType}
                maxLength={30}
                placeholder="예: 차명상"
                placeholderTextColor={colors.mutedMauve}
                accessibilityLabel="직접 추가할 관심사"
                onChangeText={setCustomClassType}
                onSubmitEditing={addCustom}
                returnKeyType="done"
                style={[styles.customInput, { borderColor: accent.p200 }]}
              />
              <Button title="추가" variant="secondary" onPress={addCustom} />
            </View>
          </Field>
        </Card>

        <Card title="주 활동 지역" desc="활동 가능한 지역을 여러 곳 선택할 수 있습니다.">
          <AppText variant="body2" style={{ fontWeight: "700" }}>
            {draft.regionIds.length}개 지역 선택됨
          </AppText>
          <RegionPicker
            selectedIds={draft.regionIds}
            onToggle={(id) => patch({ regionIds: toggleValue(draft.regionIds, id) })}
            hint="선택된 지역을 다시 누르면 해제됩니다."
          />
        </Card>

        <Card title="센터 정보" desc="본인 소유 센터가 있다면 인증 정보를 함께 입력해 주세요.">
          <ChoiceRow
            options={[
              { label: "센터 없음", selected: !draft.hasCenter, onPress: () => patch({ hasCenter: false }) },
              { label: "센터 있음", selected: draft.hasCenter, onPress: () => patch({ hasCenter: true }) },
            ]}
          />
          {draft.hasCenter ? (
            <>
              <FormField label="센터명" value={draft.centerName} onChangeText={(centerName) => patch({ centerName })} autoCapitalize="sentences" />
              <FormField
                label="센터 위치"
                value={draft.centerAddress}
                onChangeText={(centerAddress) => patch({ centerAddress })}
                autoCapitalize="sentences"
              />
              <FormField
                label="사업자등록번호"
                keyboardType="number-pad"
                value={draft.businessRegistrationNumber}
                onChangeText={(t) => patch({ businessRegistrationNumber: sanitizeBusinessNumber(t) })}
              />
              <FormField
                label="개업일자"
                keyboardType="number-pad"
                placeholder="YYYY-MM-DD"
                value={draft.businessOpeningDate}
                onChangeText={(t) => patch({ businessOpeningDate: formatOpeningDateInput(t) })}
                error={dateInvalid ? "날짜를 YYYY-MM-DD 형식으로 입력해 주세요." : null}
              />
            </>
          ) : null}
        </Card>

        <View style={styles.footer}>
          <Button
            title={busy ? "저장 중…" : isConversion ? "명상 전문가로 전환" : "전문가 정보 저장"}
            size="lg"
            loading={busy}
            disabled={!valid}
            onPress={save}
          />
          {message ? (
            <AppText variant="caption" color={message.error ? colors.danger : accent.p600} style={styles.centerText}>
              {message.text}
            </AppText>
          ) : null}
        </View>
      </View>
    </Screen>
  );
}

function Card({ title, desc, children }: { title: string; desc: string; children: React.ReactNode }) {
  return (
    <View style={styles.card}>
      <AppText variant="title">{title}</AppText>
      <AppText variant="body2" color={colors.text700}>
        {desc}
      </AppText>
      {children}
    </View>
  );
}

function Field({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <View style={styles.field}>
      <AppText variant="body2" style={{ fontWeight: "700" }}>
        {label}
      </AppText>
      {hint ? (
        <AppText variant="caption" color={colors.text700}>
          {hint}
        </AppText>
      ) : null}
      {children}
    </View>
  );
}

function ChoiceRow({ options }: { options: { label: string; selected: boolean; onPress: () => void }[] }) {
  const accent = useAccent();
  return (
    <View style={styles.choiceRow}>
      {options.map((o) => (
        <Pressable
          key={o.label}
          accessibilityRole="radio"
          accessibilityState={{ selected: o.selected }}
          onPress={o.onPress}
          style={[styles.choice, { borderColor: accent.p200 }, o.selected && { backgroundColor: accent.p600, borderColor: accent.p600 }]}
        >
          <AppText variant="buttonMd" color={o.selected ? colors.white : accent.p600}>
            {o.label}
          </AppText>
        </Pressable>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  state: { flex: 1, alignItems: "center", justifyContent: "center", gap: spacing.md, paddingVertical: spacing.xxl },
  centerText: { textAlign: "center" },
  root: { gap: spacing.lg, paddingTop: spacing.md },
  card: { gap: spacing.md, padding: spacing.lg, borderRadius: radii.lg, backgroundColor: colors.white, ...shadow.soft },
  field: { gap: spacing.sm },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm },
  customRow: { flexDirection: "row", gap: spacing.sm, alignItems: "center" },
  customInput: {
    ...typography.body1,
    flex: 1,
    color: colors.text900,
    minHeight: 44,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderRadius: radii.md,
    backgroundColor: colors.white,
  },
  choiceRow: { flexDirection: "row", gap: spacing.sm },
  choice: {
    flex: 1,
    alignItems: "center",
    paddingVertical: 12,
    borderRadius: radii.md,
    borderWidth: 1,
    backgroundColor: colors.white,
  },
  footer: { gap: spacing.sm, paddingTop: spacing.sm },
});
