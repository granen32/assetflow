package com.assetflow.transaction.service;

import com.assetflow.global.exception.BusinessException;
import com.assetflow.transaction.domain.LedgerOperation;
import com.assetflow.transaction.repository.LedgerOperationRepository;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.HexFormat;
import java.util.UUID;
import java.util.function.Supplier;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;

@Service
public class OperationService {
    private final LedgerOperationRepository operations;
    private final ObjectMapper json;
    public OperationService(LedgerOperationRepository operations, ObjectMapper json) {
        this.operations = operations;
        this.json = json;
    }

    // 호출 서비스의 트랜잭션과 계좌 잠금 안에서만 실행한다.
    public <T> T execute(Long memberId, UUID requestId, String action, Object body, Class<T> responseType, Supplier<T> work) {
        if (requestId == null) throw new BusinessException(HttpStatus.BAD_REQUEST, "요청 ID가 필요합니다.");
        try {
            String fingerprint = HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256")
                    .digest((action + ":" + json.writeValueAsString(body)).getBytes(StandardCharsets.UTF_8)));
            var prior = operations.findByMemberIdAndRequestId(memberId, requestId);
            if (prior.isPresent()) {
                if (!prior.get().getFingerprint().equals(fingerprint))
                    throw new BusinessException(HttpStatus.CONFLICT, "요청 ID를 다른 내용으로 재사용할 수 없습니다.");
                return json.readValue(prior.get().getResponseJson(), responseType);
            }
            T response = work.get();
            // 서로 다른 계좌에서 같은 ID를 동시에 쓰더라도 UNIQUE 위반으로 전체 거래가 롤백된다.
            operations.saveAndFlush(new LedgerOperation(memberId, requestId, fingerprint, json.writeValueAsString(response)));
            return response;
        } catch (com.fasterxml.jackson.core.JsonProcessingException | java.security.NoSuchAlgorithmException exception) {
            throw new IllegalStateException("거래 요청 기록을 처리하지 못했습니다.", exception);
        }
    }
}
