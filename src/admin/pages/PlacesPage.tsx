import { CalendarDays, ImageIcon, MapPin, Plus, Search, Trash2 } from "lucide-react";
import { useMemo, useState } from "react";

import { FACILITY_GROUPS, resolveFacilityKey } from "@/data/facilities";
import { KOREA_REGIONS, regionNameById, resolveDefaultRegionId } from "@/data/koreaRegions";
import {
  computeProgramStatus,
  defaultEventPeriod,
  formatProgramPeriod,
  normalizePrograms,
  programStatusLabel,
} from "@/services/meditation/placeProgramStatus";
import type { MeditationPlace, PlaceProgram } from "@/services/meditation/types";
import { DraftBanner } from "../components/editor/DraftBanner";
import { EditorDialog } from "../components/editor/EditorDialog";
import { ChipPicker, cleanLines, Field, LinesField } from "../components/editor/Field";
import { LocationPicker } from "../components/editor/LocationPicker";
import { MarkdownField, plainText } from "../components/editor/MarkdownField";
import { PeriodCalendar } from "../components/editor/PeriodCalendar";
import { PhotoGrid } from "../components/editor/PhotoGrid";
import { useDraft } from "../components/editor/useDraft";
import { ErrorCard } from "../components/ui/ErrorCard";
import { Tabs } from "../components/ui/Tabs";
import { Toggle } from "../components/ui/Toggle";
import { useConfirm } from "../components/ui/useConfirm";
import { adminToast } from "../hooks/useAdminToast";
import { errorText, useLoad } from "../hooks/useLoad";
import { deletePlace, listPlaces, savePlace, type AdminPlaceRow } from "../services/adminRepository";
import { reveal } from "../utils/reveal";

const NOTICE_TITLE = "유의사항";

const EMPTY_PLACE: MeditationPlace = {
  id: "",
  regionId: "",
  name: "",
  shortDescription: "",
  description: "",
  address: "",
  thumbnailUrl: "",
  photos: [],
  hashtags: [],
  themes: [],
  hasTempleStay: false,
  duration: "",
  admissionFee: "",
  venueKind: "명상지",
  programs: [],
  instructors: [],
  organization: { name: "" },
  externalLink: "",
  detailSections: [],
  facilities: [],
  hidden: false,
};

const noticeOf = (p: MeditationPlace) => p.detailSections?.find((s) => s.title === NOTICE_TITLE)?.body ?? "";
const withNotice = (p: MeditationPlace, body: string): MeditationPlace => {
  const rest = (p.detailSections ?? []).filter((s) => s.title !== NOTICE_TITLE);
  return { ...p, detailSections: body.trim() ? [...rest, { title: NOTICE_TITLE, body }] : rest };
};
/**
 * 편집 화면에서는 프로그램 사진을 [대표, ...추가] 한 줄로 다룬다.
 * 저장 형식은 imageUrl(대표) + imageUrls(추가). 편집 중에는 imageUrls 에 대표까지 넣어 두고 저장할 때 나눈다.
 */
const programPhotos = (p: PlaceProgram) =>
  p.imageUrls?.length && p.imageUrls[0] === p.imageUrl ? p.imageUrls : [p.imageUrl, ...(p.imageUrls ?? [])].filter(Boolean);
/** 프로그램 번호 — 숫자 id 중 가장 큰 값 + 1 */
const nextProgramId = (programs: PlaceProgram[]) =>
  String(programs.reduce((m, p) => (/^\d+$/.test(String(p.id)) ? Math.max(m, Number(p.id)) : m), 0) + 1);

