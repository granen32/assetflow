package com.assetflow.diagnostics;

import com.assetflow.diagnostics.repository.ReportRepository;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.util.UUID;
import org.slf4j.LoggerFactory;
import org.springframework.core.Ordered;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;
import org.springframework.web.servlet.HandlerMapping;

@Component
@Order(Ordered.HIGHEST_PRECEDENCE + 10)
public class ErrorCaptureFilter extends OncePerRequestFilter {
    private final ReportRepository repository;
    public ErrorCaptureFilter(ReportRepository repository) { this.repository = repository; }
    @Override protected boolean shouldNotFilter(HttpServletRequest request) { return !request.getRequestURI().startsWith("/api/v1/"); }
    @Override protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain chain) throws ServletException, IOException {
        long start = System.nanoTime();
        UUID trace = UUID.randomUUID();
        response.setHeader("X-Trace-Id", trace.toString());
        try { chain.doFilter(request, response); }
        finally {
            UUID run = (UUID) request.getAttribute("assetflow.testRunId");
            if (response.getStatus() >= 400 || run != null) {
                Object pattern = request.getAttribute(HandlerMapping.BEST_MATCHING_PATTERN_ATTRIBUTE);
                // 필터 단계의 임의 URL과 개인정보를 기록하지 않는다.
                String path = pattern == null ? "/unmapped-or-security" : pattern.toString();
                try { repository.capture(trace, response.getStatus(), path, (System.nanoTime() - start) / 1_000_000, run); }
                catch (RuntimeException ex) { LoggerFactory.getLogger(getClass()).warn("Error report persistence unavailable"); }
            }
        }
    }
}
