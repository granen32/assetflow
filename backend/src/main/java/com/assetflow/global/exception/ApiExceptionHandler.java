package com.assetflow.global.exception;

import java.util.Map;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

/**
 * MVC 처리 중 발생한 예외를 공통 {message} 응답으로 바꾼다.
 * 인증 필터 단계의 401/403은 이 클래스가 아니라 SecurityConfig의 핸들러가 처리한다.
 */
@RestControllerAdvice
public class ApiExceptionHandler {
    @ExceptionHandler(Exception.class)
    public ResponseEntity<Map<String, String>> handleUnexpected(Exception ex) {
        if (ex instanceof org.springframework.web.ErrorResponse error) {
            return ResponseEntity.status(error.getStatusCode()).body(Map.of("message", "요청 경로와 형식을 확인해 주세요."));
        }
        // 내부 예외 메시지와 스택은 응답·오류 집계에 노출하지 않는다.
        org.slf4j.LoggerFactory.getLogger(getClass()).error("Unhandled API failure: {}", ex.getClass().getSimpleName());
        return ResponseEntity.internalServerError().body(Map.of("message", "서버 오류가 발생했습니다. 잠시 후 다시 시도해 주세요."));
    }
    @ExceptionHandler(IllegalArgumentException.class)
    public ResponseEntity<Map<String, String>> handleArgument(IllegalArgumentException ex) {
        return ResponseEntity.badRequest().body(Map.of("message", ex.getMessage() == null ? "입력값을 확인해 주세요." : ex.getMessage()));
    }
    @ExceptionHandler({org.springframework.web.bind.MissingRequestHeaderException.class,
            org.springframework.web.bind.MissingServletRequestParameterException.class,
            org.springframework.web.method.annotation.MethodArgumentTypeMismatchException.class})
    public ResponseEntity<Map<String, String>> handleRequest(Exception ex) {
        return ResponseEntity.badRequest().body(Map.of("message", "요청 형식과 요청 ID를 확인해 주세요."));
    }
    @ExceptionHandler({org.springframework.dao.OptimisticLockingFailureException.class, org.springframework.dao.PessimisticLockingFailureException.class})
    public ResponseEntity<Map<String, String>> handleConcurrent(Exception ex) {
        return ResponseEntity.status(409).body(Map.of("message", "다른 요청과 충돌했습니다. 새로고침 후 다시 시도해 주세요."));
    }
    @ExceptionHandler(DataIntegrityViolationException.class)
    public ResponseEntity<Map<String, String>> handleConflict(DataIntegrityViolationException ex) {
        // SQL·제약 조건 이름·내부 스택을 응답에 노출하지 않는다. 현재는 충돌을 일반 문구로 묶는다.
        return ResponseEntity.status(409).body(Map.of("message", "이미 등록된 정보이거나 저장 조건에 맞지 않습니다."));
    }

    @ExceptionHandler(HttpMessageNotReadableException.class)
    public ResponseEntity<Map<String, String>> handleUnreadable(HttpMessageNotReadableException ex) {
        return ResponseEntity.badRequest().body(Map.of("message", "요청 형식을 확인해 주세요."));
    }

    @ExceptionHandler(BusinessException.class)
    public ResponseEntity<Map<String, String>> handleBusiness(BusinessException ex) {
        return ResponseEntity.status(ex.getStatus()).body(Map.of("message", ex.getMessage()));
    }

    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ResponseEntity<Map<String, String>> handleValidation(MethodArgumentNotValidException ex) {
        // @Valid 검증에서 발생한 첫 오류만 반환한다. 잘못 입력한 실제 값은 응답에 넣지 않는다.
        String message = ex.getBindingResult().getFieldErrors().stream()
                .findFirst().map(error -> error.getField() + ": " + error.getDefaultMessage())
                .orElse("잘못된 요청입니다.");
        return ResponseEntity.badRequest().body(Map.of("message", message));
    }
}
