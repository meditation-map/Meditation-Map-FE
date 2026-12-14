/**
 * 네이버 로그인 → Supabase 커스텀 OAuth 공급자(custom:naver)의 UserInfo URL.
 *
 * 네이버 회원 정보 API(/v1/nid/me)는 값을 `{ resultcode, message, response: {...} }` 로 감싸 돌려줘서
 * Supabase 가 그대로 읽지 못한다. Supabase 가 넘겨준 네이버 access token 으로 네이버에 대신 물어보고
 * 표준 OIDC 형태(sub · email · name · picture)로 펴서 돌려준다.
 *
 * 배포: supabase functions deploy naver-userinfo --no-verify-jwt
 *   (Supabase Auth 서버가 Supabase JWT 가 아니라 네이버 토큰을 들고 부르므로 JWT 검사를 끈다.
 *    대신 네이버가 토큰을 검증하므로, 잘못된 토큰이면 401 을 돌려준다.)
 */

const NAVER_ME = "https://openapi.naver.com/v1/nid/me";

type NaverMe = {
  resultcode: string;
  message: string;
  response?: {
    id: string;
    email?: string;
    name?: string;
    nickname?: string;
    profile_image?: string;
  };
};

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });

Deno.serve(async (req) => {
  const auth = req.headers.get("Authorization") ?? "";
  if (!/^Bearer\s+\S+/i.test(auth)) return json({ error: "missing_token" }, 401);

  const res = await fetch(NAVER_ME, { headers: { Authorization: auth } });
  if (!res.ok) return json({ error: "naver_rejected", status: res.status }, 401);

  const me = (await res.json()) as NaverMe;
  const u = me.response;
  if (me.resultcode !== "00" || !u?.id) return json({ error: "naver_error", message: me.message }, 401);

  return json({
    sub: u.id,
    id: u.id,
    email: u.email ?? null,
    // Supabase 는 미인증 이메일이면 로그인을 막는다 ("Unverified email with custom:naver").
    // 네이버 로그인이 내려주는 이메일은 네이버 계정 이메일이라 인증된 것으로 넘긴다.
    // (같은 이메일의 카카오·구글 계정과는 Supabase 가 한 회원으로 묶을 수 있다)
    email_verified: true,
    name: u.name ?? u.nickname ?? null,
    nickname: u.nickname ?? null,
    picture: u.profile_image ?? null,
  });
});
