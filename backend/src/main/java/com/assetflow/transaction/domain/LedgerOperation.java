package com.assetflow.transaction.domain;

import jakarta.persistence.*;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "ledger_operations")
public class LedgerOperation {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    @Column(nullable = false) private Long memberId;
    @Column(nullable = false) private UUID requestId;
    @Column(nullable = false, length = 64) private String fingerprint;
    @Column(nullable = false, columnDefinition = "text") private String responseJson;
    @Column(nullable = false) private Instant createdAt;
    protected LedgerOperation() {}
    public LedgerOperation(Long memberId, UUID requestId, String fingerprint, String responseJson) {
        this.memberId = memberId;
        this.requestId = requestId;
        this.fingerprint = fingerprint;
        this.responseJson = responseJson;
        this.createdAt = Instant.now();
    }
    public String getFingerprint() { return fingerprint; }
    public String getResponseJson() { return responseJson; }
}
