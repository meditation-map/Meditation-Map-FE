import { create } from "zustand";

/** 관리자 화면 하단 토스트. 같은 문구를 다시 띄워도 stamp 가 바뀌어 다시 재생된다 */
export const useAdminToast = create<{ text: string; stamp: number }>(() => ({ text: "", stamp: 0 }));

export const adminToast = (text: string) => useAdminToast.setState({ text, stamp: Date.now() });
