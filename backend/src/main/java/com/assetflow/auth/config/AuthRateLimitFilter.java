package com.assetflow.auth.config;
import jakarta.servlet.*;
import jakarta.servlet.http.*;
import java.io.IOException;
import java.util.concurrent.ConcurrentHashMap;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;
@Component
public class AuthRateLimitFilter extends OncePerRequestFilter {
    private final int limit;
    public AuthRateLimitFilter(@org.springframework.beans.factory.annotation.Value("${assetflow.auth.rate-limit:20}") int limit) { this.limit = limit; }
    private final ConcurrentHashMap<String, Window> windows = new ConcurrentHashMap<>();
    private static final class Window { long minute; int count; Window(long minute) { this.minute = minute; } }
    @Override
    protected boolean shouldNotFilter(HttpServletRequest request) {
        if ("PATCH".equals(request.getMethod()) && "/api/v1/auth/password".equals(request.getRequestURI())) return false;
        return !"POST".equals(request.getMethod()) || !java.util.Set.of("/api/v1/auth/login", "/api/v1/auth/register", "/api/v1/auth/demo").contains(request.getRequestURI());
    }
    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain chain) throws ServletException, IOException {
        long minute = System.currentTimeMillis() / 60000;
        // 임의 X-Forwarded-For를 믿지 않는다. 다중 서버 배포 시 공유 저장소/엣지 제한으로 교체한다.
        String key = request.getRemoteAddr();
        if (windows.size() > 10000) windows.entrySet().removeIf(e -> e.getValue().minute < minute);
        Window window = windows.computeIfAbsent(key, ignored -> new Window(minute));
        boolean allowed;
        synchronized (window) {
            if (window.minute != minute) { window.minute = minute; window.count = 0; }
            allowed = ++window.count <= limit;
        }
        if (!allowed) {
            response.setStatus(429); response.setHeader("Retry-After", "60"); response.setContentType("application/json;charset=UTF-8");
            response.getWriter().write("{\"message\":\"요청이 많습니다. 잠시 후 다시 시도해 주세요.\"}"); return;
        }
        chain.doFilter(request, response);
    }
}
