package com.assetflow.transaction;

import static org.assertj.core.api.Assertions.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;
import com.assetflow.account.domain.*;
import com.assetflow.account.repository.AccountRepository;
import com.assetflow.auth.service.TokenService;
import com.assetflow.member.domain.Member;
import com.assetflow.member.repository.MemberRepository;
import com.assetflow.transaction.domain.TransactionType;
import com.assetflow.transaction.dto.*;
import com.assetflow.transaction.repository.*;
import com.assetflow.transaction.service.*;
import jakarta.servlet.http.Cookie;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.*;
import java.util.concurrent.*;
import org.junit.jupiter.api.*;
import org.springframework.beans.factory.annotation.*;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.test.web.servlet.MockMvc;

// 테스트 전체를 트랜잭션으로 감싸지 않는다. 실제 서비스 commit과 잠금 경합을 검증한다.
@SpringBootTest(properties = {
    "spring.datasource.url=${TEST_DB_URL:jdbc:h2:mem:ledger;MODE=PostgreSQL;DB_CLOSE_DELAY=-1;LOCK_TIMEOUT=10000}",
    "spring.datasource.username=${TEST_DB_USERNAME:sa}", "spring.datasource.password=${TEST_DB_PASSWORD:}",
    "assetflow.auth.cookie-secure=false", "assetflow.auth.rate-limit=1000", "assetflow.demo.enabled=true"
})
@AutoConfigureMockMvc
class LedgerIntegrationTest {
    private static final String SIGNING_KEY = UUID.randomUUID().toString() + UUID.randomUUID();
    @org.springframework.test.context.DynamicPropertySource
    static void signingKey(org.springframework.test.context.DynamicPropertyRegistry properties) {
        properties.add("assetflow.auth.jwt-secret", () -> SIGNING_KEY);
    }
    @Autowired LedgerService ledger;
    @Autowired SummaryService summaries;
    @Autowired FinancialTransactionService reads;
    @Autowired FinancialTransactionRepository transactions;
    @Autowired LedgerOperationRepository operations;
    @Autowired AccountRepository accounts;
    @Autowired MemberRepository members;
    @Autowired MockMvc mvc;
    @Autowired TokenService tokens;
    @Autowired org.springframework.jdbc.core.JdbcTemplate jdbc;
    @Autowired com.fasterxml.jackson.databind.ObjectMapper json;
    @Value("${spring.datasource.url}") String databaseUrl;
    Long owner;
    Long account;
    Instant now = Instant.parse("2026-12-03T03:00:00Z");
    @BeforeEach
    void setup() {
        // 실DB 검증은 반드시 별도로 만든 assetflow_test DB에서만 수행한다.
        if (!databaseUrl.startsWith("jdbc:h2:") && !databaseUrl.matches("jdbc:postgresql://[^/]+/assetflow_test(?:\\?.*)?"))
            throw new IllegalStateException("검증 전용 assetflow_test DB가 필요합니다.");
        operations.deleteAllInBatch(); transactions.deleteAllInBatch(); accounts.deleteAllInBatch(); members.deleteAllInBatch();
        owner = members.saveAndFlush(new Member("owner@example.com", "소유자")).getId();
        account = makeAccount(owner, "100.00");
    }
    Long makeAccount(Long memberId, String opening) {
        return accounts.saveAndFlush(new Account(members.findById(memberId).orElseThrow(), "검증 계좌", AccountType.CHECKING, new BigDecimal(opening), "KRW")).getId();
    }
    CreateTransactionRequest request(TransactionType type, String amount) { return new CreateTransactionRequest(type, new BigDecimal(amount), now, "검증"); }
    BigDecimal balance(Long accountId) {
        return accounts.findById(accountId).orElseThrow().getOpeningBalance().add(transactions.netAmount(accountId, List.of(TransactionType.INCOME, TransactionType.TRANSFER_IN)));
    }
    @Test
    void registrationReplayEditAndMonthlySummary() {
        UUID key = UUID.randomUUID();
        var income = ledger.create(owner, account, key, request(TransactionType.INCOME, "20.50"));
        assertThat(ledger.create(owner, account, key, request(TransactionType.INCOME, "20.50"))).isEqualTo(income);
        assertThat(transactions.count()).isEqualTo(1);
        assertThatThrownBy(() -> ledger.create(owner, account, key, request(TransactionType.INCOME, "21.50"))).hasMessageContaining("재사용");
        var edited = ledger.update(owner, account, income.id(), UUID.randomUUID(), new UpdateTransactionRequest(TransactionType.INCOME, new BigDecimal("30.50"), now, "수정", income.version()));
        assertThat(edited.version()).isGreaterThan(income.version());
        assertThatThrownBy(() -> ledger.update(owner, account, income.id(), UUID.randomUUID(), new UpdateTransactionRequest(TransactionType.INCOME, BigDecimal.ONE, now, null, income.version()))).hasMessageContaining("변경");
        ledger.create(owner, account, UUID.randomUUID(), request(TransactionType.EXPENSE, "10.25"));
        assertThat(balance(account)).isEqualByComparingTo("120.25");
        var summary = summaries.monthly(owner, "2026-12");
        assertThat(summary.income()).isEqualTo("30.50"); assertThat(summary.expense()).isEqualTo("10.25");
    }
    @Test
    void insufficientFundsAndIncomeReductionRollback() {
        var income = ledger.create(owner, account, UUID.randomUUID(), request(TransactionType.INCOME, "50.00"));
        ledger.create(owner, account, UUID.randomUUID(), request(TransactionType.EXPENSE, "140.00"));
        assertThatThrownBy(() -> ledger.create(owner, account, UUID.randomUUID(), request(TransactionType.EXPENSE, "11.00"))).hasMessageContaining("잔액");
        assertThatThrownBy(() -> ledger.update(owner, account, income.id(), UUID.randomUUID(), new UpdateTransactionRequest(TransactionType.INCOME, BigDecimal.ONE, now, null, income.version()))).hasMessageContaining("잔액");
        assertThat(balance(account)).isEqualByComparingTo("10.00"); assertThat(transactions.count()).isEqualTo(2);
    }
    @Test
    void transfersUpdateBothLegsAndRollbackTogether() {
        Long target = makeAccount(owner, "0.00"); UUID key = UUID.randomUUID();
        var request = new TransferRequest(account, target, new BigDecimal("40.00"), now, "이체");
        var transfer = ledger.transfer(owner, key, request);
        assertThat(ledger.transfer(owner, key, request)).isEqualTo(transfer);
        assertThat(transactions.count()).isEqualTo(2);
        var updated = ledger.updateTransfer(owner, transfer.transferId(), UUID.randomUUID(), new UpdateTransferRequest(new BigDecimal("50.00"), now, "수정", transfer.outgoing().version(), transfer.incoming().version()));
        assertThat(balance(account)).isEqualByComparingTo("50.00"); assertThat(balance(target)).isEqualByComparingTo("50.00");
        ledger.create(owner, target, UUID.randomUUID(), request(TransactionType.EXPENSE, "45.00"));
        assertThatThrownBy(() -> ledger.updateTransfer(owner, transfer.transferId(), UUID.randomUUID(), new UpdateTransferRequest(new BigDecimal("1.00"), now, null, updated.outgoing().version(), updated.incoming().version()))).hasMessageContaining("잔액");
        assertThat(balance(account)).isEqualByComparingTo("50.00"); assertThat(balance(target)).isEqualByComparingTo("5.00");
        assertThat(ledger.getTransfer(owner, transfer.transferId()).outgoing().amount()).isEqualByComparingTo("50.00");
        assertThat(summaries.monthly(owner, "2026-12").income()).isEqualTo("0.00");
    }
    @Test
    void preventsForeignAccountAndManualTransferLegs() {
        Long other = members.saveAndFlush(new Member("other@example.com", "다른 회원")).getId();
        assertThatThrownBy(() -> ledger.create(other, account, UUID.randomUUID(), request(TransactionType.INCOME, "1"))).hasMessageContaining("찾을 수");
        assertThatThrownBy(() -> ledger.create(owner, account, UUID.randomUUID(), request(TransactionType.TRANSFER_IN, "1"))).hasMessageContaining("수입 또는 지출");
        assertThatThrownBy(() -> ledger.transfer(owner, UUID.randomUUID(), new TransferRequest(account, account, BigDecimal.ONE, now, null))).hasMessageContaining("다른 두 계좌");
        assertThat(transactions.count()).isZero();
    }
    @Test
    void concurrentWithdrawalsCannotOverdraw() throws Exception {
        ExecutorService executor = Executors.newFixedThreadPool(2); CountDownLatch start = new CountDownLatch(1);
        try {
            Callable<Boolean> withdraw = () -> { start.await(); try { ledger.create(owner, account, UUID.randomUUID(), request(TransactionType.EXPENSE, "80")); return true; }
                catch (com.assetflow.global.exception.BusinessException exception) { assertThat(exception.getMessage()).contains("잔액"); return false; } };
            Future<Boolean> first = executor.submit(withdraw), second = executor.submit(withdraw); start.countDown();
            assertThat(List.of(first.get(15, TimeUnit.SECONDS), second.get(15, TimeUnit.SECONDS))).containsExactlyInAnyOrder(true, false);
            assertThat(balance(account)).isEqualByComparingTo("20.00");
        } finally { executor.shutdownNow(); }
    }
    @Test
    void httpContractCsrfAndPageShape() throws Exception {
        Cookie cookie = new Cookie(TokenService.COOKIE_NAME, tokens.loginCookie(owner).getValue());
        String url = "/api/v1/accounts/" + account + "/transactions";
        String body = "{\"type\":\"INCOME\",\"amount\":\"12.50\",\"occurredAt\":\"2026-12-03T03:00:00Z\"}";
        mvc.perform(get(url)).andExpect(status().isUnauthorized());
        mvc.perform(post(url).cookie(cookie).contentType("application/json").header("Idempotency-Key", UUID.randomUUID()).content(body)).andExpect(status().isForbidden());
        mvc.perform(post(url).cookie(cookie).header("X-XSRF-TOKEN", "invalid").contentType("application/json").header("Idempotency-Key", UUID.randomUUID()).content(body)).andExpect(status().isForbidden());
        mvc.perform(withCsrf(post(url)).cookie(cookie).contentType("application/json").header("Idempotency-Key", UUID.randomUUID()).content(body))
                .andExpect(status().isCreated()).andExpect(jsonPath("$.amount").value("12.50"));
        mvc.perform(get(url + "?page=0&size=20").cookie(cookie)).andExpect(status().isOk()).andExpect(jsonPath("$.totalElements").value(1)).andExpect(jsonPath("$.content[0].version").value(0));
        mvc.perform(withCsrf(post(url)).cookie(cookie).contentType("application/json").header("Idempotency-Key", UUID.randomUUID()).content(body.replace("12.50", "0"))).andExpect(status().isBadRequest());
        mvc.perform(withCsrf(post(url)).cookie(cookie).contentType("application/json").header("Idempotency-Key", UUID.randomUUID()).content(body.replace("12.50", "1.234"))).andExpect(status().isBadRequest());
    }
    @Test
    void oppositeTransfersUseTheSameLockOrder() throws Exception {
        Long target = makeAccount(owner, "100.00");
        ExecutorService executor = Executors.newFixedThreadPool(2);
        CountDownLatch start = new CountDownLatch(1);
        try {
            Future<TransferResponse> first = executor.submit(() -> { start.await(); return ledger.transfer(owner, UUID.randomUUID(), new TransferRequest(account, target, new BigDecimal("10"), now, "정방향")); });
            Future<TransferResponse> second = executor.submit(() -> { start.await(); return ledger.transfer(owner, UUID.randomUUID(), new TransferRequest(target, account, new BigDecimal("10"), now, "역방향")); });
            start.countDown(); first.get(15, TimeUnit.SECONDS); second.get(15, TimeUnit.SECONDS);
            assertThat(balance(account)).isEqualByComparingTo("100.00");
            assertThat(balance(target)).isEqualByComparingTo("100.00");
            assertThat(transactions.count()).isEqualTo(4);
        } finally { executor.shutdownNow(); }
    }
    @Test
    void trendUsesSeoulCalendarAndOnlyTheOwnersKrwCashflow() throws Exception {
        Long other = members.saveAndFlush(new Member("other@example.com", "다른 회원")).getId();
        Long foreign = accounts.saveAndFlush(new Account(members.findById(owner).orElseThrow(),
                "외화", AccountType.CHECKING, BigDecimal.ZERO, "USD")).getId();
        var jan = Instant.parse("2025-12-31T15:00:00Z");
        addEntry(account, TransactionType.INCOME, "21.30", jan.minusSeconds(1));
        addEntry(account, TransactionType.EXPENSE, "10.05", jan);
        addEntry(makeAccount(other, "0.00"), TransactionType.INCOME, "999", jan);
        // 신규 외화 거래는 도메인에서 거부한다. 기존 외화 데이터가 있더라도 원화 집계에서 제외되는지 확인한다.
        jdbc.update("""
                INSERT INTO financial_transactions(account_id, type, amount, occurred_at, created_at)
                VALUES (?, 'INCOME', 999, ?, CURRENT_TIMESTAMP)
                """, foreign, jan.atOffset(java.time.ZoneOffset.UTC));
        addEntry(account, TransactionType.INCOME, "999", Instant.parse("2026-12-31T15:00:00Z"));
        ledger.transfer(owner, UUID.randomUUID(), new TransferRequest(account,
                makeAccount(owner, "0.00"), new BigDecimal("5.00"), now, "자금 이동"));
        ledger.create(owner, account, UUID.randomUUID(), request(TransactionType.INCOME, "120.15"));

        String url = "/api/v1/summary/trend";
        Cookie cookie = new Cookie(TokenService.COOKIE_NAME, tokens.loginCookie(owner).getValue());
        mvc.perform(get(url).param("month", "2026-12")).andExpect(status().isUnauthorized());
        mvc.perform(get(url).cookie(cookie).param("month", "2026-13")).andExpect(status().isBadRequest());
        mvc.perform(get(url).cookie(cookie).param("month", "2026-12")).andExpect(status().isOk())
                .andExpect(jsonPath("$.baseline.month").value("2025-12"))
                .andExpect(jsonPath("$.baseline.income").value("21.30"))
                .andExpect(jsonPath("$.months.length()").value(12))
                .andExpect(jsonPath("$.months[0].month").value("2026-01"))
                .andExpect(jsonPath("$.months[0].net").value("-10.05"))
                .andExpect(jsonPath("$.months[1].income").value("0.00"))
                .andExpect(jsonPath("$.months[11].income").value("120.15"))
                .andExpect(jsonPath("$.months[11].expense").value("0.00"));
        assertThat(summaries.trend(owner, "2026-12").months().getLast())
                .isEqualTo(summaries.monthly(owner, "2026-12"));
    }

