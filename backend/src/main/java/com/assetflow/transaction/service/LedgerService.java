package com.assetflow.transaction.service;

import com.assetflow.account.domain.Account;
import com.assetflow.account.repository.AccountRepository;
import com.assetflow.global.exception.BusinessException;
import com.assetflow.transaction.domain.*;
import com.assetflow.transaction.dto.*;
import com.assetflow.transaction.repository.FinancialTransactionRepository;
import jakarta.persistence.EntityManager;
import java.math.BigDecimal;
import java.util.*;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class LedgerService {
    private final AccountRepository accounts;
    private final FinancialTransactionRepository transactions;
    private final BalanceService balances;
    private final OperationService operations;
    private final EntityManager entityManager;
    public LedgerService(AccountRepository accounts, FinancialTransactionRepository transactions,
            BalanceService balances, OperationService operations, EntityManager entityManager) {
        this.accounts = accounts; this.transactions = transactions; this.balances = balances;
        this.operations = operations; this.entityManager = entityManager;
    }

    @Transactional
    public TransactionResponse create(Long memberId, Long accountId, UUID requestId, CreateTransactionRequest request) {
        Account account = lock(memberId, accountId);
        return operations.execute(memberId, requestId, "create:" + accountId, request, TransactionResponse.class, () -> {
            ordinary(request.type());
            FinancialTransaction transaction = new FinancialTransaction(account, request.type(), request.amount(), request.occurredAt(), request.memo(), null);
            requireBalance(balances.balance(account).add(effect(transaction.getType(), transaction.getAmount())));
            return TransactionResponse.from(transactions.saveAndFlush(transaction));
        });
    }

    @Transactional
    public TransactionResponse update(Long memberId, Long accountId, Long transactionId, UUID requestId, UpdateTransactionRequest request) {
        Account account = lock(memberId, accountId);
        return operations.execute(memberId, requestId, "update:" + accountId + ":" + transactionId, request, TransactionResponse.class, () -> {
            ordinary(request.type());
            FinancialTransaction transaction = transactions.findByIdAndAccountIdAndAccountMemberId(transactionId, accountId, memberId)
                    .orElseThrow(() -> missing());
            if (transaction.getTransferId() != null) throw new BusinessException(HttpStatus.BAD_REQUEST, "이체는 이체 수정 화면에서 변경해 주세요.");
            version(transaction.getVersion(), request.version());
            BigDecimal previousEffect = effect(transaction.getType(), transaction.getAmount());
            BigDecimal current = balances.balance(account);
            transaction.revise(request.type(), request.amount(), request.occurredAt(), request.memo());
            requireBalance(current.subtract(previousEffect).add(effect(transaction.getType(), transaction.getAmount())));
            transactions.flush();
            return TransactionResponse.from(transaction);
        });
    }

    @Transactional
    public TransferResponse transfer(Long memberId, UUID requestId, TransferRequest request) {
        if (request.fromAccountId().equals(request.toAccountId()))
            throw new BusinessException(HttpStatus.BAD_REQUEST, "서로 다른 두 계좌를 선택해 주세요.");
        Map<Long, Account> locked = lockBoth(memberId, request.fromAccountId(), request.toAccountId());
        return operations.execute(memberId, requestId, "transfer", request, TransferResponse.class, () -> {
            Account source = locked.get(request.fromAccountId()), target = locked.get(request.toAccountId());
            UUID transferId = UUID.randomUUID();
            FinancialTransaction out = new FinancialTransaction(source, TransactionType.TRANSFER_OUT, request.amount(), request.occurredAt(), request.memo(), transferId);
            FinancialTransaction in = new FinancialTransaction(target, TransactionType.TRANSFER_IN, request.amount(), request.occurredAt(), request.memo(), transferId);
            requireBalance(balances.balance(source).subtract(out.getAmount()));
            transactions.saveAllAndFlush(List.of(out, in));
            return new TransferResponse(transferId, TransactionResponse.from(out), TransactionResponse.from(in));
        });
    }

    @Transactional
    public TransferResponse updateTransfer(Long memberId, UUID transferId, UUID requestId, UpdateTransferRequest request) {
        List<FinancialTransaction> pair = transactions.findByTransferIdAndAccountMemberId(transferId, memberId);
        if (pair.size() != 2) throw missing();
        Map<Long, Account> locked = lockBoth(memberId, pair.get(0).getAccount().getId(), pair.get(1).getAccount().getId());
        // 잠금을 기다리는 동안 변경된 버전을 다시 읽는다. 계좌 ID와 이체 연결은 불변이다.
        pair.forEach(entityManager::refresh);
        return operations.execute(memberId, requestId, "update-transfer:" + transferId, request, TransferResponse.class, () -> {
            FinancialTransaction out = pair.stream().filter(t -> t.getType() == TransactionType.TRANSFER_OUT).findFirst().orElseThrow(() -> missing());
            FinancialTransaction in = pair.stream().filter(t -> t.getType() == TransactionType.TRANSFER_IN).findFirst().orElseThrow(() -> missing());
            version(out.getVersion(), request.outgoingVersion()); version(in.getVersion(), request.incomingVersion());
            BigDecimal sourceBalance = balances.balance(locked.get(out.getAccount().getId()));
            BigDecimal targetBalance = balances.balance(locked.get(in.getAccount().getId()));
            BigDecimal old = out.getAmount();
            out.revise(TransactionType.TRANSFER_OUT, request.amount(), request.occurredAt(), request.memo());
            in.revise(TransactionType.TRANSFER_IN, request.amount(), request.occurredAt(), request.memo());
            requireBalance(sourceBalance.add(old).subtract(out.getAmount()));
            requireBalance(targetBalance.subtract(old).add(in.getAmount()));
            transactions.flush();
            return new TransferResponse(transferId, TransactionResponse.from(out), TransactionResponse.from(in));
        });
    }

    @Transactional(readOnly = true)
    public TransferResponse getTransfer(Long memberId, UUID transferId) {
        var pair = transactions.findByTransferIdAndAccountMemberId(transferId, memberId);
        if (pair.size() != 2) throw missing();
        var out = pair.stream().filter(t -> t.getType() == TransactionType.TRANSFER_OUT).findFirst().orElseThrow(() -> missing());
        var in = pair.stream().filter(t -> t.getType() == TransactionType.TRANSFER_IN).findFirst().orElseThrow(() -> missing());
        return new TransferResponse(transferId, TransactionResponse.from(out), TransactionResponse.from(in));
    }

    private Account lock(Long memberId, Long accountId) {
        Account account = accounts.findOwnedForUpdate(accountId, memberId).orElseThrow(() -> missing());
        if (!"KRW".equals(account.getCurrency())) throw new BusinessException(HttpStatus.BAD_REQUEST, "KRW 계좌만 거래할 수 있습니다.");
        return account;
    }
    private Map<Long, Account> lockBoth(Long memberId, Long first, Long second) {
        Map<Long, Account> locked = new HashMap<>();
        for (Long id : java.util.stream.Stream.of(first, second).distinct().sorted().toList()) locked.put(id, lock(memberId, id));
        return locked;
    }
    private static BigDecimal effect(TransactionType type, BigDecimal amount) {
        return type == TransactionType.INCOME || type == TransactionType.TRANSFER_IN ? amount : amount.negate();
    }
    private static void requireBalance(BigDecimal balance) {
        if (balance.signum() < 0) throw new BusinessException(HttpStatus.CONFLICT, "잔액이 부족해 거래를 처리할 수 없습니다.");
    }
    private static void ordinary(TransactionType type) {
        if (type != TransactionType.INCOME && type != TransactionType.EXPENSE)
            throw new BusinessException(HttpStatus.BAD_REQUEST, "일반 거래는 수입 또는 지출만 등록할 수 있습니다.");
    }
    private static void version(long current, Long expected) {
        if (expected == null || current != expected) throw new BusinessException(HttpStatus.CONFLICT, "다른 요청으로 변경되었습니다. 새로고침 후 다시 수정해 주세요.");
    }
    private static BusinessException missing() { return new BusinessException(HttpStatus.NOT_FOUND, "거래 또는 계좌를 찾을 수 없습니다."); }
}
