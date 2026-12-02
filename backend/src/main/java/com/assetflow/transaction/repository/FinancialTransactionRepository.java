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
