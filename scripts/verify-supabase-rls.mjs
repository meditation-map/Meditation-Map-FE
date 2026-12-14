#!/usr/bin/env node
/**
 * Supabase 권한(RLS·RPC) 점검. 로컬(`npx supabase start` + db reset 시드)에서 돌린다.
 *   SUPABASE_URL=http://127.0.0.1:54321 SUPABASE_ANON_KEY=<anon> node scripts/verify-supabase-rls.mjs
 * 테스트 회원 2명을 가입시키므로 운영 프로젝트에는 돌리지 않는다.
 */
const U = (process.env.SUPABASE_URL ?? "http://127.0.0.1:54321").replace(/\/$/, "");
const A = process.env.SUPABASE_ANON_KEY;
if (!A) {
  console.error("SUPABASE_ANON_KEY 가 필요합니다 (npx supabase status 의 ANON_KEY)");
  process.exit(1);
}
const h = (tok) => ({ apikey: A, Authorization: `Bearer ${tok ?? A}`, "Content-Type": "application/json" });
const call = async (path, init = {}) => {
  const res = await fetch(U + path, init);
  const text = await res.text();
  let body;
  try { body = JSON.parse(text); } catch { body = text; }
  return { status: res.status, body };
};
let failed = 0;
const check = (name, ok) => {
  console.log(`${ok ? "✓" : "✗"} ${name}`);
  if (!ok) failed++;
};
const ids = (r) => (Array.isArray(r.body) ? r.body.map((x) => x.id) : r.body);

const list = await call("/rest/v1/place_summaries?select=id", { headers: h() });
check("공개 목록에 숨김 장소(hidden:\"true\")가 없다", Array.isArray(list.body) && !ids(list).includes("seed-place-hidden"));
check("숨김 장소는 상세 직접 조회도 막힌다", (await call("/rest/v1/places?id=eq.seed-place-hidden&select=id", { headers: h() })).body.length === 0);
check("비회원은 장소를 쓸 수 없다", (await call("/rest/v1/places", { method: "POST", headers: h(), body: JSON.stringify({ id: "x", region_id: "KR-11", data: {} }) })).status >= 400);
check("비회원도 문의는 접수된다", (await call("/rest/v1/inquiries", { method: "POST", headers: { ...h(), Prefer: "return=minimal" }, body: JSON.stringify({ email: "a@b.c", subject: "s", body: "b" }) })).status === 201);
check("비회원은 문의를 읽을 수 없다", (await call("/rest/v1/inquiries?select=id", { headers: h() })).body.length === 0);
check("비회원은 전문가 프로필 RPC 를 못 부른다", (await call("/rest/v1/rpc/upsert_my_expert_profile", { method: "POST", headers: h(), body: JSON.stringify({ draft: { name: "x" } }) })).status >= 400);

const signup = async (tag) => (await call("/auth/v1/signup", { method: "POST", headers: h(), body: JSON.stringify({ email: `${tag}_${Date.now()}@rls.test`, password: "pass12345!" }) })).body;
const u1 = await signup("u1");
const u2 = await signup("u2");
check("가입하면 세션이 나온다 (이메일 확인 꺼짐)", !!u1.access_token && !!u2.access_token);
const t1 = u1.access_token, t2 = u2.access_token;

check("가입 트리거가 프로필을 MEMBER 로 만든다", (await call("/rest/v1/profiles?select=role", { headers: h(t1) })).body?.[0]?.role === "MEMBER");
check("회원은 자기 role 을 못 바꾼다", (await call(`/rest/v1/profiles?id=eq.${u1.user.id}`, { method: "PATCH", headers: h(t1), body: JSON.stringify({ role: "ADMIN" }) })).status === 403);
const fav = await call("/rest/v1/rpc/replace_my_favorites", { method: "POST", headers: h(t1), body: JSON.stringify({ place_ids: ["seed-place-1", "nope", "seed-place-1"] }) });
check("찜 일괄 교체는 없는 id·중복을 버린다", JSON.stringify(fav.body) === JSON.stringify(["seed-place-1"]));
check("남의 찜은 안 보인다", (await call("/rest/v1/favorite_places?select=*", { headers: h(t2) })).body.length === 0);
check("남의 user_id 로 문의를 넣을 수 없다", (await call("/rest/v1/inquiries", { method: "POST", headers: h(t2), body: JSON.stringify({ email: "a@b.c", subject: "s", body: "b", user_id: u1.user.id }) })).status === 403);

const draft = { name: "전문가1", intro: "hi", classTypes: ["요가"], regionIds: ["KR-11"], hasCenter: true, centerName: "센터", centerAddress: "주소", businessRegistrationNumber: "123", hidden: true };
const up = await call("/rest/v1/rpc/upsert_my_expert_profile", { method: "POST", headers: h(t1), body: JSON.stringify({ draft }) });
check("전문가 프로필 저장 (센터·인증 포함)", up.status === 200 && JSON.stringify(up.body.specialties) === '["요가"]' && up.body.centerSummary === "센터");
check("숨긴 전문가는 본인에게만 보인다", (await call(`/rest/v1/experts?id=eq.${u1.user.id}&select=id`, { headers: h(t1) })).body.length === 1 && (await call(`/rest/v1/experts?id=eq.${u1.user.id}&select=id`, { headers: h() })).body.length === 0);
check("센터 인증 정보는 본인만 읽는다", (await call("/rest/v1/expert_verifications?select=*", { headers: h(t2) })).body.length === 0 && (await call("/rest/v1/expert_verifications?select=*", { headers: h(t1) })).body.length === 1);
const noCenter = await call("/rest/v1/rpc/upsert_my_expert_profile", { method: "POST", headers: h(t1), body: JSON.stringify({ draft: { name: "전문가1", hasCenter: false, hidden: false } }) });
check("센터를 끄면 센터 키가 빠지고 공개된다", !("centerSummary" in noCenter.body) && (await call(`/rest/v1/expert_summaries?id=eq.${u1.user.id}&select=id`, { headers: h() })).body.length === 1);

console.log(failed === 0 ? "\n모두 통과" : `\n실패 ${failed}건`);
process.exit(failed === 0 ? 0 : 1);
