package com.assetflow.transaction.repository;

import com.assetflow.transaction.domain.FinancialTransaction;
import com.assetflow.transaction.domain.TransactionType;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.math.BigDecimal;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

public interface FinancialTransactionRepository extends JpaRepository<FinancialTransaction, Long> {
    java.util.Optional<FinancialTransaction> findByIdAndAccountIdAndAccountMemberId(Long id, Long accountId, Long memberId);
    java.util.List<FinancialTransaction> findByTransferIdAndAccountMemberId(java.util.UUID transferId, Long memberId);

    @Query("select coalesce(sum(case when t.type in :credits then t.amount else -t.amount end), 0) from FinancialTransaction t where t.account.id = :accountId")
    BigDecimal netAmount(@Param("accountId") Long accountId, @Param("credits") java.util.List<TransactionType> credits);

    interface MonthlyTotals {
        int getYr();
        int getMo();
        BigDecimal getIncome();
        BigDecimal getExpense();
    }

    // 시간대 변환은 집계 키에만 적용해 계좌·발생시각 인덱스를 범위 조회에 사용할 수 있게 한다.
    @Query(value = """
            SELECT CAST(EXTRACT(YEAR FROM t.occurred_at AT TIME ZONE 'Asia/Seoul') AS INTEGER) AS yr,
                   CAST(EXTRACT(MONTH FROM t.occurred_at AT TIME ZONE 'Asia/Seoul') AS INTEGER) AS mo,
                   SUM(CASE WHEN t.type = 'INCOME' THEN t.amount ELSE 0 END) AS income,
                   SUM(CASE WHEN t.type = 'EXPENSE' THEN t.amount ELSE 0 END) AS expense
            FROM financial_transactions t JOIN accounts a ON a.id = t.account_id
            WHERE a.member_id = :memberId AND a.currency = 'KRW'
              AND t.occurred_at >= :start AND t.occurred_at < :end
              AND t.type IN ('INCOME', 'EXPENSE')
            GROUP BY yr, mo
            """, nativeQuery = true)
    java.util.List<MonthlyTotals> monthlyTotals(@Param("memberId") Long memberId,
            @Param("start") java.time.Instant start, @Param("end") java.time.Instant end);
    Page<FinancialTransaction> findByAccountIdAndAccountMemberIdOrderByOccurredAtDescIdDesc(
            Long accountId,
            Long memberId,
            Pageable pageable);

    @Query("""
            SELECT COALESCE(SUM(t.amount), 0)
            FROM FinancialTransaction t
            WHERE t.account.id = :accountId
              AND t.type = :type
            """)
    BigDecimal sumAmountByAccountIdAndType(
            @Param("accountId") Long accountId,
            @Param("type") TransactionType type);
}
