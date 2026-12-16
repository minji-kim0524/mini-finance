import type { AccountType } from '@/types/finance';

// K-IFRS 제조원가명세서 해당 계정과목 (cogs 체크 이전에 먼저 분류)
const mfgCostKeywords = [
  // 재료비
  '원재료비', '부재료비', '재료비', '직접재료비',
  // 노무비
  '노무비', '직접노무비', '기타노무비',
  // 제조경비
  '외주가공비', '외주비', '제조경비', '기타제조경비', '제조간접비',
  '공장임차료', '공장전력비', '공장전기료', '공장수도료', '공장가스비',
  '제조감가상각', '공장감가상각',
  '공장소모품', '공장보험료', '공장수선비',
];

const cogsKeywords = [
  '매출원가', '상품원가', '제품원가', '공사원가', '분양원가',
  '매입', '원가',
  '재료비', '원재료', '부재료', '노무비', '외주비', '외주가공비',
  '제조원가', '생산원가',
];

// 자산: COGS 다음, REVENUE·EXPENSE 이전에 체크 (감가상각누계액 등 오분류 방지)
const assetKeywords = [
  // 현금·예금
  '현금', '보통예금', '당좌예금', '정기예금', '정기적금', '외화예금',
  // 채권·미수
  '매출채권', '받을어음', '외상매출금', '미수금', '미수수익',
  // 선급·대여
  '선급금', '선급비용', '단기대여금', '장기대여금',
  // 재고
  '재고자산', '재공품', '저장품',
  // 유형자산
  '토지', '건물', '구축물', '기계장치', '차량운반구', '공구와기구',
  // 무형자산
  '영업권', '특허권', '실용신안권', '상표권', '개발비',
  // 장기자산
  '임차보증금', '전세보증금',
  // 차감계정 (누계액은 expense의 '감가상각'과 구분)
  '감가상각누계액',
];

// 미지급·선수 계정: '급여', '임대료' 등 다른 분류의 키워드가 섞여 있어 가장 먼저 체크
const accruedLiabilityKeywords = [
  '미지급', '선수금', '선수수익', '선수임대', '선수이자',
];

// 부채: '매입'(cogs)이 포함된 계정이 있어 COGS 이전에 체크
const liabilityKeywords = [
  // 매입채무
  '매입채무', '지급어음', '외상매입금',
  // 예수
  '예수금', '부가세예수금',
  // 차입금·사채
  '차입금', '유동성장기부채', '사채',
  // 충당부채 (퇴직급여 expense보다 먼저 잡아야 함)
  '퇴직급여충당부채', '퇴직충당금', '충당부채',
  // 임대보증금 (임차보증금과 구분)
  '임대보증금',
];

const equityKeywords = [
  '자본금', '자본잉여금', '주식발행초과금',
  '이익잉여금', '결손금',
  '기타포괄손익', '자기주식',
];

// 영업외손익: '사채'(부채), '수수료'(판관비) 등이 포함된 계정이 있어 해당 분류보다 먼저 체크
const nonOpIncomeKeywords = [
  '이자수익', '배당수익', '배당금수익',
  '수수료수익', '임대수익', '임대료수익',
  '외환차익', '외화환산이익',
  '유가증권처분이익', '투자자산처분이익', '유형자산처분이익',
  '대손충당금환입', '법인세환급',
  '사채상환이익', '보험차익', '자산수증이익', '채무면제이익',
  '잡이익', '잡수입',
];

const nonOpExpenseKeywords = [
  '이자비용', '금융비용', '사채이자', '차입금이자',
  '기부금',
  '외환차손', '외화환산손실',
  '유가증권처분손실', '투자자산처분손실', '유형자산처분손실',
  '잡손실',
];

const revenueKeywords = [
  '매출액', '상품매출', '제품매출', '공사매출', '분양매출', '매출',
  '용역수익', '서비스수익',
  '로열티수익', '수강료수익', '수탁수익',
  '영업수익', '공사수익', '도급수익',
  '수입',
];

const expenseKeywords = [
  '급여', '임금', '급료', '상여금', '성과급', '퇴직급여', '퇴직금',
  '복리후생', '복리후생비', '식대', '교통비',
  '임차료', '지급임차료', '렌탈료', '리스료',
  '광고비', '광고선전비', '마케팅비', '판촉비', '홍보비',
  '접대비', '교제비', '회의비',
  '통신비', '인터넷비', '소프트웨어', '전산비',
  '소모품', '소모품비', '비품', '사무용품',
  '감가상각', '상각비', '무형자산상각', '대손상각',
  '보험료', '산재보험', '고용보험', '건강보험', '국민연금',
  '수수료', '지급수수료', '자문료', '용역비', '컨설팅비', '법무비', '세무비',
  '세금과공과', '공과금', '부가세',
  '운반비', '운송비', '택배비', '물류비',
  '수도광열비', '전기료', '전기요금', '수도료', '가스비',
  '교육비', '훈련비', '연수비',
  '도서비', '인쇄비', '도서인쇄비',
  '여비', '출장비', '여비교통비',
  '수선비', '유지보수비', '유지비',
  '판매비', '판관비', '영업비용',
  '잡비',
];

export function ClassifyAccount(account: string): AccountType {
  if (accruedLiabilityKeywords.some((kw) => account.includes(kw))) return 'liability';
  // '임대료'는 정확히 일치할 때만 수익 ('지급임대료' 등 비용 계정 제외)
  if (account.trim() === '임대료' || nonOpIncomeKeywords.some((kw) => account.includes(kw))) return 'non_op_income';
  if (nonOpExpenseKeywords.some((kw) => account.includes(kw))) return 'non_op_expense';
  if (liabilityKeywords.some((kw) => account.includes(kw))) return 'liability';
  if (mfgCostKeywords.some((kw) => account.includes(kw))) return 'mfg_cost';
  if (cogsKeywords.some((kw) => account.includes(kw))) return 'cogs';
  if (assetKeywords.some((kw) => account.includes(kw))) return 'asset';
  if (equityKeywords.some((kw) => account.includes(kw))) return 'equity';
  if (revenueKeywords.some((kw) => account.includes(kw))) return 'revenue';
  if (expenseKeywords.some((kw) => account.includes(kw))) return 'expense';
  return 'other';
}
