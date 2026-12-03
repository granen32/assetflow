ALTER TABLE financial_transactions ADD COLUMN version BIGINT NOT NULL DEFAULT 0;

-- 최초 성공 응답을 저장해 네트워크 재시도가 거래를 다시 만들지 않게 한다.
CREATE TABLE ledger_operations (
    id BIGSERIAL PRIMARY KEY,
    member_id BIGINT NOT NULL REFERENCES members(id),
    request_id UUID NOT NULL,
    fingerprint VARCHAR(64) NOT NULL,
    response_json TEXT NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL,
    CONSTRAINT uk_ledger_operation_request UNIQUE (member_id, request_id)
);
CREATE INDEX idx_financial_transactions_transfer ON financial_transactions(transfer_id);
