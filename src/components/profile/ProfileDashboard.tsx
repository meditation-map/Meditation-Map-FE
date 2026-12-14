import { Image } from "expo-image";
import * as ImagePicker from "expo-image-picker";
import { router, type Href } from "expo-router";
import { useState } from "react";
import { ActivityIndicator, Alert, Pressable, StyleSheet, View } from "react-native";
import AppText from "@/components/ui/AppText";
import { memberSinceYear, profileDisplayName, profileInitial } from "@/components/profile/accountRules";
import ProfileEditModal from "@/components/profile/ProfileEditModal";
import { deleteMyAccount, uploadMyProfileImage, type MeProfile } from "@/services/profile/profileApi";
import { useAuthStore } from "@/stores/authStore";
import { useFavoritesStore } from "@/stores/favoritesStore";
import { toast } from "@/stores/toastStore";
import { colors, radii, shadow, spacing } from "@/theme";
import { useAccent } from "@/theme/accent";

const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

type Props = {
  profile: MeProfile | null;
  loading: boolean;
  /** 불러오기 실패 등 위쪽 안내 */
  message: { text: string; error?: boolean } | null;
  onProfileChange: (next: MeProfile) => void;
  onMessage: (m: { text: string; error?: boolean } | null) => void;
  onLogout: () => void;
  /** 회원 탈퇴(완전 삭제)를 마친 뒤 */
  onDeleted: () => void;
};

