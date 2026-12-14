package com.assetflow.transaction.service;

import com.assetflow.transaction.repository.FinancialTransactionRepository;
import java.math.BigDecimal;
import java.time.YearMonth;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional(readOnly = true)
public class SummaryService {
    private static final ZoneId SEOUL = ZoneId.of("Asia/Seoul");
    private final FinancialTransactionRepository transactions;

    public SummaryService(FinancialTransactionRepository transactions) {
        this.transactions = transactions;
    }

    public record MonthlySummary(String month, String income, String expense, String net, String timezone) {}
    public record Trend(MonthlySummary baseline, List<MonthlySummary> months) {}

    public MonthlySummary monthly(Long memberId, String month) {
        return summarize(memberId, parseMonth(month), 1).getFirst();
    }

    public Trend trend(Long memberId, String month) {
        YearMonth end = parseMonth(month);
        if (end.getYear() < 2) throw new IllegalArgumentException("이전 12개월을 조회할 수 없습니다.");
        // 첫 번째 표시 월도 전월과 비교할 수 있도록 직전 한 달을 함께 조회한다.
        var series = summarize(memberId, end, 13);
        return new Trend(series.getFirst(), series.subList(1, series.size()));
    }

    private static YearMonth parseMonth(String month) {
        if (month == null || !month.matches("[0-9]{4}-(0[1-9]|1[0-2])") || month.startsWith("0000")) {
            throw new IllegalArgumentException("월은 YYYY-MM 형식으로 입력해 주세요.");
        }
        return YearMonth.parse(month);
    }

    private List<MonthlySummary> summarize(Long memberId, YearMonth end, int count) {
        YearMonth start = end.minusMonths(count - 1L);
        var totals = transactions.monthlyTotals(memberId,
                start.atDay(1).atStartOfDay(SEOUL).toInstant(),
                end.plusMonths(1).atDay(1).atStartOfDay(SEOUL).toInstant());
        var byMonth = new HashMap<YearMonth, FinancialTransactionRepository.MonthlyTotals>();
        for (var row : totals) byMonth.put(YearMonth.of(row.getYr(), row.getMo()), row);

        List<MonthlySummary> result = new ArrayList<>(count);
        for (int i = 0; i < count; i++) {
            YearMonth month = start.plusMonths(i);
            var row = byMonth.get(month);
            BigDecimal income = row == null ? BigDecimal.ZERO : row.getIncome();
            BigDecimal expense = row == null ? BigDecimal.ZERO : row.getExpense();
            result.add(new MonthlySummary(month.toString(), money(income), money(expense),
                    money(income.subtract(expense)), SEOUL.getId()));
        }
        return result;
    }

    private static String money(BigDecimal value) {
        return value.setScale(2).toPlainString();
    }
}
