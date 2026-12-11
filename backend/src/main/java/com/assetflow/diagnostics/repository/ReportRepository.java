package com.assetflow.diagnostics.repository;

import com.assetflow.diagnostics.dto.ReportDtos.*;
import java.sql.Timestamp;
import java.time.Instant;
import java.util.List;
import java.util.UUID;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

@Repository
public class ReportRepository {
    private final JdbcTemplate jdbc;
    public ReportRepository(JdbcTemplate jdbc) { this.jdbc = jdbc; }
    public boolean isAdmin(long id) {
        return jdbc.queryForObject("SELECT COUNT(*) FROM members WHERE id=? AND role='ADMIN' AND password_hash IS NOT NULL", Long.class, id) == 1;
    }

    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public void capture(UUID id, int status, String path, long duration, UUID runId) {
        Instant now = Instant.now();
        if (status >= 400) jdbc.update("INSERT INTO error_events VALUES (?, ?, ?, ?, ?, ?)",
                id, Timestamp.from(now), status, path, duration, runId);
        if (runId != null) jdbc.update("UPDATE error_test_runs SET actual_status=?, duration_ms=? WHERE id=?",
                status, duration, runId);
    }
    public UUID createRun(long memberId, int status) {
        UUID id = UUID.randomUUID();
        jdbc.update("INSERT INTO error_test_runs(id,occurred_at,member_id,expected_status) VALUES (?,?,?,?)",
                id, Timestamp.from(Instant.now()), memberId, status);
        return id;
    }
    public List<Run> runs() {
        return jdbc.query("SELECT * FROM error_test_runs WHERE occurred_at>=? ORDER BY occurred_at DESC LIMIT 50",
                (rs, n) -> new Run(rs.getObject("id", UUID.class), rs.getTimestamp("occurred_at").toInstant(),
                        rs.getLong("member_id"), rs.getInt("expected_status"),
                        rs.getObject("actual_status", Integer.class), rs.getObject("duration_ms", Long.class), rs.getString("review")),
                Timestamp.from(Instant.now().minusSeconds(30L * 86400)));
    }
    public int review(UUID id, String review) {
        return jdbc.update("UPDATE error_test_runs SET review=? WHERE id=? AND actual_status IS NOT NULL AND occurred_at>=?",
                review, id, Timestamp.from(Instant.now().minusSeconds(30L * 86400)));
    }
    public Dashboard dashboard(int days, Integer status, String source, int page, boolean enabled) {
        String where = " WHERE occurred_at>=?" + (status == null ? "" : " AND status=?")
                + (source.equals("test") ? " AND test_run_id IS NOT NULL" : source.equals("actual") ? " AND test_run_id IS NULL" : "");
        java.util.ArrayList<Object> args = new java.util.ArrayList<>();
        args.add(Timestamp.from(Instant.now().minusSeconds(days * 86400L)));
        if (status != null) args.add(status);
        List<Count> counts = jdbc.query("SELECT status,COUNT(*) AS total FROM error_events" + where + " GROUP BY status ORDER BY status",
                (rs, n) -> new Count(rs.getInt("status"), rs.getLong("total")), args.toArray());
        Timestamp latest = jdbc.queryForObject("SELECT MAX(occurred_at) FROM error_events" + where, Timestamp.class, args.toArray());
        long total = counts.stream().mapToLong(Count::count).sum();
        // 페이지 목록 대신 같은 필터의 전체 데이터를 DB에서 일별 집계한다.
        // KST의 날짜를 epoch day로 집계해 DB/JVM의 기본 시간대와 DATE 변환 차이를 피한다.
        String day = "FLOOR((EXTRACT(EPOCH FROM occurred_at) + 32400) / 86400)";
        List<Daily> grouped = jdbc.query("SELECT " + day + " AS report_day, "
                + "SUM(CASE WHEN test_run_id IS NULL THEN 1 ELSE 0 END) AS actual_count, "
                + "SUM(CASE WHEN test_run_id IS NOT NULL THEN 1 ELSE 0 END) AS test_count FROM error_events"
                + where + " GROUP BY " + day + " ORDER BY report_day",
                (rs, n) -> new Daily(java.time.LocalDate.ofEpochDay(rs.getLong("report_day")).toString(), rs.getLong("actual_count"), rs.getLong("test_count")), args.toArray());
        var byDate = grouped.stream().collect(java.util.stream.Collectors.toMap(Daily::date, d -> d));
        var today = java.time.LocalDate.now(java.time.ZoneId.of("Asia/Seoul"));
        List<Daily> daily = java.util.stream.IntStream.rangeClosed(0, days)
                .mapToObj(i -> today.minusDays(days - i).toString())
                .map(d -> byDate.getOrDefault(d, new Daily(d, 0, 0))).toList();
        args.add(20); args.add(page * 20);
        List<Event> events = jdbc.query("SELECT * FROM error_events" + where + " ORDER BY occurred_at DESC,id LIMIT ? OFFSET ?",
                (rs, n) -> new Event(rs.getObject("id", UUID.class), rs.getTimestamp("occurred_at").toInstant(),
                        rs.getInt("status"), rs.getString("path"), rs.getLong("duration_ms"), rs.getObject("test_run_id", UUID.class)), args.toArray());
        return new Dashboard(counts, events, total, page, 20, latest == null ? null : latest.toInstant(), runs(), enabled, daily);
    }
    @Transactional
    public void purge() {
        Timestamp cutoff = Timestamp.from(Instant.now().minusSeconds(30L * 86400));
        jdbc.update("DELETE FROM error_events WHERE occurred_at<?", cutoff);
        jdbc.update("DELETE FROM error_test_runs WHERE occurred_at<?", cutoff);
    }
}
