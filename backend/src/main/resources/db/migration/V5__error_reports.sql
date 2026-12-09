CREATE TABLE error_events (
    id UUID PRIMARY KEY,
    occurred_at TIMESTAMP WITH TIME ZONE NOT NULL,
    status INTEGER NOT NULL,
    path VARCHAR(180) NOT NULL,
    duration_ms BIGINT NOT NULL,
    test_run_id UUID
);
CREATE INDEX idx_error_events_time ON error_events(occurred_at);
CREATE TABLE error_test_runs (
    id UUID PRIMARY KEY,
    occurred_at TIMESTAMP WITH TIME ZONE NOT NULL,
    member_id BIGINT NOT NULL,
    expected_status INTEGER NOT NULL,
    actual_status INTEGER,
    duration_ms BIGINT,
    review VARCHAR(20) NOT NULL DEFAULT 'PENDING'
);
CREATE INDEX idx_error_runs_time ON error_test_runs(occurred_at);
