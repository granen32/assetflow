"use client";
import ModalFrame from "@/core/components/ModalFrame";
import type { useTransactionWorkspace } from "../controller/use-transaction-workspace";
type TransactionEditorDialogProps = Pick<ReturnType<typeof useTransactionWorkspace>, "eligible" | "account" | "accountId" | "error" | "setError" | "mode" | "setMode" | "editing" | "transferEditing" | "type" | "setType" | "amount" | "setAmount" | "occurredAt" | "setOccurredAt" | "memo" | "setMemo" | "destination" | "setDestination" | "busy" | "save">;
export default function TransactionEditorDialog({
  eligible,
  account,
  accountId,
  error,
  setError,
  mode,
  setMode,
  editing,
  transferEditing,
  type,
  setType,
  amount,
  setAmount,
  occurredAt,
  setOccurredAt,
  memo,
  setMemo,
  destination,
  setDestination,
  busy,
  save
}: TransactionEditorDialogProps) {
  return (mode && <ModalFrame labelledBy="ledger-title" busy={busy} onClose={() => { setMode(null); setError(""); }}>
    <div className="modal-heading">
      <h2 id="ledger-title">{mode === "transfer" ? transferEditing ? "이체 수정" : "계좌 이체" : editing ? "거래 수정" : "거래 등록"}</h2>
      <button
        className="icon-button"
        aria-label="닫기"
        disabled={busy}
        onClick={() => { setMode(null); setError(""); }}
      >×</button>
    </div>
    <form className="modal-form" onSubmit={save}>
      <fieldset className="form-fields" disabled={busy}>
        {error && <div className="error-banner" role="alert">{error}</div>}
        {mode === "transaction" ? <label>거래 유형<select value={type} onChange={event => setType(event.target.value as "INCOME" | "EXPENSE")}>
          <option value="EXPENSE">지출</option>
          <option value="INCOME">수입</option>
        </select>
        </label> : transferEditing ? <p>이체 계좌는 변경할 수 없습니다. 금액·일시·메모를 함께 수정합니다.</p> : <>
          <p>출금 계좌: {account?.name}</p>
          <label>입금 계좌<select required value={destination || ""} onChange={event => setDestination(Number(event.target.value))}>
            <option value="" disabled>입금 계좌 선택</option>{eligible.filter(item => item.id !== accountId).map(item => <option key={item.id} value={item.id}>{item.name}</option>)}</select>
          </label>
        </>}
        <label>금액 (KRW)<input
          inputMode="decimal"
          placeholder="0.00"
          value={amount}
          onChange={event => setAmount(event.target.value)}
          required
          maxLength={20}
        />
        </label>
        <label>발생 일시 (현재 기기 시간)<input
          type="datetime-local"
          value={occurredAt}
          onChange={event => setOccurredAt(event.target.value)}
          required
        />
        </label>
        <label>메모<input value={memo} maxLength={500} onChange={event => setMemo(event.target.value)} />
        </label>
        <p className="muted">잔액이 부족하면 저장할 수 없습니다. 이체는 두 계좌에 함께 반영됩니다.</p>
        <div className="modal-actions">
          <button type="button" className="outline-button" onClick={() => { setMode(null); setError(""); }}>취소</button>
          <button className="primary-button" type="submit">{busy ? "저장 중..." : "저장"}</button>
        </div>
      </fieldset>
    </form>
  </ModalFrame>);
}
