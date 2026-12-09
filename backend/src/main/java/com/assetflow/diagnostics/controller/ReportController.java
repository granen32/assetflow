package com.assetflow.diagnostics.controller;

import com.assetflow.diagnostics.dto.ReportDtos.*;
import com.assetflow.diagnostics.service.ReportService;
import com.assetflow.global.exception.BusinessException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import java.util.Map;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/admin")
public class ReportController {
    private final ReportService service;
    public ReportController(ReportService service) { this.service = service; }
    @GetMapping("/errors")
    public Dashboard dashboard(@AuthenticationPrincipal Jwt jwt, @RequestParam(defaultValue="7") int days,
            @RequestParam(required=false) Integer status, @RequestParam(defaultValue="all") String source,
            @RequestParam(defaultValue="0") int page) {
        service.requireAdmin(jwt);
        return service.dashboard(days, status, source, page);
    }
    @PostMapping("/error-tests/{status}")
    public ResponseEntity<Map<String,Object>> simulate(@AuthenticationPrincipal Jwt jwt, @PathVariable int status, HttpServletRequest request, jakarta.servlet.http.HttpServletResponse response) throws InterruptedException {
        UUID id = service.start(service.requireAdmin(jwt), status);
        request.setAttribute("assetflow.testRunId", id);
        response.setHeader("X-Error-Test-Id", id.toString());
        // 고정된 짧은 지연으로 로딩 상태를 확인한다. 업무 데이터에는 접근하지 않는다.
        Thread.sleep(600);
        if (status == 500) throw new BusinessException(HttpStatus.INTERNAL_SERVER_ERROR, "의도적으로 재현한 서버 오류입니다. 잠시 후 다시 시도해 주세요.");
        String message = switch (status) {
            case 400 -> "입력값을 수정한 후 다시 실행해 주세요.";
            case 401 -> "재로그인이 필요한 상황입니다. 테스트이므로 현재 세션은 유지됩니다.";
            case 403 -> "요청 권한을 확인해 주세요.";
            default -> "정상 응답을 확인했습니다.";
        };
        return ResponseEntity.status(status).body(Map.of("message", message, "runId", id));
    }
    @PatchMapping("/error-tests/{id}")
    public ResponseEntity<Void> review(@AuthenticationPrincipal Jwt jwt, @PathVariable UUID id, @Valid @RequestBody Review body) {
        service.requireAdmin(jwt);
        service.review(id, body.review());
        return ResponseEntity.noContent().build();
    }
}