/** 로그인 상태의 마이 페이지 (웹 ProfilePage 대시보드 + Sidebar 메뉴) */
export default function ProfileDashboard({ profile, loading, message, onProfileChange, onMessage, onLogout, onDeleted }: Props) {
  const accent = useAccent();
  const sessionEmail = useAuthStore((s) => s.email);
  const favoriteCount = useFavoritesStore((s) => s.favorites.length);
  const [uploading, setUploading] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const confirmDelete = () => {
    Alert.alert(
      "회원 탈퇴",
      "계정과 프로필, 찜 목록, 프로필 사진, 전문가 프로필, 1:1 문의 내역이 모두 바로 삭제돼요. 되돌릴 수 없어요.",
      [
        { text: "취소", style: "cancel" },
        {
          text: "탈퇴하기",
          style: "destructive",
          onPress: () => {
            setDeleting(true);
            deleteMyAccount()
              .then(() => {
                useFavoritesStore.getState().replaceAll([]);
                onDeleted();
                toast.success("탈퇴가 완료됐어요. 그동안 이용해 주셔서 감사합니다.");
              })
              // 버튼이 화면 맨 아래라 위쪽 안내 대신 토스트로 바로 보여 준다
              .catch((e: unknown) => toast.error(e instanceof Error ? e.message : "탈퇴하지 못했어요."))
              .finally(() => setDeleting(false));
          },
        },
      ]
    );
  };
  const [editOpen, setEditOpen] = useState(false);

  const email = profile?.email ?? sessionEmail ?? "";
  const name = profileDisplayName(profile, sessionEmail);
  const initial = profileInitial(name);
  const memberSince = memberSinceYear(profile?.createdAt);

  const changePhoto = async () => {
    onMessage(null);
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.8,
      base64: true,
    });
    if (result.canceled) return;
    const asset = result.assets[0];
    if (!asset?.base64) {
      onMessage({ text: "사진을 읽지 못했어요. 다른 사진을 골라 주세요.", error: true });
      return;
    }
    if ((asset.fileSize ?? 0) > MAX_IMAGE_BYTES) {
      onMessage({ text: "사진은 5MB 이하로 선택해 주세요.", error: true });
      return;
    }
    setUploading(true);
    try {
      const next = await uploadMyProfileImage({ base64: asset.base64, mimeType: asset.mimeType ?? "image/jpeg" });
      onProfileChange(next);
      onMessage({ text: "프로필 사진을 바꿨어요." });
    } catch (e) {
      onMessage({
        text: e instanceof Error ? e.message : "사진을 바꾸지 못했어요. 잠시 후 다시 시도해 주세요.",
        error: true,
      });
    } finally {
      setUploading(false);
    }
  };

  const go = (href: Href) => router.push(href);

  return (
    <View style={styles.root}>
      <AppText variant="h3" style={styles.pageTitle}>
        마이 페이지
      </AppText>

      <View style={styles.hero}>
        <View style={styles.heroTop}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="프로필 사진 바꾸기"
            disabled={uploading || !profile}
            onPress={() => void changePhoto()}
            style={styles.avatarWrap}
          >
            {profile?.profileImageUrl ? (
              <Image source={{ uri: profile.profileImageUrl }} style={styles.avatar} contentFit="cover" accessibilityLabel={`${name} 프로필`} />
            ) : (
              <View style={[styles.avatar, styles.avatarFallback, { backgroundColor: accent.p50 }]}>
                <AppText variant="h3" color={accent.p600}>
                  {initial}
                </AppText>
              </View>
            )}
            <View style={[styles.cameraBadge, { backgroundColor: accent.p600 }]}>
              {uploading ? (
                <ActivityIndicator size="small" color={colors.white} />
              ) : (
                <AppText variant="caption" color={colors.white}>
                  ✦
                </AppText>
              )}
            </View>
          </Pressable>
          <View style={styles.identity}>
            <View style={styles.nameRow}>
              <AppText variant="title" numberOfLines={1} style={styles.shrink}>
                {name}님
              </AppText>
              <View style={[styles.memberBadge, { backgroundColor: accent.p50 }]}>
                <AppText variant="caption" color={accent.p600} style={{ fontWeight: "700" }}>
                  {profile?.role ?? "MEMBER"}
                </AppText>
              </View>
            </View>
            <AppText variant="caption" color={colors.text700} numberOfLines={1}>
              {email}
            </AppText>
            <AppText variant="caption" color={colors.mutedMauve}>
              {loading ? "프로필을 불러오는 중…" : "사진을 눌러 프로필을 꾸며보세요"}
            </AppText>
            <Pressable
              accessibilityRole="button"
              disabled={!profile}
              onPress={() => setEditOpen(true)}
              style={({ pressed }) => [styles.editBtn, { borderColor: accent.p200 }, (pressed || !profile) && { opacity: 0.6 }]}
            >
              <AppText variant="caption" color={accent.p600} style={{ fontWeight: "700" }}>
                프로필 수정
              </AppText>
            </Pressable>
          </View>
        </View>

        <View style={styles.stats}>
          <Stat value={String(favoriteCount)} label="저장한 장소" />
          <Stat value={String(memberSince)} label="함께한 해" />
          <Stat value="맑음" label="오늘의 마음" />
        </View>
      </View>

      {message ? (
        <AppText variant="caption" color={message.error ? colors.danger : accent.p600} style={styles.message}>
          {message.text}
        </AppText>
      ) : null}

      <Pressable accessibilityRole="button" onPress={() => go("/map")} style={({ pressed }) => [styles.journey, { backgroundColor: accent.p600 }, pressed && styles.pressed]}>
        <AppText variant="title" color={colors.white}>
          ◌
        </AppText>
        <View style={styles.flex}>
          <AppText variant="body1" color={colors.white} style={{ fontWeight: "700" }}>
            오늘, 잠시 쉬어갈 곳을 찾아볼까요?
          </AppText>
          <AppText variant="caption" color="rgba(255,255,255,0.85)">
            내 주변 명상 공간을 지도에서 둘러보세요
          </AppText>
        </View>
        <AppText variant="title" color={colors.white}>
          ›
        </AppText>
      </Pressable>

      <Section title="나의 명상">
        <View style={styles.quickGrid}>
          <QuickCard icon="♡" title="저장한 장소" desc={`${favoriteCount}곳의 쉼터를 모았어요`} onPress={() => go("/favorites")} />
          <QuickCard icon="⌁" title="명상 둘러보기" desc="새로운 프로그램을 만나보세요" onPress={() => go("/")} />
        </View>
      </Section>

      <Section title="전문가 활동">
        <View style={[styles.settingsCard, { borderColor: accent.p100 }]}>
          <SettingsRow
            icon="✦"
            label={profile?.expertProfileId ? "전문가 프로필 수정" : "명상 전문가로 전환"}
            onPress={() => go("/expert-profile")}
          />
          {profile?.expertProfileId ? (
            <SettingsRow
              icon="◎"
              label="내 전문가 페이지 보기"
              onPress={() => go({ pathname: "/expert/[expertId]", params: { expertId: profile.expertProfileId! } })}
            />
          ) : null}
        </View>
      </Section>

      <Section title="서비스">
        <View style={[styles.settingsCard, { borderColor: accent.p100 }]}>
          <SettingsRow icon="♢" label="공지사항" onPress={() => go("/notice")} />
          <SettingsRow icon="?" label="1:1 문의" onPress={() => go("/inquiry")} />
          <SettingsRow icon="i" label="서비스 안내" onPress={() => go("/service-info")} />
        </View>
      </Section>

      <Pressable accessibilityRole="button" onPress={onLogout} hitSlop={8} style={styles.logout}>
        <AppText variant="caption" color={colors.text700} style={styles.underline}>
          로그아웃
        </AppText>
      </Pressable>

      <Pressable
        accessibilityRole="button"
        accessibilityLabel="회원 탈퇴"
        accessibilityState={{ busy: deleting, disabled: deleting }}
        disabled={deleting}
        onPress={confirmDelete}
        hitSlop={8}
        style={styles.withdraw}
      >
        <AppText variant="caption" color={colors.mutedMauve} style={styles.underline}>
          {deleting ? "탈퇴 처리 중…" : "회원 탈퇴"}
        </AppText>
      </Pressable>

      {profile ? (
        <ProfileEditModal open={editOpen} profile={profile} onClose={() => setEditOpen(false)} onSaved={onProfileChange} />
      ) : null}
    </View>
  );
}

