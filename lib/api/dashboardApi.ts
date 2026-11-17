import { apiRequest, fetchAllPages } from "@/lib/api/client";
import { getMeApi } from "@/lib/api/authApi";
import { mockDashboardSummary } from "@/lib/mocks/dashboardMock";
import { ApiAcademicYear, ApiHeadmasterDashboard } from "@/lib/types/apiModelType";
import { ApiResult } from "@/lib/types/apiType";
import { DashboardSummary } from "@/lib/types/dashboardType";
import { isMockEnabled, mockDelay } from "@/lib/utils/mock";

// Ringkasan dashboard Kepala Sekolah. GET /dashboard/headmaster (Contract
// v1.3) memuat total_siswa, total_guru, dan total_rombel; nama sekolah dari
// /auth/me dan tahun ajaran aktif dari /academic-years.
export async function getDashboardSummaryApi(): Promise<ApiResult<DashboardSummary>> {
  if (isMockEnabled()) {
    await mockDelay();
    return { ok: true, status: 200, data: mockDashboardSummary };
  }

  const [dashboard, me, years] = await Promise.all([
    apiRequest<ApiHeadmasterDashboard>("/dashboard/headmaster"),
    getMeApi(),
    fetchAllPages<ApiAcademicYear>("/academic-years"),
  ]);

  if (!dashboard.ok) return dashboard;
  if (!me.ok) return me;
  if (!years.ok) return years;

  const rombels = dashboard.data.rombels;

  return {
    ok: true,
    status: 200,
    data: {
      school_name: me.data.school?.name ?? "-",
      active_academic_year: years.data.find((year) => year.is_active)?.name ?? "Belum ada tahun ajaran aktif",
      total_class_groups: dashboard.data.total_rombel ?? rombels.length,
      total_teachers: dashboard.data.total_guru ?? 0,
      total_students:
        dashboard.data.total_siswa ?? rombels.reduce((sum, rombel) => sum + rombel.student_count, 0),
    },
  };
}
