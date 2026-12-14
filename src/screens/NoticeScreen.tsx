import { useEffect, useState } from "react";
import { ActivityIndicator, Pressable, StyleSheet, TextInput, View } from "react-native";
import AppText from "@/components/ui/AppText";
import Button from "@/components/ui/Button";
import Screen from "@/components/ui/Screen";
import {
  filterNotices,
  paginateNotices,
  patchNotice,
  shouldLoadDetail,
  type NoticeListRow,
} from "@/components/profile/noticeList";
import { isSupabaseConfigured } from "@/lib/supabase";
import { fetchNoticeById, fetchNotices } from "@/services/meditation/repositories/catalogRepository";
import { NOT_CONFIGURED_MESSAGE } from "@/stores/catalogStore";
import { colors, radii, spacing, typography } from "@/theme";
import { useAccent } from "@/theme/accent";

type Loaded = { rows: NoticeListRow[]; error: string | null };

/**
 * 공지사항 (웹 NoticePage). 목록은 요약만 받고, 펼칠 때 본문을 받는다.
 * 웹의 음성 읽기(TTS)는 앱에 음성 모듈이 없어 옮기지 않았다.
 */
export default function NoticeScreen() {
  const accent = useAccent();
  const [loaded, setLoaded] = useState<Loaded | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [query, setQuery] = useState("");
  const [openId, setOpenId] = useState<string | null>(null);
  const [page, setPage] = useState(1);

  useEffect(() => {
    if (!isSupabaseConfigured) return;
    let cancelled = false;
    void fetchNotices()
      .then((list) => {
        if (!cancelled) setLoaded({ rows: list, error: null });
      })
      .catch(() => {
        if (!cancelled) setLoaded({ rows: [], error: "공지를 불러오지 못했어요. 잠시 후 다시 시도해 주세요." });
      });
    return () => {
      cancelled = true;
    };
  }, [reloadKey]);

  const rows = loaded?.rows ?? [];
  const loading = isSupabaseConfigured && loaded === null;
  const error = !isSupabaseConfigured ? NOT_CONFIGURED_MESSAGE : loaded?.error ?? null;

  // 웹과 같이 입력하는 대로 걸러지고, 검색 버튼은 1페이지로 돌린다
  const filtered = filterNotices(rows, query);
  const view = paginateNotices(filtered, page);

  const setRows = (update: (prev: NoticeListRow[]) => NoticeListRow[]) =>
    setLoaded((prev) => (prev ? { ...prev, rows: update(prev.rows) } : prev));

  const loadDetail = async (row: NoticeListRow) => {
    if (!shouldLoadDetail(row)) return;
    setRows((prev) => patchNotice(prev, row.id, { detailLoading: true }));
    try {
      const full = await fetchNoticeById(row.id);
      setRows((prev) => patchNotice(prev, row.id, { details: full?.details, detailLoading: false }));
    } catch {
      setRows((prev) => patchNotice(prev, row.id, { detailLoading: false }));
    }
  };

  const toggle = (row: NoticeListRow) => {
    if (openId === row.id) {
      setOpenId(null);
      return;
    }
    setOpenId(row.id);
    void loadDetail(row);
  };

  const search = () => setPage(1);

  return (
    <Screen
      edges={["left", "right"]}
      onRefresh={
        isSupabaseConfigured
          ? () => {
              setLoaded(null);
              setOpenId(null);
              setReloadKey((k) => k + 1);
            }
          : undefined
      }
    >
      <View style={styles.root}>
        <AppText variant="body2" color={colors.text700}>
          bium 에서 전하는 소식을 확인하세요.
        </AppText>

        {loading ? (
          <View style={styles.state}>
            <ActivityIndicator color={accent.p600} />
            <AppText variant="body2" color={colors.text700}>
              불러오는 중…
            </AppText>
          </View>
        ) : null}
        {!loading && error ? (
          <View style={styles.state}>
            <AppText variant="body2" color={colors.text700} style={styles.centerText}>
              {error}
            </AppText>
          </View>
        ) : null}
        {!loading && !error && rows.length === 0 ? (
          <View style={styles.state}>
            <AppText variant="body2" color={colors.text700}>
              등록된 공지가 없습니다.
            </AppText>
          </View>
        ) : null}

        {!loading && rows.length > 0 ? (
          <>
            <View style={styles.searchRow}>
              <TextInput
                value={query}
                onChangeText={setQuery}
                onSubmitEditing={search}
                placeholder="검색어를 입력해주세요."
                placeholderTextColor={colors.mutedMauve}
                accessibilityLabel="공지사항 검색"
                returnKeyType="search"
                style={[styles.searchInput, { borderColor: accent.p200 }]}
              />
              <Button title="검색" onPress={search} />
            </View>

            <View style={styles.list}>
              {view.items.length === 0 ? (
                <AppText variant="body2" color={colors.text700} style={styles.centerText}>
                  검색 결과가 없습니다.
                </AppText>
              ) : null}
              {view.items.map((notice) => {
                const isOpen = openId === notice.id;
                return (
                  <Pressable
                    key={notice.id}
                    accessibilityRole="button"
                    accessibilityState={{ expanded: isOpen }}
                    onPress={() => toggle(notice)}
                    style={[styles.row, { borderColor: isOpen ? accent.p300 : accent.p100 }]}
                  >
                    <View style={styles.rowTop}>
                      <View style={[styles.category, { backgroundColor: accent.p50 }]}>
                        <AppText variant="caption" color={accent.p600} style={{ fontWeight: "700" }}>
                          {notice.category}
                        </AppText>
                      </View>
                      <AppText variant="body1" style={styles.rowTitle} numberOfLines={isOpen ? undefined : 2}>
                        {notice.title}
                      </AppText>
                      <AppText variant="caption" color={colors.text700}>
                        {notice.date}
                      </AppText>
                    </View>
                    {isOpen ? (
                      <View style={styles.details}>
                        <AppText variant="body2" color={colors.text700}>
                          {notice.summary}
                        </AppText>
                        {notice.detailLoading ? (
                          <AppText variant="body2" color={colors.text700}>
                            본문을 불러오는 중…
                          </AppText>
                        ) : null}
                        {!notice.detailLoading && notice.details ? (
                          <>
                            {notice.details.paragraphs.map((text, i) => (
                              <AppText key={`p-${i}`} variant="body2" color={colors.text900}>
                                {text}
                              </AppText>
                            ))}
                            {notice.details.bullets && notice.details.bullets.length > 0 ? (
                              <View style={styles.bullets}>
                                {notice.details.bullets.map((item, i) => (
                                  <View key={`b-${i}`} style={styles.bulletRow}>
                                    <AppText variant="body2">•</AppText>
                                    <AppText variant="body2" style={styles.flex}>
                                      {item}
                                    </AppText>
                                  </View>
                                ))}
                              </View>
                            ) : null}
                            {notice.details.footer ? (
                              <AppText variant="body2" color={colors.text700}>
                                {notice.details.footer}
                              </AppText>
                            ) : null}
                          </>
                        ) : null}
                      </View>
                    ) : null}
                  </Pressable>
                );
              })}
            </View>

            <View style={styles.pagination}>
              {Array.from({ length: view.totalPages }, (_, i) => i + 1).map((n) => (
                <Pressable
                  key={`page-${n}`}
                  accessibilityRole="button"
                  accessibilityLabel={`${n} 페이지`}
                  accessibilityState={{ selected: view.page === n }}
                  onPress={() => {
                    setPage(n);
                    setOpenId(null);
                  }}
                  style={[
                    styles.pageBtn,
                    { borderColor: accent.p100 },
                    view.page === n && { backgroundColor: accent.p600, borderColor: accent.p600 },
                  ]}
                >
                  <AppText variant="buttonMd" color={view.page === n ? colors.white : colors.text700}>
                    {n}
                  </AppText>
                </Pressable>
              ))}
            </View>
          </>
        ) : null}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  root: { gap: spacing.lg, paddingTop: spacing.md },
  state: { alignItems: "center", gap: spacing.sm, paddingVertical: spacing.xxl },
  centerText: { textAlign: "center" },
  searchRow: { flexDirection: "row", gap: spacing.sm, alignItems: "center" },
  searchInput: {
    ...typography.body1,
    flex: 1,
    color: colors.text900,
    minHeight: 44,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderRadius: radii.md,
    backgroundColor: colors.white,
  },
  list: { gap: spacing.sm },
  row: { padding: spacing.lg, borderRadius: radii.md, backgroundColor: colors.white, borderWidth: 1 },
  rowTop: { gap: 6 },
  category: { alignSelf: "flex-start", paddingHorizontal: 8, paddingVertical: 2, borderRadius: radii.pill },
  rowTitle: { fontWeight: "700" },
  details: { marginTop: spacing.md, gap: spacing.sm, paddingTop: spacing.md, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.hairline },
  bullets: { gap: 4 },
  bulletRow: { flexDirection: "row", gap: spacing.sm },
  flex: { flex: 1 },
  pagination: { flexDirection: "row", flexWrap: "wrap", justifyContent: "center", gap: spacing.sm },
  pageBtn: {
    minWidth: 36,
    height: 36,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    backgroundColor: colors.white,
  },
});