    private void addEntry(Long id, TransactionType type, String amount, Instant at) {
        transactions.saveAndFlush(new com.assetflow.transaction.domain.FinancialTransaction(
                accounts.findById(id).orElseThrow(), type, new BigDecimal(amount), at, "집계", null));
    }

    @Test
    void demoCreatesIndependentVisitors() throws Exception {
        var first = mvc.perform(withCsrf(post("/api/v1/auth/demo"))).andExpect(status().isCreated()).andReturn().getResponse();
        var second = mvc.perform(withCsrf(post("/api/v1/auth/demo"))).andExpect(status().isCreated()).andReturn().getResponse();
        long firstId = json.readTree(first.getContentAsString()).get("id").asLong();
        long secondId = json.readTree(second.getContentAsString()).get("id").asLong();
        assertThat(firstId).isNotEqualTo(secondId);
        assertThat(accounts.findAllByMemberIdOrderByIdDesc(firstId)).hasSize(2);
        assertThat(accounts.findAllByMemberIdOrderByIdDesc(secondId)).hasSize(2);
        assertThat(first.getHeaders("Set-Cookie")).anyMatch(value -> value.contains("HttpOnly"));
    }
    private org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder withCsrf(org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder request) throws Exception {
        var response = mvc.perform(get("/api/v1/auth/csrf")).andExpect(status().isOk()).andReturn().getResponse();
        var token = json.readTree(response.getContentAsString());
        var cookie = response.getHeaders("Set-Cookie").stream().filter(value -> value.startsWith("XSRF-TOKEN=")).findFirst().orElseThrow();
        return request.cookie(org.springframework.mock.web.MockCookie.parse(cookie)).header(token.get("headerName").asText(), token.get("token").asText());
    }
}
