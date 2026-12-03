package com.assetflow.transaction.service;
import com.assetflow.account.domain.Account;
import com.assetflow.transaction.domain.TransactionType;
import com.assetflow.transaction.repository.FinancialTransactionRepository;
import java.math.BigDecimal;
import java.util.List;
import org.springframework.stereotype.Service;
@Service
public class BalanceService {
    private final FinancialTransactionRepository transactions;
    public BalanceService(FinancialTransactionRepository transactions) { this.transactions = transactions; }
    public BigDecimal balance(Account account) {
        // 하나의 집계 쿼리로 입출금 조회 시점이 달라지는 것을 피한다.
        return account.getOpeningBalance().add(transactions.netAmount(account.getId(),
                List.of(TransactionType.INCOME, TransactionType.TRANSFER_IN)));
    }
}
