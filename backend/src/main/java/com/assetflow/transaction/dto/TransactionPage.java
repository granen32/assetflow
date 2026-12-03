package com.assetflow.transaction.dto;
import java.util.List;
import org.springframework.data.domain.Page;
public record TransactionPage(List<TransactionResponse> content, int page, int size, long totalElements, int totalPages) {
    public static TransactionPage from(Page<TransactionResponse> result) {
        return new TransactionPage(result.getContent(), result.getNumber(), result.getSize(), result.getTotalElements(), result.getTotalPages());
    }
}
