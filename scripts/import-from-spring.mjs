#!/usr/bin/env node
/**
 * Spring BE 공개 API → Supabase 로 카탈로그를 복사한다 (regions·places·experts·notices·interests).
 *
 *   SPRING_API_BASE=https://api.healingmedit.kr \
 *   SUPABASE_URL=https://xxxx.supabase.co \
 *   SUPABASE_SERVICE_ROLE_KEY=... \
 *   node scripts/import-from-spring.mjs [--dry-run]
 *
 * - Spring 쪽은 GET 만 한다(읽기 전용). Supabase 쪽은 id 기준 upsert 라 여러 번 돌려도 된다.
 * - 공개 API 라서 **숨김(hidden) 항목·회원·즐겨찾기·문의·센터 인증 정보는 옮기지 못한다.**
 *   전부 옮기려면 RDS(MySQL) 덤프에서 옮겨야 한다 — docs/SUPABASE.md 참고.
 * - service_role 키는 RLS 를 우회한다. 이 스크립트를 돌리는 터미널에서만 쓰고 앱(.env)에 넣지 않는다.
 */

const DRY = process.argv.includes("--dry-run");
const SPRING = (process.env.SPRING_API_BASE ?? "https://api.healingmedit.kr").replace(/\/$/, "");
const SUPABASE_URL = process.env.SUPABASE_URL?.replace(/\/$/, "");
const SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!DRY && (!SUPABASE_URL || !SERVICE_KEY)) {
  console.error("SUPABASE_URL 과 SUPABASE_SERVICE_ROLE_KEY 가 필요합니다. (--dry-run 은 없어도 됨)");
  process.exit(1);
}

async function getJson(path) {
  const res = await fetch(`${SPRING}${path}`);
  if (!res.ok) throw new Error(`GET ${path} → ${res.status}`);
  return res.json();
}

async function upsert(table, rows) {
  if (rows.length === 0) return;
  if (DRY) {
    console.log(`[dry-run] ${table}: ${rows.length}행`);
    return;
  }
  for (let i = 0; i < rows.length; i += 200) {
    const chunk = rows.slice(i, i + 200);
    const res = await fetch(`${SUPABASE_URL}/rest/v1/${table}`, {
      method: "POST",
      headers: {
        apikey: SERVICE_KEY,
        Authorization: `Bearer ${SERVICE_KEY}`,
        "Content-Type": "application/json",
        Prefer: "resolution=merge-duplicates,return=minimal",
      },
      body: JSON.stringify(chunk),
    });
    if (!res.ok) throw new Error(`upsert ${table} → ${res.status} ${await res.text()}`);
  }
  console.log(`${table}: ${rows.length}행 upsert`);
}

/** 동시 요청 수를 제한해 상세를 받아 온다 */
async function mapLimit(items, limit, fn) {
  const out = new Array(items.length);
  let next = 0;
  await Promise.all(
    Array.from({ length: Math.min(limit, items.length) }, async () => {
      while (next < items.length) {
        const i = next++;
        out[i] = await fn(items[i]);
      }
    })
  );
  return out;
}

const regions = await getJson("/regions");
await upsert(
  "regions",
  regions.map((r, i) => ({ id: r.id, name: r.name, slug: r.slug, sort_order: i + 1 }))
);

const placeList = await getJson("/places");
const places = await mapLimit(placeList, 4, (p) => getJson(`/places/${encodeURIComponent(p.id)}`));
await upsert(
  "places",
  places.map((p, i) => ({
    id: p.id ?? placeList[i].id,
    region_id: p.regionId ?? placeList[i].regionId,
    data: { ...p, id: p.id ?? placeList[i].id, regionId: p.regionId ?? placeList[i].regionId },
  }))
);

const expertList = await getJson("/experts");
const experts = await mapLimit(expertList, 4, (e) => getJson(`/experts/${encodeURIComponent(e.id)}`));
// owner_id 는 Spring 회원 id(CHAR36)라 Supabase auth.users 와 이어지지 않는다 → 비워 두고 회원 이전 때 연결
await upsert(
  "experts",
  experts.map((e, i) => ({ id: e.id ?? expertList[i].id, data: { ...e, id: e.id ?? expertList[i].id } }))
);

const noticeList = await getJson("/notices");
const notices = await mapLimit(noticeList, 4, (n) => getJson(`/notices/${encodeURIComponent(n.id)}`));
await upsert(
  "notices",
  notices.map((n, i) => {
    const { id, ...payload } = n;
    return { id: id ?? noticeList[i].id, payload };
  })
);

const interests = await getJson("/interests");
await upsert(
  "interests",
  interests.map((c) => ({
    id: c.id,
    name: c.name,
    description: c.description,
    image_url: c.imageUrl,
    sort_order: c.sortOrder,
    active: c.active,
  }))
);

console.log(DRY ? "dry-run 끝 (Supabase 에 쓰지 않음)" : "가져오기 끝");
