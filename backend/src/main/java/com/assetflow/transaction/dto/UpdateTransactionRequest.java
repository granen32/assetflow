package com.assetflow.transaction.dto;
import com.assetflow.transaction.domain.TransactionType;
import jakarta.validation.constraints.*;
import java.math.BigDecimal;
import java.time.Instant;
public record UpdateTransactionRequest(@NotNull TransactionType type,
        @NotNull @DecimalMin(value = "0", inclusive = false) @Digits(integer = 17, fraction = 2) BigDecimal amount,
        @NotNull Instant occurredAt, @Size(max = 500) String memo, @NotNull @Min(0) Long version) {}
