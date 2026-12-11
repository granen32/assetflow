/** BE 응답 계약과 일치하는 기능별 타입. */
export type AccountType = "CHECKING" | "SAVINGS" | "CASH";
export type Account = {
  id: number;
  memberId: number;
  name: string;
  type: AccountType;
  balance: string;
  currency: string;
};
