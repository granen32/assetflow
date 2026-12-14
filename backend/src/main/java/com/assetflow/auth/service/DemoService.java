package com.assetflow.auth.service;
import com.assetflow.account.domain.*;
import com.assetflow.account.repository.AccountRepository;
import com.assetflow.global.exception.BusinessException;
import com.assetflow.member.domain.Member;
import com.assetflow.member.dto.MemberResponse;
import com.assetflow.member.repository.MemberRepository;
import com.assetflow.transaction.domain.*;
import com.assetflow.transaction.repository.FinancialTransactionRepository;
import java.math.BigDecimal;
import java.time.ZoneId;
import java.time.ZonedDateTime;
import java.util.UUID;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
@Service
public class DemoService {
    private final MemberRepository members;
    private final AccountRepository accounts;
    private final FinancialTransactionRepository transactions;
    private final boolean enabled;
    public DemoService(MemberRepository members, AccountRepository accounts, FinancialTransactionRepository transactions,
            @Value("${assetflow.demo.enabled:false}") boolean enabled) {
        this.members = members; this.accounts = accounts; this.transactions = transactions; this.enabled = enabled;
    }
    @Transactional
    public MemberResponse create() {
        if (!enabled) throw new BusinessException(HttpStatus.NOT_FOUND, "데모 기능이 비활성화되어 있습니다.");
        // 비밀번호로 재로그인할 수 없는 독립 체험 계정. 다른 방문자의 데이터와 공유하지 않는다.
        Member member = members.save(new Member("demo-" + UUID.randomUUID() + "@example.invalid", "데모 방문자"));
        Account main = accounts.save(new Account(member, "생활비 통장", AccountType.CHECKING, new BigDecimal("850000.00"), "KRW"));
        accounts.save(new Account(member, "목표 저축", AccountType.SAVINGS, new BigDecimal("1200000.00"), "KRW"));
        // 새 데모 계정에만 1년치 예시를 만든다. 월 초에도 급여가 지난달에 들어가지 않게 한다.
        var now = ZonedDateTime.now(ZoneId.of("Asia/Seoul"));
        int[] expenses = {1850000, 2170000, 2910000, 1720000, 2060000, 2250000,
                2090000, 3070000, 1810000, 2420000, 2190000, 1640000};
        for (int i = 0; i < expenses.length; i++) {
            var month = now.minusMonths(expenses.length - 1L - i);
            var first = month.toLocalDate().withDayOfMonth(1).atStartOfDay(now.getZone());
            var paid = first.plusDays(14);
            transactions.save(new FinancialTransaction(main, TransactionType.INCOME,
                    BigDecimal.valueOf(i < 6 ? 2600000 : 2800000), first.toInstant(), "가상 급여", null));
            transactions.save(new FinancialTransaction(main, TransactionType.EXPENSE,
                    BigDecimal.valueOf(expenses[i]), paid.isAfter(now) ? now.toInstant() : paid.toInstant(), "가상 생활비", null));
        }
        transactions.save(new FinancialTransaction(main, TransactionType.EXPENSE, new BigDecimal("12500.50"), now.toInstant(), "가상 점심 지출", null));
        return MemberResponse.from(member);
    }
}
