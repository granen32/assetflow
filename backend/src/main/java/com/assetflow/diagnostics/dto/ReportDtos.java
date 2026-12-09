package com.assetflow.diagnostics.dto;

import java.time.Instant;
import java.util.List;
import java.util.UUID;
import jakarta.validation.constraints.Pattern;

public final class ReportDtos {
    private ReportDtos() {}
    public record Event(UUID id, Instant occurredAt, int status, String path, long durationMs, UUID testRunId) {}
    public record Run(UUID id, Instant occurredAt, long memberId, int expectedStatus,
            Integer actualStatus, Long durationMs, String review) {}
    public record Count(int status, long count) {}
    public record Daily(String date, long actual, long test) {}
    public record Dashboard(List<Count> counts, List<Event> events, long total, int page, int size,
            Instant latestAt, List<Run> runs, boolean testsEnabled, List<Daily> daily) {}
    public record Review(@Pattern(regexp = "PASS|FAIL|PENDING") String review) {}
}
