import { CreateClient } from "@/lib/supabase/server";
import { GetSupabaseAdmin } from "@/lib/supabase/admin";
import { CalcPLSummary } from "@/lib/aggregator";
import { FetchReportRows } from "@/lib/fetchReportRows";
import { NextResponse } from "next/server";
import type { AccountType } from "@/types/finance";

// 보고서의 전체 행으로 합계를 다시 계산해 저장. 실패하면 에러 메시지 반환
async function UpdateReportTotals(reportId: string, userId: string): Promise<string | null> {
  const { rows, error: rowsError } = await FetchReportRows(await CreateClient(), reportId, userId);
  if (rowsError) return rowsError;

  const summary = CalcPLSummary(rows);
  // reports는 수정 권한(RLS)에 의존하지 않도록 관리자 클라이언트 사용. 소유자 조건 필수
  const { error } = await GetSupabaseAdmin()
    .from("reports")
    .update({
      total_revenue: summary.totalRevenue,
      gross_profit: summary.grossProfit,
      operating_profit: summary.operatingProfit,
    })
    .eq("id", reportId)
    .eq("user_id", userId);
  return error?.message ?? null;
}

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ reportId: string }> }
) {
  const { reportId } = await params;
  const supabase = await CreateClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json() as { account: string; type: AccountType };
  if (!body.account || !body.type) {
    return NextResponse.json({ error: "account and type required" }, { status: 400 });
  }

  const { error, count } = await supabase
    .from("finance_rows")
    .update({ type: body.type }, { count: "exact" })
    .eq("report_id", reportId)
    .eq("user_id", user.id)
    .eq("account", body.account);

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  if (!count) return NextResponse.json({ error: "수정된 행이 없습니다." }, { status: 404 });

  const totalsError = await UpdateReportTotals(reportId, user.id);
  if (totalsError) return NextResponse.json({ error: totalsError }, { status: 500 });
  return NextResponse.json({ ok: true });
}
