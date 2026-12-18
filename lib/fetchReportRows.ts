import type { SupabaseClient } from "@supabase/supabase-js";
import type { FinanceRow } from "@/types/finance";

const pageSize = 1000;

// 보고서의 전체 행을 조회. Supabase는 한 번에 일부만 반환하므로 총 개수만큼 나눠서 읽는다
export async function FetchReportRows(
  supabase: SupabaseClient,
  reportId: string,
  userId: string,
): Promise<{ rows: FinanceRow[]; error: string | null }> {
  const rows: FinanceRow[] = [];
  let total = Infinity;

  while (rows.length < total) {
    const { data, count, error } = await supabase
      .from("finance_rows")
      .select("date, account, amount, type", { count: "exact" })
      .eq("report_id", reportId)
      .eq("user_id", userId)
      .order("date", { ascending: true })
      .order("id") // 같은 날짜의 행이 페이지 사이에서 중복·누락되지 않도록
      .range(rows.length, rows.length + pageSize - 1);

    if (error) return { rows: [], error: error.message };
    if (data.length === 0) break;
    rows.push(...(data as FinanceRow[]));
    total = count ?? rows.length;
  }

  return { rows, error: null };
}
