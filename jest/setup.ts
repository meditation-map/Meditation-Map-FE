// 모든 테스트 공통: 기기 저장소(AsyncStorage)는 메모리 가짜로 — 포인트 색(useAccent)이 모드 저장소를 읽어 대부분의 화면이 닿는다
jest.mock("@react-native-async-storage/async-storage", () =>
  jest.requireActual("@react-native-async-storage/async-storage/jest/async-storage-mock")
);
