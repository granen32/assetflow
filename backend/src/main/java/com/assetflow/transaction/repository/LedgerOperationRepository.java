package com.assetflow.transaction.repository;
import com.assetflow.transaction.domain.LedgerOperation;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
public interface LedgerOperationRepository extends JpaRepository<LedgerOperation, Long> {
    Optional<LedgerOperation> findByMemberIdAndRequestId(Long memberId, UUID requestId);
}
