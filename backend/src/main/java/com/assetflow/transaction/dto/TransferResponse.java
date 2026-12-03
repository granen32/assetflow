package com.assetflow.transaction.dto;
import java.util.UUID;
public record TransferResponse(UUID transferId, TransactionResponse outgoing, TransactionResponse incoming) {}
