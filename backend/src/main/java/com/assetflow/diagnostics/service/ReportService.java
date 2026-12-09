package com.assetflow.diagnostics.service;

import com.assetflow.diagnostics.repository.ReportRepository;
import com.assetflow.diagnostics.dto.ReportDtos.Dashboard;
import com.assetflow.global.exception.BusinessException;
import java.util.Set;
import java.util.UUID;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.stereotype.Service;

@Service
public class ReportService {
    private final ReportRepository repository;
    private final boolean enabled;
    private long lastTestNanos;
    public ReportService(ReportRepository repository,
            @Value("${assetflow.admin.error-tests-enabled:false}") boolean enabled) {
        this.repository = repository;
        this.enabled = enabled;
    }
    public long requireAdmin(Jwt jwt) {
        if (jwt == null) throw new BusinessException(HttpStatus.FORBIDDEN, "관리자 권한이 필요합니다.");
        try {
            long id = Long.parseLong(jwt.getSubject());
            if (!repository.isAdmin(id)) throw new BusinessException(HttpStatus.FORBIDDEN, "관리자 권한이 필요합니다.");
            return id;
        }
        catch (NumberFormatException ex) { throw new BusinessException(HttpStatus.FORBIDDEN, "관리자 설정을 확인해 주세요."); }
    }
    public boolean testsEnabled() { return enabled; }
    public Dashboard dashboard(int days, Integer status, String source, int page) {
        if (days < 1 || days > 30 || page < 0 || page > 10000 || (status != null && (status < 400 || status > 599))
                || !Set.of("all","test","actual").contains(source)) throw new IllegalArgumentException("조회 조건을 확인해 주세요.");
        return repository.dashboard(days, status, source, page, enabled);
    }
    public void review(UUID id, String review) {
        if (review == null) throw new IllegalArgumentException("검토 결과가 필요합니다.");
        if (repository.review(id, review) == 0) throw new BusinessException(HttpStatus.NOT_FOUND, "완료된 테스트 기록이 없습니다.");
    }
    public synchronized UUID start(long memberId, int status) {
        if (!enabled) throw new BusinessException(HttpStatus.NOT_FOUND, "오류 재현 기능이 비활성화되어 있습니다.");
        if (!Set.of(200,400,401,403,500).contains(status)) throw new IllegalArgumentException("지원하는 상태 코드를 선택해 주세요.");
        long now = System.nanoTime();
        if (lastTestNanos != 0 && now - lastTestNanos < 1_000_000_000L) throw new BusinessException(HttpStatus.TOO_MANY_REQUESTS, "1초 후 다시 실행해 주세요.");
        lastTestNanos = now;
        return repository.createRun(memberId, status);
    }
}
