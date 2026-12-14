/**
 * 이력 항목(학위·자격증·경력) 편집 규칙 — 웹 CredentialListField 와 같은 저장 형식.
 * 항목 하나 = 제목 + 내용 한 쌍이고, 저장할 때는 "제목 · 내용" 한 줄로 합친다.
 */

/** 제목과 내용을 한 줄로 합칠 때 쓰는 구분자. 공개 화면에는 이 형태 그대로 나간다. */
export const CREDENTIAL_SEPARATOR = " · ";
/** 서버가 항목 하나를 120자까지 받으므로 둘을 합쳐도 넘지 않게 잡았다. */
export const CREDENTIAL_TITLE_MAX = 60;
export const CREDENTIAL_DETAIL_MAX = 55;
export const CREDENTIAL_MAX_ROWS = 20;

export interface CredentialRow {
  title: string;
  detail: string;
}

const EMPTY_ROW: CredentialRow = { title: "", detail: "" };

export function decodeCredentials(values: string[]): CredentialRow[] {
  return values.map((raw) => {
    const at = raw.indexOf(CREDENTIAL_SEPARATOR);
    if (at < 0) return { title: raw, detail: "" };
    return { title: raw.slice(0, at), detail: raw.slice(at + CREDENTIAL_SEPARATOR.length) };
  });
}

export function encodeCredentials(rows: CredentialRow[]): string[] {
  return rows
    .map(({ title, detail }) => {
      const t = title.trim();
      const d = detail.trim();
      if (!t) return d;
      if (!d) return t;
      return `${t}${CREDENTIAL_SEPARATOR}${d}`;
    })
    .filter(Boolean);
}

/** 편집 시작 행 — 값이 없으면 빈 줄 하나 */
export function initialRows(values: string[]): CredentialRow[] {
  const decoded = decodeCredentials(values);
  return decoded.length > 0 ? decoded : [{ ...EMPTY_ROW }];
}

export function patchRow(rows: CredentialRow[], index: number, key: keyof CredentialRow, text: string): CredentialRow[] {
  return rows.map((row, i) => (i === index ? { ...row, [key]: text } : row));
}

/** 줄 삭제. 마지막 한 줄을 지우면 빈 줄 하나를 남긴다. */
export function removeRow(rows: CredentialRow[], index: number): CredentialRow[] {
  const next = rows.filter((_, i) => i !== index);
  return next.length > 0 ? next : [{ ...EMPTY_ROW }];
}

/** 줄 추가. 최대 줄 수를 넘기면 그대로 둔다. */
export function addRow(rows: CredentialRow[]): CredentialRow[] {
  if (rows.length >= CREDENTIAL_MAX_ROWS) return rows;
  return [...rows, { ...EMPTY_ROW }];
}
