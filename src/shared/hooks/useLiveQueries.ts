import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import * as dbApi from "../../api/endpoints/dashboard";
import * as acApi from "../../api/endpoints/accounts";
import * as hrApi from "../../api/endpoints/hr";

// ==========================================
// 1. Dashboard Query Hooks
// ==========================================
export function useDashboardKpis(enabled: boolean = true) {
  return useQuery({
    queryKey: ["dashboard-kpis"],
    queryFn: () => dbApi.getDashboardKpis(),
    enabled,
  });
}

export function useGlobalActivity(enabled: boolean = true) {
  return useQuery({
    queryKey: ["global-activity"],
    queryFn: () => dbApi.getGlobalActivity(),
    enabled,
  });
}

export function useActionItems(type: "missing-documents" | "stage-changed" | "incomplete-records" | "allocation-status", enabled: boolean = true) {
  return useQuery({
    queryKey: ["action-items", type],
    queryFn: () => dbApi.getActionItems(type),
    enabled,
  });
}

export function useStageDistribution(enabled: boolean = true) {
  return useQuery({
    queryKey: ["stage-distribution"],
    queryFn: () => dbApi.getStageDistribution(),
    enabled,
  });
}

export function useDashboardBriefing(enabled: boolean = true) {
  return useQuery({
    queryKey: ["dashboard-briefing"],
    queryFn: () => dbApi.getDashboardBriefing(),
    enabled,
    staleTime: 5 * 60 * 1000, // 5 min cache for briefings
  });
}

// ==========================================
// 2. Notifications Hooks (Polling 30s)
// ==========================================
export function useNotifications() {
  return useQuery({
    queryKey: ["notifications-list"],
    queryFn: () => dbApi.getNotifications(),
    refetchInterval: 30 * 1000, // Poll every 30s per §10 instructions
    refetchOnWindowFocus: true,
  });
}

export function useMarkNotificationReadMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: dbApi.markNotificationRead,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["notifications-list"] });
    },
  });
}

// ==========================================
// 3. Approvals Hooks (Management page overrides)
// ==========================================
export function useApprovals(status: "pending" | "approved" | "rejected" = "pending") {
  return useQuery({
    queryKey: ["approvals-list", status],
    queryFn: () => dbApi.getApprovals(status),
  });
}

export function useApproveItemMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, reason }: { id: string; reason?: string }) =>
      dbApi.approveItem(id, reason),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["approvals-list"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard-kpis"] });
      queryClient.invalidateQueries({ queryKey: ["clients-list"] });
    },
  });
}

export function useRejectItemMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, reason }: { id: string; reason: string }) =>
      dbApi.rejectItem(id, reason),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["approvals-list"] });
    },
  });
}

// ==========================================
// 4. Accounts Query Hooks
// ==========================================
export function useAccountsKpis(enabled: boolean = true) {
  return useQuery({
    queryKey: ["accounts-kpis"],
    queryFn: () => acApi.getAccountsKpis(),
    enabled,
  });
}

export function useAccountsLedger(enabled: boolean = true) {
  return useQuery({
    queryKey: ["accounts-ledger"],
    queryFn: () => acApi.getAccountsLedger(),
    enabled,
  });
}

export function useRiskRegister(enabled: boolean = true) {
  return useQuery({
    queryKey: ["risk-register"],
    queryFn: () => acApi.getRiskRegister(),
    enabled,
  });
}

export function useAccountsCommissions(enabled: boolean = true) {
  return useQuery({
    queryKey: ["accounts-commissions"],
    queryFn: () => acApi.getAccountsCommissions(),
    enabled,
  });
}

export function useAccountsRoiPayouts(enabled: boolean = true) {
  return useQuery({
    queryKey: ["accounts-roi-payouts"],
    queryFn: () => acApi.getAccountsRoiPayouts(),
    enabled,
  });
}

// ==========================================
// 5. Sales Query Hooks
// ==========================================
export function useSalesLeaderboard(enabled: boolean = true) {
  return useQuery({
    queryKey: ["sales-leaderboard"],
    queryFn: () => acApi.getSalesLeaderboard(),
    enabled,
  });
}

