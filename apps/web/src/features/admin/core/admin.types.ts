export type {
  AdminImpactsExporter,
  AdminUserSummary,
  AdminUserTimelineEvent,
  GetAdminDashboardStatsResponseDto as AdminDashboardStats,
  GetAdminUserResponseDto as AdminUserActivity,
  ListAdminImpactsExportersResponseDto as AdminImpactsExportersList,
  ListAdminUsersResponseDto as AdminUsersList,
} from "shared";

type LoadingState = "idle" | "loading" | "success" | "error";

export type AdminLoadingState = LoadingState | "forbidden";
