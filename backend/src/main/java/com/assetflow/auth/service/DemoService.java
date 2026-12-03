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
import java.time.Instant;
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
        Instant now = Instant.now();
        transactions.save(new FinancialTransaction(main, TransactionType.INCOME, new BigDecimal("2800000.00"), now.minusSeconds(3600), "가상 급여", null));
        transactions.save(new FinancialTransaction(main, TransactionType.EXPENSE, new BigDecimal("12500.50"), now, "가상 점심 지출", null));
        return MemberResponse.from(member);
    }
}
