package com.assetflow.auth;
import com.assetflow.auth.config.AuthRateLimitFilter;
import org.junit.jupiter.api.Test;
import org.springframework.mock.web.*;
import static org.assertj.core.api.Assertions.assertThat;
class AuthRateLimitTest {
    @Test
    void limitsSameRemoteAddressAndDoesNotTrustForwardedHeader() throws Exception {
        var filter = new AuthRateLimitFilter(1);
        var first = new MockHttpServletRequest("POST", "/api/v1/auth/login");
        var firstResponse = new MockHttpServletResponse();
        filter.doFilter(first, firstResponse, (request, response) -> {});
        assertThat(firstResponse.getStatus()).isEqualTo(200);
        var second = new MockHttpServletRequest("POST", "/api/v1/auth/login");
        second.addHeader("X-Forwarded-For", "203.0.113.1");
        var secondResponse = new MockHttpServletResponse();
        filter.doFilter(second, secondResponse, (request, response) -> {});
        assertThat(secondResponse.getStatus()).isEqualTo(429);
        assertThat(secondResponse.getHeader("Retry-After")).isEqualTo("60");
    }
}
