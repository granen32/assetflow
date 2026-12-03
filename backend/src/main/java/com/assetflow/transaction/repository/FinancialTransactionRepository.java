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

    @Query("select t from FinancialTransaction t join fetch t.account a where a.member.id = :memberId and a.currency = 'KRW' and t.occurredAt >= :start and t.occurredAt < :end")
    java.util.List<FinancialTransaction> findMonthly(@Param("memberId") Long memberId,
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
