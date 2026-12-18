import { CreateClient } from "@/lib/supabase/server";
import { FetchReportRows } from "@/lib/fetchReportRows";
import { NextResponse } from "next/server";

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ reportId: string }> }
) {
  const { reportId } = await params;
  const supabase = await CreateClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { rows, error } = await FetchReportRows(supabase, reportId, user.id);
  if (error) return NextResponse.json({ error }, { status: 500 });
  return NextResponse.json({ rows });
}