export default function PlacesPage() {
  const { data, error, reload } = useLoad(listPlaces);
  const [editing, setEditing] = useState<AdminPlaceRow | "new" | null>(null);
  const [query, setQuery] = useState("");
  const [region, setRegion] = useState("all");
  const confirm = useConfirm();
  const places = useMemo(() => data ?? [], [data]);
  const regions = useMemo(() => Array.from(new Set(places.map((p) => p.regionId))), [places]);
  const q = query.trim().toLowerCase();
  const shown = places.filter(
    (p) => (region === "all" || p.regionId === region) && `${p.name} ${p.data.address ?? ""}`.toLowerCase().includes(q)
  );

  if (!data) return <ErrorCard error={error} reload={() => void reload()} />;

  return (
    <>
      <div {...reveal(0)}>
        <div className="a-toolbar">
          <label className="a-search">
            <Search size={15} />
            <input value={query} placeholder="이름·주소 검색" onChange={(e) => setQuery(e.target.value)} />
          </label>
          <select className="a-select" value={region} aria-label="지역" onChange={(e) => setRegion(e.target.value)}>
            <option value="all">전체 지역</option>
            {regions.map((r) => (
              <option key={r} value={r}>
                {regionNameById(r)} ({places.filter((p) => p.regionId === r).length})
              </option>
            ))}
          </select>
          <button type="button" className="a-btn a-btn-primary a-toolbar-end" onClick={() => setEditing("new")}>
            <Plus size={15} /> 명상지 추가
          </button>
        </div>
      </div>
      <div {...reveal(1)}>
        <div className="a-card">
          <div className="a-card-head">
            <div>
              <h3>명상지·센터 {places.length}곳</h3>
              <p className="a-cap">행을 누르면 기본 정보와 행사·프로그램을 고칠 수 있어요</p>
            </div>
            <span className="a-badge b-gray">숨김 {places.filter((p) => p.data.hidden).length}곳</span>
          </div>
          <div className="a-table-wrap">
            <table className="a-table">
              <thead>
                <tr>
                  <th>이름</th>
                  <th>지역</th>
                  <th>구분</th>
                  <th>행사·프로그램</th>
                  <th>상태</th>
                </tr>
              </thead>
              <tbody>
                {shown.map((p) => {
                  const progs = normalizePrograms(p.data.programs);
                  const live = progs.filter((x) => x.status === "ongoing" && !x.hidden).length;
                  const photo = p.data.photos?.[0] || p.data.thumbnailUrl;
                  return (
                    <tr
                      key={p.id}
                      className="a-row"
                      tabIndex={0}
                      onClick={() => setEditing(p)}
                      onKeyDown={(e) => e.key === "Enter" && setEditing(p)}
                    >
                      <td>
                        <div className="a-name-cell">
                          {photo ? (
                            <img className="a-thumb" src={photo} alt="" />
                          ) : (
                            <span className="a-thumb">
                              <ImageIcon size={16} />
                            </span>
                          )}
                          <span>
                            <b>{p.name || "이름 없음"}</b>
                            <small className="a-ellipsis" style={{ maxWidth: 280 }}>
                              {p.data.address || "주소 없음"}
                            </small>
                          </span>
                        </div>
                      </td>
                      <td>{regionNameById(p.regionId)}</td>
                      <td>{p.data.venueKind ?? "명상지"}</td>
                      <td>
                        {progs.length ? (
                          <>
                            {progs.length}개 <small style={{ color: "var(--a-muted)" }}>· 진행 {live}</small>
                          </>
                        ) : (
                          "—"
                        )}
                      </td>
                      <td>
                        <span className={`a-badge ${p.data.hidden ? "b-gray" : "b-green"}`}>{p.data.hidden ? "숨김" : "공개"}</span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            {!shown.length && <p className="a-empty">{q || region !== "all" ? "조건에 맞는 곳이 없어요" : "등록된 명상지가 없어요"}</p>}
          </div>
        </div>
      </div>
      {editing && (
        <PlaceEditor
          key={editing === "new" ? "new" : editing.id}
          row={editing === "new" ? null : editing}
          defaultRegion={region === "all" ? resolveDefaultRegionId() : region}
          locked={confirm.open}
          ask={confirm.ask}
          onClose={() => setEditing(null)}
          onSaved={async () => {
            setEditing(null);
            await reload();
          }}
        />
      )}
      {confirm.element}
    </>
  );
}

function PlaceEditor({
  row,
  defaultRegion,
  locked,
  ask,
  onClose,
  onSaved,
}: {
  row: AdminPlaceRow | null;
  defaultRegion: string;
  locked: boolean;
  ask: ReturnType<typeof useConfirm>["ask"];
  onClose: () => void;
  onSaved: () => Promise<void>;
}) {
  const initial = useMemo<MeditationPlace>(() => {
    const d = row ? { ...EMPTY_PLACE, ...row.data } : { ...EMPTY_PLACE, regionId: defaultRegion };
    // 예전 데이터: 사진 갤러리 없이 썸네일만 있거나, 시설이 자유 문자열
    const photos = d.photos?.length ? d.photos : d.thumbnailUrl ? [d.thumbnailUrl] : [];
    return { ...d, photos, facilities: (d.facilities ?? []).map(resolveFacilityKey) };
  }, [row, defaultRegion]);
  const [f, setF] = useState<MeditationPlace>(initial);
  const [tab, setTab] = useState<"basic" | "programs">("basic");
  const [programId, setProgramId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const dirty = JSON.stringify(f) !== JSON.stringify(initial);
  const draft = useDraft("place", row?.id ?? "new", f, dirty);
  const set = (patch: Partial<MeditationPlace>) => setF((x) => ({ ...x, ...patch }));
  const programs = f.programs ?? [];
  const program = programs.find((p) => String(p.id) === programId) ?? null;
  const setProgram = (patch: Partial<PlaceProgram>) =>
    set({ programs: programs.map((p) => (String(p.id) === programId ? { ...p, ...patch } : p)) });

  const problems = [
    !f.name.trim() && "이름을 입력해 주세요",
    !f.regionId && "지역을 골라 주세요",
    ...programs.map((p) => !p.title.trim() && `제목 없는 ${p.kind === "event" ? "행사" : "프로그램"}이 있어요`),
    ...programs.map((p) => p.kind === "event" && (!p.startDate || !p.endDate) && `'${p.title || "행사"}'의 기간을 골라 주세요`),
  ].filter(Boolean) as string[];

  const cleaned = (): MeditationPlace => {
    const photos = f.photos ?? [];
    return {
      ...f,
      name: f.name.trim(),
      photos,
      thumbnailUrl: photos[0] ?? "",
      programs: normalizePrograms(
        programs.map((p) => {
          const photos = programPhotos(p);
          return {
            ...p,
            title: p.title.trim(),
            highlights: cleanLines(p.highlights),
            imageUrl: photos[0] ?? "",
            imageUrls: photos.slice(1),
          };
        })
      ),
    };
  };

  const addProgram = (kind: "event" | "program") => {
    const id = nextProgramId(programs);
    const p: PlaceProgram = {
      id,
      kind,
      title: "",
      status: "ongoing",
      imageUrl: "",
      imageUrls: [],
      bodyFromVenue: "",
      reviews: [],
      ...(kind === "event" ? defaultEventPeriod() : {}),
    };
    set({ programs: [...programs, p] });
    setProgramId(id);
  };

  const run = async (task: () => Promise<unknown>, done: string) => {
    setBusy(true);
    try {
      await task();
      draft.clear();
      adminToast(done);
      await onSaved();
    } catch (e) {
      adminToast(errorText(e));
    } finally {
      setBusy(false);
    }
  };
  const close = () =>
    dirty
      ? ask({
          title: "저장하지 않은 내용이 있어요",
          desc: "닫아도 이 브라우저에 임시 저장돼 있어서 다음에 열 때 불러올 수 있어요.",
          label: "닫기",
          tone: "danger",
          run: onClose,
        })
      : onClose();


  return (
    <EditorDialog title={row ? `${row.name} 수정` : "명상지 추가"} onClose={close} locked={locked} wide>
      {draft.pending && (
        <DraftBanner
          at={draft.pending.at}
          onRestore={() => {
            const v = draft.restore();
            if (v) setF(v);
          }}
          onDiscard={draft.clear}
          onDismiss={draft.dismiss}
        />
      )}
      <div style={{ marginBottom: 16 }}>
        <Tabs
          items={[
            { id: "basic" as const, label: "기본 정보" },
            { id: "programs" as const, label: "행사·프로그램", count: programs.length },
          ]}
          value={tab}
          onChange={setTab}
        />
      </div>
      <div className="a-edit-grid">
        <div className="a-card">
          {tab === "basic" ? (
            <>
              <div className="a-two">
                <div className="a-input">
                  <span>공개 여부</span>
                  <Toggle on={!f.hidden} onChange={(on) => set({ hidden: !on })} label={f.hidden ? "숨김 — 앱에 안 보여요" : "공개 중"} />
                </div>
                <label className="a-input">
                  <span>지역</span>
                  <select value={f.regionId} onChange={(e) => set({ regionId: e.target.value })}>
                    <option value="">지역 선택</option>
                    {KOREA_REGIONS.map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.name}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
              <div className="a-two">
                <ChipPicker
                  label="구분"
                  single
                  options={[
                    { id: "명상지" as const, label: "명상지" },
                    { id: "명상센터" as const, label: "명상센터" },
                  ]}
                  value={[f.venueKind ?? "명상지"]}
                  onChange={([venueKind]) => set({ venueKind })}
                />
                <ChipPicker
                  label="요가 / 명상"
                  single
                  options={[
                    { id: "meditation" as const, label: "명상" },
                    { id: "yoga" as const, label: "요가" },
                  ]}
                  value={f.discipline ? [f.discipline] : []}
                  onChange={([discipline]) => set({ discipline: discipline === f.discipline ? undefined : discipline })}
                />
              </div>
              <PhotoGrid label="사진" folder="places" value={f.photos ?? []} onChange={(photos) => set({ photos })} />
              <Field label="이름" max={80} value={f.name} onChange={(name) => set({ name })} />
              <MarkdownField label="한 줄 소개" rows={3} value={f.shortDescription} onChange={(shortDescription) => set({ shortDescription })} />
              <LocationPicker address={f.address} lat={f.lat} lng={f.lng} onChange={(v) => setF((x) => ({ ...x, ...v }))} />
              <MarkdownField label="이용 요금" rows={3} value={f.admissionFee ?? ""} placeholder="예: 무료 / 1회 20,000원" onChange={(admissionFee) => set({ admissionFee })} />
              <MarkdownField label="유의사항" rows={4} value={noticeOf(f)} onChange={(body) => setF((x) => withNotice(x, body))} />
              {FACILITY_GROUPS.map((g) => (
                <ChipPicker
                  key={g.title}
                  label={`시설 · ${g.title}`}
                  options={g.items.map((i) => ({ id: i.key, label: i.label }))}
                  value={(f.facilities ?? []).filter((k) => g.items.some((i) => i.key === k))}
                  onChange={(picked) =>
                    set({ facilities: [...(f.facilities ?? []).filter((k) => !g.items.some((i) => i.key === k)), ...picked] })
                  }
                />
              ))}
            </>
          ) : (
            <>
              <div className="a-toolbar">
                <button type="button" className="a-btn a-btn-ghost" onClick={() => addProgram("event")}>
                  <CalendarDays size={14} /> 행사 추가
                </button>
                <button type="button" className="a-btn a-btn-ghost" onClick={() => addProgram("program")}>
                  <Plus size={14} /> 프로그램 추가
                </button>
              </div>
              {programs.map((p) => {
                const photo = programPhotos(p)[0];
                const status = programStatusLabel({ ...p, status: computeProgramStatus(p) });
                return (
                  <button
                    type="button"
                    key={p.id}
                    className="a-prog"
                    aria-pressed={String(p.id) === programId}
                    style={String(p.id) === programId ? { borderColor: "var(--t-acc1)" } : undefined}
                    onClick={() => setProgramId(String(p.id))}
                  >
                    {photo ? <img src={photo} alt="" /> : <span className="ph" />}
                    <div>
                      <b className="a-ellipsis">{p.title || "제목 없음"}</b>
                      <small>
                        {p.kind === "event" ? "행사" : "프로그램"} · {formatProgramPeriod(p.startDate, p.endDate) ?? "상시"}
                      </small>
                    </div>
                    <span className={`a-badge ${p.hidden ? "b-gray" : status === "완료" ? "b-gray" : status === "예정" ? "b-amber" : "b-green"}`}>
                      {p.hidden ? "숨김" : status}
                    </span>
                  </button>
                );
              })}
              {!programs.length && <p className="a-empty">행사나 프로그램이 없어요. 위에서 추가해 보세요.</p>}

              {program && (
                <>
                  <p className="a-section-title">{program.kind === "event" ? "행사" : "프로그램"} 편집</p>
                  <div className="a-two">
                    <ChipPicker
                      label="종류"
                      single
                      options={[
                        { id: "event" as const, label: "행사" },
                        { id: "program" as const, label: "프로그램" },
                      ]}
                      value={[program.kind ?? "program"]}
                      onChange={([kind]) =>
                        setProgram(kind === "event" && !program.startDate ? { kind, ...defaultEventPeriod() } : { kind })
                      }
                    />
                    <div className="a-input">
                      <span>공개 여부</span>
                      <Toggle on={!program.hidden} onChange={(on) => setProgram({ hidden: !on })} label={program.hidden ? "숨김" : "공개"} />
                    </div>
                  </div>
                  <Field label="제목" value={program.title} onChange={(title) => setProgram({ title })} />
                  <PeriodCalendar start={program.startDate} end={program.endDate} onChange={(v) => setProgram(v)} />
                  {program.kind !== "event" && <p className="a-cap" style={{ marginTop: -8 }}>프로그램은 기간이 없어도 돼요 (상시 운영).</p>}
                  <PhotoGrid
                    label="사진"
                    folder="programs"
                    value={programPhotos(program)}
                    onChange={(urls) => setProgram({ imageUrl: urls[0] ?? "", imageUrls: urls })}
                  />
                  <div className="a-two">
                    <Field
                      label="가격(원)"
                      hint="비우면 '가격 문의'"
                      type="number"
                      value={program.price != null ? String(program.price) : ""}
                      onChange={(v) => setProgram({ price: v === "" ? undefined : Math.max(0, Number(v)) })}
                    />
                    <LinesField label="짧은 정보" rows={2} value={program.highlights ?? []} placeholder="2박 3일" onChange={(highlights) => setProgram({ highlights })} />
                  </div>
                  <MarkdownField label="소개" rows={6} value={program.bodyFromVenue} onChange={(bodyFromVenue) => setProgram({ bodyFromVenue })} />
                  <button
                    type="button"
                    className="a-btn a-btn-ghost a-btn-del"
                    onClick={() =>
                      ask({
                        title: `'${program.title || "제목 없음"}'을(를) 뺄까요?`,
                        desc: "저장해야 실제로 지워져요. 잠시 내리려면 숨김을 쓰세요.",
                        label: "빼기",
                        tone: "danger",
                        run: () => {
                          set({ programs: programs.filter((p) => p !== program) });
                          setProgramId(null);
                        },
                      })
                    }
                  >
                    <Trash2 size={14} /> 이 {program.kind === "event" ? "행사" : "프로그램"} 빼기
                  </button>
                </>
              )}
            </>
          )}

          {problems.length > 0 && dirty && <p className="a-warn" style={{ marginTop: 14 }}>{problems[0]}</p>}
          <div className="a-edit-foot">
            <button
              type="button"
              className="a-btn a-btn-primary"
              disabled={busy || problems.length > 0 || (!!row && !dirty)}
              onClick={() =>
                ask({
                  title: row ? "고친 내용을 저장할까요?" : "명상지를 추가할까요?",
                  desc: f.hidden ? "숨김 상태라 앱에는 보이지 않아요." : "저장하면 앱 지도·목록에 바로 반영돼요.",
                  label: row ? "저장" : "추가",
                  run: () => run(() => savePlace(row?.id ?? null, cleaned()), row ? "저장했어요" : "추가했어요"),
                })
              }
            >
              {row ? "저장" : "추가"}
            </button>
            {dirty && (
              <button type="button" className="a-btn a-btn-ghost" onClick={() => setF(initial)}>
                되돌리기
              </button>
            )}
            {dirty && draft.savedAt && <span className="a-cap">임시저장됨</span>}
            {row && (
              <button
                type="button"
                className="a-btn a-btn-ghost a-btn-del"
                disabled={busy}
                onClick={() =>
                  ask({
                    title: `${row.name}을(를) 삭제할까요?`,
                    desc: "삭제하면 행사·프로그램까지 모두 사라지고 되돌릴 수 없어요. 잠시 내리려면 숨김을 쓰세요.",
                    label: "삭제",
                    tone: "danger",
                    run: () => run(() => deletePlace(row.id), "삭제했어요"),
                  })
                }
              >
                <Trash2 size={14} /> 삭제
              </button>
            )}
          </div>
        </div>
        <aside className="a-card">
          <p className="a-preview-label">미리보기</p>
          <article className="a-preview">
            <div className="a-preview-hero" style={f.photos?.[0] ? { backgroundImage: `url("${f.photos[0]}")` } : undefined} />
            <div className="a-preview-body">
              <div className="tags" style={{ marginBottom: 8 }}>
                <span>{regionNameById(f.regionId) || "지역"}</span>
                <span>{f.venueKind ?? "명상지"}</span>
              </div>
              <h4>{f.name || "이름"}</h4>
              <p>{plainText(f.shortDescription) || "한 줄 소개"}</p>
              {f.address && (
                <p style={{ color: "#888", fontSize: 12 }}>
                  <MapPin size={11} /> {f.address}
                </p>
              )}
              {f.admissionFee && <p style={{ fontSize: 12 }}>💳 {plainText(f.admissionFee)}</p>}
              {!!f.facilities?.length && (
                <p style={{ fontSize: 12, color: "#888" }}>
                  시설 {f.facilities.length}개
                </p>
              )}
              {program && (
                <div style={{ marginTop: 12, paddingTop: 12, borderTop: "1px solid #eee" }}>
                  <b style={{ fontSize: 14 }}>{program.title || "제목 없음"}</b>
                  <p style={{ color: "#888", fontSize: 12 }}>{formatProgramPeriod(program.startDate, program.endDate) ?? "상시"}</p>
                  {program.price != null && <p style={{ fontSize: 13 }}>{program.price.toLocaleString("ko-KR")}원</p>}
                  <p>{plainText(program.bodyFromVenue)}</p>
                </div>
              )}
            </div>
          </article>
        </aside>
      </div>
    </EditorDialog>
  );
}
