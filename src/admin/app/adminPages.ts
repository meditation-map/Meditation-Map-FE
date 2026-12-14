import { Bell, Flower2, GalleryHorizontalEnd, Heart, LayoutDashboard, MapPin, ShieldCheck, UserRound, type LucideIcon } from "lucide-react";

/** 관리자 화면 목록 — 사이드바 그룹·상단 경로·페이지 제목이 여기서 나온다 */
export type PageDef = {
  key: string;
  /** expo-router 경로 */
  href: "/admin" | "/admin/places" | "/admin/experts" | "/admin/interests" | "/admin/promotions" | "/admin/notices" | "/admin/members";
  label: string;
  group: string;
  icon: LucideIcon;
  title: string;
  sub: string;
  /** DEVELOPER 에게만 보이는 화면 */
  developerOnly?: boolean;
};

export const pageGroups: PageDef[][] = [
  [
    {
      key: "overview",
      href: "/admin",
      label: "대시보드",
      group: "현황",
      icon: LayoutDashboard,
      title: "운영 현황",
      sub: "회원·콘텐츠 규모와 가입 추이를 봐요",
    },
  ],
  [
    {
      key: "places",
      href: "/admin/places",
      label: "명상지·센터",
      group: "콘텐츠",
      icon: MapPin,
      title: "명상지·센터",
      sub: "장소 정보와 행사·프로그램을 등록하고 고쳐요",
    },
    {
      key: "experts",
      href: "/admin/experts",
      label: "전문가",
      group: "콘텐츠",
      icon: UserRound,
      title: "전문가",
      sub: "명상 전문가 프로필을 관리해요",
    },
    {
      key: "interests",
      href: "/admin/interests",
      label: "관심사",
      group: "콘텐츠",
      icon: Heart,
      title: "관심사",
      sub: "가입할 때 고르는 관심사 카드를 관리해요",
    },
  ],
  [
    {
      key: "promotions",
      href: "/admin/promotions",
      label: "배너·팝업",
      group: "소통",
      icon: GalleryHorizontalEnd,
      title: "배너·팝업",
      sub: "홈 상단 배너와 광고 팝업을 관리해요",
    },
    {
      key: "notices",
      href: "/admin/notices",
      label: "공지",
      group: "소통",
      icon: Bell,
      title: "공지사항",
      sub: "앱 공지사항을 작성하고 고쳐요",
    },
  ],
  [
    {
      key: "members",
      href: "/admin/members",
      label: "회원·권한",
      group: "개발",
      icon: ShieldCheck,
      title: "회원·권한",
      sub: "회원을 찾고 운영(ADMIN)·개발(DEVELOPER) 권한을 지정해요",
      developerOnly: true,
    },
  ],
];

/** 이 권한으로 볼 수 있는 화면만 남긴다 */
export const groupsForRole = (isDeveloper: boolean) =>
  pageGroups.map((g) => g.filter((p) => isDeveloper || !p.developerOnly)).filter((g) => g.length);

export const allPages = pageGroups.flat();

/** 경로로 화면 찾기 (/admin/places/… 처럼 하위 경로도 그 화면으로 본다) */
export function pageForPath(pathname: string): PageDef {
  const p = pathname.replace(/\/+$/, "") || "/";
  return allPages.filter((d) => d.href !== "/admin").find((d) => p === d.href || p.startsWith(`${d.href}/`)) ?? allPages[0];
}

export const BrandIcon = Flower2;
