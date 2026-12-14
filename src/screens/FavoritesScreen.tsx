import { useMemo, useState } from "react";
import { ActivityIndicator, FlatList, Pressable, RefreshControl, ScrollView, StyleSheet, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import PlaceListItem from "@/components/meditation/PlaceListItem";
import {
  FAVORITE_CATEGORIES,
  favoriteCategoryCounts,
  favoritesEmptyMessage,
  filterFavorites,
  resolveFavoritePlaces,
} from "@/components/place/favoritesModel";
import AppText from "@/components/ui/AppText";
import type { Category } from "@/services/meditation/types";
import { useCatalogStore } from "@/stores/catalogStore";
import { useFavoritesStore } from "@/stores/favoritesStore";
import { colors, radii, spacing } from "@/theme";
import { useAccent } from "@/theme/accent";

/** 웹 FavoritesPage 대응 — 찜한 장소를 카테고리별로 */
export default function FavoritesScreen() {
  const accent = useAccent();
  const [category, setCategory] = useState<Category>("all");
  const [refreshing, setRefreshing] = useState(false);
  const favorites = useFavoritesStore((s) => s.favorites);
  const placesAll = useCatalogStore((s) => s.places);
  const catalogReady = useCatalogStore((s) => s.catalogReady);
  const catalogError = useCatalogStore((s) => s.catalogError);

  const places = useMemo(() => resolveFavoritePlaces(favorites, placesAll), [favorites, placesAll]);
  const filtered = useMemo(() => filterFavorites(places, category), [places, category]);
  const counts = useMemo(() => favoriteCategoryCounts(places), [places]);

  const onRefresh = async () => {
    setRefreshing(true);
    try {
      await Promise.all([useCatalogStore.getState().hydrate(), useFavoritesStore.getState().pullFromServer()]);
    } finally {
      setRefreshing(false);
    }
  };

  const header = (
    <View style={styles.header}>
      <AppText variant="h2">찜 목록</AppText>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.chips}
        accessibilityLabel="찜 목록 카테고리"
      >
        {FAVORITE_CATEGORIES.map((item) => {
          const active = category === item.value;
          return (
            <Pressable
              key={item.value}
              accessibilityRole="button"
              accessibilityState={{ selected: active }}
              onPress={() => setCategory(item.value)}
              style={[
                styles.chip,
                { borderColor: accent.p200 },
                active && { backgroundColor: accent.p600, borderColor: accent.p600 },
              ]}
            >
              <AppText variant="caption" color={active ? colors.white : colors.text700}>
                {item.label}
                <AppText variant="caption" color={active ? colors.white : colors.text700} style={styles.count}>
                  {` ${counts.get(item.value) ?? 0}`}
                </AppText>
              </AppText>
            </Pressable>
          );
        })}
      </ScrollView>
      {catalogError ? (
        <AppText variant="caption" color={colors.danger}>
          {catalogError}
        </AppText>
      ) : null}
    </View>
  );

  return (
    <SafeAreaView style={styles.root} edges={["top", "left", "right"]}>
      <FlatList
        data={filtered}
        keyExtractor={(p) => p.id}
        renderItem={({ item }) => <PlaceListItem place={item} />}
        ListHeaderComponent={header}
        ItemSeparatorComponent={() => <View style={{ height: spacing.lg }} />}
        ListEmptyComponent={
          !catalogReady && favorites.length > 0 ? (
            <ActivityIndicator color={accent.p600} style={styles.loading} />
          ) : (
            <AppText variant="body1" color={colors.text700} style={styles.empty}>
              {favoritesEmptyMessage(places.length)}
            </AppText>
          )
        }
        contentContainerStyle={styles.list}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => void onRefresh()} tintColor={accent.p600} />}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.warmCream },
  list: { paddingHorizontal: spacing.lg, paddingBottom: spacing.xxl },
  header: { gap: spacing.lg, paddingTop: spacing.xl, paddingBottom: spacing.xl },
  chips: { gap: 8, paddingVertical: 2 },
  chip: {
    paddingVertical: 9,
    paddingHorizontal: 12,
    borderRadius: radii.pill,
    borderWidth: 1,
    backgroundColor: colors.white,
  },
  count: { opacity: 0.72 },
  empty: { textAlign: "center", paddingVertical: 48, paddingHorizontal: spacing.xl },
  loading: { paddingVertical: 48 },
});
