package com.assetflow.transaction.service;
import com.assetflow.transaction.domain.TransactionType;
import com.assetflow.transaction.repository.FinancialTransactionRepository;
import java.math.BigDecimal;
import java.time.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
@Service
public class SummaryService {
    private final FinancialTransactionRepository transactions;
    public SummaryService(FinancialTransactionRepository transactions) { this.transactions = transactions; }
    public record MonthlySummary(String month, String income, String expense, String net, String timezone) {}
    @Transactional(readOnly = true)
    public MonthlySummary monthly(Long memberId, String month) {
        if (month == null || !month.matches("[0-9]{4}-(0[1-9]|1[0-2])")) throw new IllegalArgumentException("월은 YYYY-MM 형식으로 입력해 주세요.");
        YearMonth period;
        try { period = YearMonth.parse(month); }
        catch (java.time.format.DateTimeParseException exception) { throw new IllegalArgumentException("월은 YYYY-MM 형식으로 입력해 주세요."); }
        ZoneId zone = ZoneId.of("Asia/Seoul");
        var rows = transactions.findMonthly(memberId, period.atDay(1).atStartOfDay(zone).toInstant(),
                period.plusMonths(1).atDay(1).atStartOfDay(zone).toInstant());
        BigDecimal income = rows.stream().filter(t -> t.getType() == TransactionType.INCOME).map(t -> t.getAmount()).reduce(BigDecimal.ZERO, BigDecimal::add);
        BigDecimal expense = rows.stream().filter(t -> t.getType() == TransactionType.EXPENSE).map(t -> t.getAmount()).reduce(BigDecimal.ZERO, BigDecimal::add);
        return new MonthlySummary(month, income.setScale(2).toPlainString(), expense.setScale(2).toPlainString(),
                income.subtract(expense).setScale(2).toPlainString(), zone.getId());
    }
}
