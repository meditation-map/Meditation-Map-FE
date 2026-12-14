import { latestProvider, secureImageUrl, socialAvatarUrl } from "@/services/profile/profileApi";

jest.mock("@/lib/supabase", () => ({ getSupabase: jest.fn() }));
jest.mock("@/stores/authStore", () => ({ useAuthStore: { getState: jest.fn() } }));

describe("latestProvider", () => {
  it("같은 계정에 카카오·네이버가 묶여 있으면 가장 최근에 로그인한 쪽", () => {
    expect(
      latestProvider({
        app_metadata: { provider: "kakao" },
        identities: [
          { provider: "kakao", last_sign_in_at: "2026-12-02T03:00:00Z" },
          { provider: "custom:naver", last_sign_in_at: "2026-12-02T04:00:00Z" },
        ],
      })
    ).toBe("custom:naver");
  });
  it("연결 정보가 없으면 처음 가입한 공급자", () => {
    expect(latestProvider({ app_metadata: { provider: "google" }, identities: [] })).toBe("google");
    expect(latestProvider({})).toBeNull();
  });
});


describe("소셜 프로필 사진", () => {
  it("http 주소는 https 로 바꾼다", () => {
    expect(secureImageUrl("http://k.kakaocdn.net/a.jpg")).toBe("https://k.kakaocdn.net/a.jpg");
    expect(secureImageUrl("https://x/a.jpg")).toBe("https://x/a.jpg");
    expect(secureImageUrl("  ")).toBeNull();
  });
  it("user_metadata → identity_data 순으로 찾는다", () => {
    expect(socialAvatarUrl({ user_metadata: { avatar_url: "http://k.kakaocdn.net/p.jpg" } })).toBe("https://k.kakaocdn.net/p.jpg");
    expect(socialAvatarUrl({ user_metadata: {}, identities: [{ identity_data: { profile_image: "https://n/p.png" } }] })).toBe("https://n/p.png");
    expect(socialAvatarUrl({})).toBeNull();
  });
});
