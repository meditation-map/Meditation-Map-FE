import { Search } from "lucide-react";
import { useCallback, useEffect, useState } from "react";

import { useAuthStore } from "@/stores/authStore";

import { ConfirmDialog } from "../components/ui/ConfirmDialog";
import { ErrorCard } from "../components/ui/ErrorCard";
import { adminToast } from "../hooks/useAdminToast";
import { errorText, useLoad } from "../hooks/useLoad";
import { listMembers, setMemberRole, type AdminMember, type MemberRole } from "../services/adminRepository";
import { useAdminDemo } from "../services/demoMode";
import { DEMO_USER_ID } from "../services/demoRepository";
import { reveal } from "../utils/reveal";

const ROLE: Record<MemberRole, { label: string; badge: string; desc: string }> = {
  MEMBER: { label: "일반", badge: "", desc: "운영실에 들어올 수 없어요." },
  ADMIN: { label: "운영", badge: "b-blue", desc: "명상지·전문가·관심사·배너·공지를 관리할 수 있어요." },
  DEVELOPER: { label: "개발", badge: "b-amber", desc: "운영 권한에 더해 회원 권한까지 바꿀 수 있어요." },
};
const ORDER: MemberRole[] = ["MEMBER", "ADMIN", "DEVELOPER"];
const day = (iso: string) => iso.slice(0, 10).replaceAll("-", ".");

/** 회원·권한 — DEVELOPER 전용. 서버 트리거가 다시 한 번 막는다(본인 변경 불가, 개발자만 변경) */
export default function MembersPage() {
  const demo = useAdminDemo((s) => s.on);
  const authId = useAuthStore((s) => s.userId);
  const myId = demo ? DEMO_USER_ID : authId;

  const [query, setQuery] = useState("");
  const [search, setSearch] = useState("");
  useEffect(() => {
    const id = setTimeout(() => setSearch(query.trim()), 300);
    return () => clearTimeout(id);
  }, [query]);

  const { data, error, reload, setData } = useLoad(() => listMembers(search), [search]);
  const [ask, setAsk] = useState<{ member: AdminMember; to: MemberRole } | null>(null);
  const [busy, setBusy] = useState(false);
  const cancel = useCallback(() => setAsk(null), []);

  if (!data) return <ErrorCard error={error} reload={reload} />;

  const confirm = async () => {
    if (!ask || busy) return;
    setBusy(true);
    try {
      await setMemberRole(ask.member.id, ask.to);
      setData(data.map((m) => (m.id === ask.member.id ? { ...m, role: ask.to } : m)));
      adminToast(`${ask.member.name ?? ask.member.email ?? "회원"}님을 ${ROLE[ask.to].label} 권한으로 바꿨어요.`);
    } catch (e) {
      adminToast(errorText(e, "바꾸지 못했어요."));
      void reload();
    } finally {
      setAsk(null);
      setBusy(false);
    }
  };
  const staff = data.filter((m) => m.role !== "MEMBER").length;

  return (
    <>
      <div {...reveal(0)} className="a-members-bar rv">
        <label className="a-members-search">
          <Search size={15} />
          <input value={query} placeholder="이름·이메일로 찾기" aria-label="회원 검색" onChange={(e) => setQuery(e.target.value)} />
        </label>
        <p className="a-cap">
          {search ? `검색 결과 ${data.length}명` : `최근 가입 ${data.length}명`} · 직원 {staff}명
        </p>
      </div>
      <div {...reveal(1)} className="rv">
        <div className="a-card" style={{ overflowX: "auto" }}>
          <table className="a-table">
            <thead>
              <tr>
                <th>이름</th>
                <th>이메일</th>
                <th>가입일</th>
                <th>권한</th>
                <th aria-label="권한 바꾸기" />
              </tr>
            </thead>
            <tbody>
              {data.map((m) => {
                const me = m.id === myId;
                return (
                  <tr key={m.id}>
                    <td>
                      <b>{m.name ?? "이름 없음"}</b>
                      {me && <span className="a-members-me">나</span>}
                    </td>
                    <td>{m.email ?? "-"}</td>
                    <td>{day(m.joinedAt)}</td>
                    <td>
                      {m.role === "MEMBER" ? (
                        <span className="a-members-none">일반</span>
                      ) : (
                        <span className={`a-badge ${ROLE[m.role].badge}`}>{ROLE[m.role].label}</span>
                      )}
                    </td>
                    <td className="a-members-action">
                      {me ? (
                        <span className="a-cap">내 권한은 바꿀 수 없어요</span>
                      ) : (
                        <select
                          className="a-input"
                          style={{ width: 120 }}
                          value={m.role}
                          aria-label={`${m.name ?? "회원"} 권한`}
                          onChange={(e) => setAsk({ member: m, to: e.target.value as MemberRole })}
                        >
                          {ORDER.map((r) => (
                            <option key={r} value={r}>
                              {ROLE[r].label} ({r})
                            </option>
                          ))}
                        </select>
                      )}
                    </td>
                  </tr>
                );
              })}
              {!data.length && (
                <tr>
                  <td colSpan={5} style={{ textAlign: "center", padding: 30 }}>
                    {search ? "찾는 회원이 없어요" : "아직 가입한 회원이 없어요"}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        <p className="a-cap a-members-note">
          운영(ADMIN)은 콘텐츠만 관리하고, 개발(DEVELOPER)은 회원 권한까지 바꿀 수 있어요. 내 권한은 다른 개발자만 바꿀 수 있어요.
        </p>
      </div>

      <ConfirmDialog
        open={ask !== null}
        title={ask ? `${ROLE[ask.to].label} 권한으로 바꿀까요?` : ""}
        confirmLabel={busy ? "처리 중…" : "바꾸기"}
        tone={ask?.to === "MEMBER" ? "danger" : "primary"}
        onConfirm={() => void confirm()}
        onCancel={cancel}
      >
        {ask && (
          <>
            <p>{ROLE[ask.to].desc}</p>
            <dl>
              <dt>이름</dt>
              <dd>{ask.member.name ?? "-"}</dd>
              <dt>이메일</dt>
              <dd>{ask.member.email ?? "-"}</dd>
              <dt>지금 권한</dt>
              <dd>{ROLE[ask.member.role].label}</dd>
            </dl>
          </>
        )}
      </ConfirmDialog>
    </>
  );
}
