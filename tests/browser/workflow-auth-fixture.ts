export function useAuth() {
  return { canRecruitment: true, canRecruitmentUpdate: true };
}
// Realtime transport is outside this isolated UI test; direct DB tests exercise authorization.
export function useRealtimeRefresh() { return "offline"; }
