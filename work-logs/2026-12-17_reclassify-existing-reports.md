# 기존 보고서에 새 계정 분류 기준 적용

**날짜:** 2026-12-17

---

## 요구 사항

2026-12-16에 반영한 계정과목 분류표 기준을 기존 보고서에도 적용.

---

## 변경 대상

코드 변경 없음. DB 데이터 일회성 갱신.

- `finance_rows.type`: `수수료수익` 6행 (`expense` → `non_op_income`)
- `reports`: 해당 보고서 1건의 합계 재계산

---

## 적용 기준

- 직전 분류기와 새 분류기의 결과가 다른 계정만 대상
- 저장값이 업로드 당시 분류기의 결과와 다르면 직접 수정한 값으로 보고 유지
- 변경 전 값은 저장소 밖에 JSON으로 백업

## 제외 항목

`재료비` 계열의 `cogs` → `mfg_cost`는 2026-06-24 변경분이며, 손익계산서와 `CalcPLSummary`가 `mfg_cost`를 반영하지 않아 적용하지 않음.

---

## 검증

| 항목 | 결과 |
|---|---|
| 적용 전 미리보기 (DB 변경 없음) | ✅ 보고서 1건, 6행 |
| 적용 후 재조회 | ✅ 남은 변경 대상 0건 |

---

## 확인된 별도 문제 (미수정)

- 원가·비용을 음수로 기록한 파일은 `CalcPLSummary`에서 차감이 아니라 가산됨
- `mfg_cost`가 손익 계산에 반영되지 않음
- `report_id`가 없는 `finance_rows` 행이 DB에 남아 있음

---

# 음수 비용 가산 오류와 제조원가 누락 수정

## 요구 사항

비용을 음수로 적은 파일의 이익 계산 오류와, 제조원가가 손익에서 빠지는 문제 수정.

## 변경 파일

- `lib/financeAggregation.ts`: `NormalizeCostSign` 추가
- `lib/aggregator.ts`: `IsCogs`, `plTypes` 추가, `CalcPLSummary` 부호 통일
- `IncomeStatementView.tsx`, `DashboardView.tsx`, `ReportViewer.tsx`, `AnalyticsDashboard.tsx`, `reportExcelExport.ts`

## 수정 기준

- 비용(매출원가·제조원가·판관비·영업외비용) 합계가 음수인 파일은 계산 시 비용 부호를 뒤집음
- DB의 원본 금액은 변경하지 않음. 환급·취소 행은 계속 차감됨
- 제조원가는 손익계산서의 매출원가에 포함. 제조원가명세서는 그대로

## 검증

| 항목 | 결과 |
|---|---|
| 예제 계산 (음수·양수 표기, 환급, 제조원가) | ✅ 통과 |
| `tsc --noEmit`, `npm run build` | ✅ 통과 |
| ESLint | 기존 12건 그대로, 신규 없음 |
| 배포 (`806bdc9`) | ✅ success |
| 기존 보고서 합계 재계산 | ✅ 3건 갱신, 재조회 시 추가 변화 없음 |
| 로그인 후 화면 확인 | 미실시 |

## 남은 작업 (DB 제약조건)

`finance_rows_type_check` 제약조건이 `mfg_cost`를 거부함. 재료비 계열이 있는 파일은 업로드가 실패하고, 기존 28행도 변경하지 못함. Supabase SQL Editor에서 아래를 실행해야 함.

```sql
alter table public.finance_rows
  drop constraint finance_rows_type_check,
  add constraint finance_rows_type_check check (type in (
    'revenue', 'cogs', 'mfg_cost', 'expense', 'non_op_income',
    'non_op_expense', 'asset', 'liability', 'equity', 'other'
  ));
```