export function useSalesCommissions(enabled: boolean = true) {
  return useQuery({
    queryKey: ["sales-commissions"],
    queryFn: () => acApi.getSalesCommissions(),
    enabled,
  });
}

// ==========================================
// 6. Marketing Query Hooks
// ==========================================
export function useMarketingSummary(enabled: boolean = true) {
  return useQuery({
    queryKey: ["marketing-summary"],
    queryFn: () => acApi.getMarketingSummary(),
    enabled,
  });
}

export function useAccountsAudits(type?: string, enabled: boolean = true) {
  return useQuery({
    queryKey: ["accounts-audits", type],
    queryFn: () => acApi.getAccountsAudits(type),
    enabled,
  });
}

export function useLogAccountsAuditMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: acApi.logAccountsAudit,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["accounts-audits"] });
      queryClient.invalidateQueries({ queryKey: ["accounts-kpis"] });
      queryClient.invalidateQueries({ queryKey: ["accounts-roi-payouts"] });
      queryClient.invalidateQueries({ queryKey: ["accounts-commissions"] });
    },
  });
}

export function useReleaseSalesPayoutMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: acApi.releaseSalesPayout,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["accounts-commissions"] });
      queryClient.invalidateQueries({ queryKey: ["sales-commissions"] });
      queryClient.invalidateQueries({ queryKey: ["accounts-ledger"] });
      queryClient.invalidateQueries({ queryKey: ["accounts-audits"] });
    },
  });
}

export function useMarketingLeads(enabled: boolean = true) {
  return useQuery({
    queryKey: ["marketing-leads"],
    queryFn: () => acApi.getMarketingLeads(),
    enabled,
  });
}

export function useMarketingCampaigns(enabled: boolean = true) {
  return useQuery({
    queryKey: ["marketing-campaigns"],
    queryFn: () => acApi.getMarketingCampaigns(),
    enabled,
  });
}

export function useCreateMarketingCampaignMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: acApi.createMarketingCampaign,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["marketing-campaigns"] });
      queryClient.invalidateQueries({ queryKey: ["marketing-summary"] });
      queryClient.invalidateQueries({ queryKey: ["marketing-leads"] });
      queryClient.invalidateQueries({ queryKey: ["marketing-kpis"] });
    },
  });
}

export function useMarketingKpis(enabled: boolean = true) {
  return useQuery({
    queryKey: ["marketing-kpis"],
    queryFn: () => acApi.getMarketingKpis(),
    enabled,
  });
}



// ==========================================
// 7. HR Query Hooks
// ==========================================
export function useHrStaffList() {
  return useQuery({
    queryKey: ["hr-staff-list"],
    queryFn: () => hrApi.getHrStaffList(),
  });
}

export function useCreateHrStaffMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: hrApi.createHrStaff,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["hr-staff-list"] });
    },
  });
}

export function useUpdateHrStaffAppraisalMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, appraisalStatus, appraisalRating }: { id: string; appraisalStatus: string; appraisalRating: number }) =>
      hrApi.updateHrStaffAppraisal(id, { appraisalStatus, appraisalRating }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["hr-staff-list"] });
    },
  });
}

export function useRequestHrLeaveMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: hrApi.requestHrLeave,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["hr-staff-list"] });
    },
  });
}

export function usePatchHrLeaveStatusMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, status }: { id: string; status: "Approved" | "Rejected" }) =>
      hrApi.patchHrLeaveStatus(id, status),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["hr-staff-list"] });
    },
  });
}

export function usePatchHrStaffOnboardingDocMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, docKey, status }: { id: string; docKey: string; status: boolean }) =>
      hrApi.patchHrStaffOnboardingDoc(id, docKey, status),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["hr-staff-list"] });
    },
  });
}

export function useProjects(enabled: boolean = true) {
  return useQuery({
    queryKey: ["projects"],
    queryFn: () => dbApi.getProjects(),
    enabled,
  });
}
