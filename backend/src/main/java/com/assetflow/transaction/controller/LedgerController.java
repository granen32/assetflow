package com.assetflow.transaction.controller;
import com.assetflow.transaction.dto.*;
import com.assetflow.transaction.service.LedgerService;
import jakarta.validation.Valid;
import java.util.UUID;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;
@RestController
@RequestMapping("/api/v1")
public class LedgerController {
    private final LedgerService ledger;
    public LedgerController(LedgerService ledger) { this.ledger = ledger; }
    @PostMapping("/accounts/{accountId}/transactions")
    public ResponseEntity<TransactionResponse> create(@AuthenticationPrincipal Jwt jwt, @PathVariable Long accountId,
            @RequestHeader("Idempotency-Key") UUID key, @Valid @RequestBody CreateTransactionRequest request) {
        return ResponseEntity.status(201).body(ledger.create(Long.valueOf(jwt.getSubject()), accountId, key, request));
    }
    @PatchMapping("/accounts/{accountId}/transactions/{id}")
    public TransactionResponse update(@AuthenticationPrincipal Jwt jwt, @PathVariable Long accountId, @PathVariable Long id,
            @RequestHeader("Idempotency-Key") UUID key, @Valid @RequestBody UpdateTransactionRequest request) {
        return ledger.update(Long.valueOf(jwt.getSubject()), accountId, id, key, request);
    }
    @PostMapping("/transfers")
    public ResponseEntity<TransferResponse> transfer(@AuthenticationPrincipal Jwt jwt, @RequestHeader("Idempotency-Key") UUID key,
            @Valid @RequestBody TransferRequest request) {
        return ResponseEntity.status(201).body(ledger.transfer(Long.valueOf(jwt.getSubject()), key, request));
    }
    @GetMapping("/transfers/{id}")
    public TransferResponse get(@AuthenticationPrincipal Jwt jwt, @PathVariable UUID id) { return ledger.getTransfer(Long.valueOf(jwt.getSubject()), id); }
    @PatchMapping("/transfers/{id}")
    public TransferResponse updateTransfer(@AuthenticationPrincipal Jwt jwt, @PathVariable UUID id,
            @RequestHeader("Idempotency-Key") UUID key, @Valid @RequestBody UpdateTransferRequest request) {
        return ledger.updateTransfer(Long.valueOf(jwt.getSubject()), id, key, request);
    }
}
