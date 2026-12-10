package com.assetflow.diagnostics;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

import com.assetflow.diagnostics.repository.ReportRepository;
import com.assetflow.diagnostics.service.ReportService;
import com.assetflow.global.exception.BusinessException;
import java.time.Instant;
import java.sql.Timestamp;
import java.util.UUID;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.http.MediaType;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.test.web.servlet.MockMvc;

@SpringBootTest(properties = {
    "spring.datasource.url=jdbc:h2:mem:reports;MODE=PostgreSQL;DB_CLOSE_DELAY=-1",
    "spring.datasource.username=sa", "spring.datasource.password=",
    "assetflow.auth.jwt-secret=integration-test-secret-at-least-32-bytes",
    "assetflow.admin.error-tests-enabled=true"
})
@AutoConfigureMockMvc
class ReportIntegrationTest {
    @Autowired MockMvc mvc;
    @Autowired com.assetflow.auth.service.TokenService tokens;
    private org.springframework.mock.web.MockCookie auth(long id) {
        return org.springframework.mock.web.MockCookie.parse(tokens.loginCookie(id).toString());
    }
    @Autowired com.fasterxml.jackson.databind.ObjectMapper json;
    private org.springframework.test.web.servlet.request.RequestPostProcessor realCsrf() throws Exception {
        var result = mvc.perform(get("/api/v1/auth/csrf")).andExpect(status().isOk()).andReturn().getResponse();
        var body = json.readTree(result.getContentAsString());
        var cookie = org.springframework.mock.web.MockCookie.parse(result.getHeaders("Set-Cookie").stream()
                .filter(value -> value.startsWith("XSRF-TOKEN=")).findFirst().orElseThrow());
        return request -> {
            request.setCookies(java.util.stream.Stream.concat(
                    java.util.Arrays.stream(request.getCookies() == null ? new jakarta.servlet.http.Cookie[0] : request.getCookies()),
                    java.util.stream.Stream.of(cookie)).toArray(jakarta.servlet.http.Cookie[]::new));
            request.addHeader(body.get("headerName").asText(), body.get("token").asText());
            return request;
        };
    }
    @Autowired JdbcTemplate jdbc;
    @Autowired ReportRepository repository;
    @BeforeEach void clear() {
        jdbc.update("DELETE FROM error_events");
        jdbc.update("DELETE FROM error_test_runs");
        jdbc.update("DELETE FROM members WHERE id IN (1001,1002)");
        jdbc.update("INSERT INTO members(id,email,nickname,created_at,password_hash) VALUES(1002,'report-user@example.test','user',CURRENT_TIMESTAMP,'test-only')");
        jdbc.update("INSERT INTO members(id,email,nickname,created_at,password_hash) VALUES(1001,'report-admin@example.test','관리자',CURRENT_TIMESTAMP,'test-only')");
        jdbc.update("UPDATE members SET role='ADMIN' WHERE id=1001");
    }
    @Test void authorizationAndCsrfAreRequiredAndSecurityFailuresAreCaptured() throws Exception {
        mvc.perform(get("/api/v1/admin/errors")).andExpect(status().isUnauthorized());
        mvc.perform(get("/api/v1/admin/errors").cookie(auth(1002)))
                .andExpect(status().isForbidden());
        mvc.perform(post("/api/v1/admin/error-tests/500").cookie(auth(1001)))
                .andExpect(status().isForbidden());
        assertThat(jdbc.queryForObject("SELECT COUNT(*) FROM error_events WHERE test_run_id IS NULL", Long.class)).isEqualTo(3);
        assertThat(jdbc.queryForObject("SELECT COUNT(*) FROM error_test_runs", Long.class)).isZero();
    }
    @Test void simulatesRecordsAggregatesAndReviewsAllSupportedStatuses() throws Exception {
        for (int code : new int[]{200,400,401,403,500}) {
            Thread.sleep(1050); // 전역 실행 간격 제한도 실제 서비스 설정대로 유지한다.
            var response = mvc.perform(post("/api/v1/admin/error-tests/" + code)
                    .cookie(auth(1001)).with(realCsrf()))
                    .andExpect(status().is(code)).andExpect(header().exists("X-Trace-Id"))
                    .andExpect(header().exists("X-Error-Test-Id")).andReturn().getResponse();
            UUID runId = UUID.fromString(response.getHeader("X-Error-Test-Id"));
            assertThat(jdbc.queryForObject("SELECT actual_status FROM error_test_runs WHERE id=?", Integer.class, runId)).isEqualTo(code);
            assertThat(response.getHeaders("Set-Cookie")).noneMatch(s -> s.startsWith(com.assetflow.auth.service.TokenService.COOKIE_NAME+"="));
            mvc.perform(patch("/api/v1/admin/error-tests/" + runId).cookie(auth(1001)).with(realCsrf())
                    .contentType(MediaType.APPLICATION_JSON).content("{\"review\":\"PASS\"}"))
                    .andExpect(status().isNoContent());
        }
        mvc.perform(get("/api/v1/admin/errors?source=test").cookie(auth(1001)))
                .andExpect(status().isOk()).andExpect(jsonPath("$.total").value(4))
                .andExpect(jsonPath("$.runs.length()").value(5)).andExpect(jsonPath("$.testsEnabled").value(true));
        mvc.perform(get("/api/v1/admin/errors?source=test&status=500").cookie(auth(1001)))
                .andExpect(status().isOk()).andExpect(jsonPath("$.total").value(1))
                .andExpect(jsonPath("$.events[0].path").value("/api/v1/admin/error-tests/{status}"));
        mvc.perform(get("/api/v1/admin/errors?source=actual").cookie(auth(1001)))
                .andExpect(jsonPath("$.total").value(0));
    }
    @Test void validatesFiltersPaginationAndReview() throws Exception {
        for (int i=0;i<21;i++) repository.capture(UUID.randomUUID(), 400, "/safe", 4, null);
        mvc.perform(get("/api/v1/admin/errors?page=1").cookie(auth(1001)))
                .andExpect(status().isOk()).andExpect(jsonPath("$.events.length()").value(1))
                .andExpect(jsonPath("$.total").value(21));
        for (String query : new String[]{"days=31","page=-1","source=unknown","status=200","days=bad"})
            mvc.perform(get("/api/v1/admin/errors?"+query).cookie(auth(1001)))
                    .andExpect(status().isBadRequest());
        mvc.perform(patch("/api/v1/admin/error-tests/"+UUID.randomUUID()).cookie(auth(1001)).with(realCsrf())
                .contentType(MediaType.APPLICATION_JSON).content("{\"review\":\"FAKE\"}"))
                .andExpect(status().isBadRequest());
    }
    @Test void databaseRoleControlsAdministrationAndDisableSimulations() {
        var disabled = new ReportService(repository, false);
        org.junit.jupiter.api.Assertions.assertThrows(BusinessException.class, () -> disabled.start(1001, 500));
        var closed = new ReportService(repository, true);
        jdbc.update("UPDATE members SET role='USER' WHERE id=1001");
        var token = Jwt.withTokenValue("test").header("alg", "none").subject("1001").build();
        org.junit.jupiter.api.Assertions.assertThrows(BusinessException.class, () -> closed.requireAdmin(token));
        jdbc.update("UPDATE members SET password_hash=NULL, role='ADMIN' WHERE id=1001");
        org.junit.jupiter.api.Assertions.assertThrows(BusinessException.class, () -> disabled.requireAdmin(token));
    }
    @Test void expiresEventsAndRunsAfterThirtyDays() {
        UUID id = repository.createRun(1001, 400);
        repository.capture(UUID.randomUUID(), 400, "/safe", 3, id);
        Timestamp old = Timestamp.from(Instant.now().minusSeconds(31L*86400));
        jdbc.update("UPDATE error_events SET occurred_at=?",old);
        jdbc.update("UPDATE error_test_runs SET occurred_at=?",old);
        repository.purge();
        assertThat(jdbc.queryForObject("SELECT COUNT(*) FROM error_events",Long.class)).isZero();
        assertThat(repository.runs()).isEmpty();
    }
    @Test void dailyChartUsesAllFilteredRecordsAndKoreanDateBoundaries() {
        var today = java.time.LocalDate.now(java.time.ZoneId.of("Asia/Seoul"));
        var midnight = today.atStartOfDay(java.time.ZoneId.of("Asia/Seoul")).toInstant();
        UUID actual = UUID.randomUUID(), simulated = UUID.randomUUID();
        UUID run = repository.createRun(1001, 500);
        repository.capture(actual, 400, "/safe", 2, null);
        repository.capture(simulated, 500, "/safe", 3, run);
        jdbc.update("UPDATE error_events SET occurred_at=? WHERE id=?",Timestamp.from(midnight.minusSeconds(1)),actual);
        jdbc.update("UPDATE error_events SET occurred_at=? WHERE id=?",Timestamp.from(midnight),simulated);
        var all = repository.dashboard(7,null,"all",1,true);
        assertThat(all.events()).isEmpty();
        assertThat(all.total()).isEqualTo(2);
        assertThat(all.daily()).hasSize(8);
        assertThat(all.daily().stream().mapToLong(d -> d.actual()+d.test()).sum()).isEqualTo(2);
        assertThat(all.daily().stream().filter(d -> d.date().equals(today.minusDays(1).toString())).findFirst().orElseThrow().actual()).isEqualTo(1);
        assertThat(all.daily().getLast().test()).isEqualTo(1);
        var only500 = repository.dashboard(7,500,"test",0,true);
        assertThat(only500.daily().stream().mapToLong(d -> d.actual()).sum()).isZero();
        assertThat(only500.daily().stream().mapToLong(d -> d.test()).sum()).isEqualTo(1);
        assertThat(repository.dashboard(7,401,"all",0,true).daily()).allMatch(d -> d.actual()==0 && d.test()==0);
    }
}