function Stat({ value, label }: { value: string; label: string }) {
  const accent = useAccent();
  return (
    <View style={styles.stat}>
      <AppText variant="title" color={accent.p600}>
        {value}
      </AppText>
      <AppText variant="caption" color={colors.text700}>
        {label}
      </AppText>
    </View>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <View style={styles.section}>
      <AppText variant="body1" style={{ fontWeight: "700" }}>
        {title}
      </AppText>
      {children}
    </View>
  );
}

function QuickCard({ icon, title, desc, onPress }: { icon: string; title: string; desc: string; onPress: () => void }) {
  const accent = useAccent();
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={({ pressed }) => [styles.quickCard, { borderColor: accent.p100 }, pressed && styles.pressed]}>
      <AppText variant="title" color={accent.p600}>
        {icon}
      </AppText>
      <AppText variant="body2" style={{ fontWeight: "700" }}>
        {title}
      </AppText>
      <AppText variant="caption" color={colors.text700}>
        {desc}
      </AppText>
    </Pressable>
  );
}

function SettingsRow({ icon, label, onPress }: { icon: string; label: string; onPress: () => void }) {
  const accent = useAccent();
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={({ pressed }) => [styles.settingsRow, pressed && { backgroundColor: accent.p50 }]}>
      <View style={[styles.settingsIcon, { backgroundColor: accent.p50 }]}>
        <AppText variant="body2" color={accent.p600}>
          {icon}
        </AppText>
      </View>
      <AppText variant="body1" style={styles.flex}>
        {label}
      </AppText>
      <AppText variant="title" color={colors.mutedMauve}>
        ›
      </AppText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  root: { gap: spacing.lg, paddingTop: spacing.md },
  pageTitle: { marginBottom: spacing.xs },
  hero: { backgroundColor: colors.white, borderRadius: radii.lg, padding: spacing.lg, gap: spacing.lg, ...shadow.soft },
  heroTop: { flexDirection: "row", gap: spacing.lg, alignItems: "center" },
  avatarWrap: { width: 84, height: 84 },
  avatar: { width: 84, height: 84, borderRadius: 42 },
  avatarFallback: { alignItems: "center", justifyContent: "center" },
  cameraBadge: {
    position: "absolute",
    right: -2,
    bottom: -2,
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 2,
    borderColor: colors.white,
  },
  identity: { flex: 1, gap: 4 },
  nameRow: { flexDirection: "row", alignItems: "center", gap: spacing.sm },
  shrink: { flexShrink: 1 },
  memberBadge: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: radii.pill },
  editBtn: {
    alignSelf: "flex-start",
    marginTop: 4,
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: radii.pill,
    borderWidth: 1,
  },
  stats: { flexDirection: "row", borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.hairline, paddingTop: spacing.md },
  stat: { flex: 1, alignItems: "center", gap: 2 },
  message: { textAlign: "center" },
  journey: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    padding: spacing.lg,
    borderRadius: radii.lg,
  },
  pressed: { opacity: 0.85 },
  flex: { flex: 1 },
  section: { gap: spacing.sm },
  quickGrid: { flexDirection: "row", gap: spacing.md },
  quickCard: { flex: 1, gap: 4, padding: spacing.lg, borderRadius: radii.lg, backgroundColor: colors.white, borderWidth: 1 },
  settingsCard: { borderRadius: radii.lg, backgroundColor: colors.white, borderWidth: 1, overflow: "hidden" },
  settingsRow: { flexDirection: "row", alignItems: "center", gap: spacing.md, paddingVertical: 14, paddingHorizontal: spacing.lg },
  settingsIcon: { width: 28, height: 28, borderRadius: 14, alignItems: "center", justifyContent: "center" },
  logout: { alignSelf: "center", marginTop: spacing.md, padding: spacing.sm },
  withdraw: { alignSelf: "center", padding: spacing.sm },
  underline: { textDecorationLine: "underline" },
});
