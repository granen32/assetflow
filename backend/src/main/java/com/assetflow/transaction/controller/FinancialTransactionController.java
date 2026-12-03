package com.assetflow.transaction.controller;

import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.assetflow.transaction.dto.TransactionResponse;
import com.assetflow.transaction.service.FinancialTransactionService;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;

@RestController
@RequestMapping("/api/v1/accounts/{accountId}/transactions")

public class FinancialTransactionController {
    private final FinancialTransactionService service;

    public FinancialTransactionController(FinancialTransactionService service) {
        this.service = service;
    }

    @GetMapping
    public com.assetflow.transaction.dto.TransactionPage list(
            @AuthenticationPrincipal Jwt jwt,
            @PathVariable Long accountId,
            Pageable pageable) {

        // 1. jwt.getSubject()를 Long으로 변환해 memberId에 저장
        Long memberId = Long.valueOf(jwt.getSubject());

        // 2. service.list(memberId, accountId, pageable)의 결과 반환
        return com.assetflow.transaction.dto.TransactionPage.from(service.list(memberId, accountId,
                org.springframework.data.domain.PageRequest.of(pageable.getPageNumber(), Math.min(pageable.getPageSize(), 100))));

    }

}
