package com.assetflow.diagnostics;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;
import com.assetflow.diagnostics.repository.ReportRepository;
import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpServletResponse;

class ErrorCaptureFilterTest {
    @org.springframework.web.bind.annotation.RestController
    static class BrokenController {
        @org.springframework.web.bind.annotation.GetMapping("/api/v1/probe")
        public void fail() { throw new IllegalStateException("secret-database-password"); }
    }
    @Test void unexpectedExceptionsReturnSafe500AndAreCaptured() throws Exception {
        var repository = mock(ReportRepository.class);
        var mvc = org.springframework.test.web.servlet.setup.MockMvcBuilders.standaloneSetup(new BrokenController())
                .setControllerAdvice(new com.assetflow.global.exception.ApiExceptionHandler())
                .addFilters(new ErrorCaptureFilter(repository)).build();
        var result = mvc.perform(org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get("/api/v1/probe"))
                .andExpect(org.springframework.test.web.servlet.result.MockMvcResultMatchers.status().isInternalServerError()).andReturn();
        assertThat(result.getResponse().getContentAsString()).doesNotContain("secret-database-password", "IllegalStateException");
        verify(repository).capture(any(),eq(500),eq("/api/v1/probe"),anyLong(),isNull());
    }
    @Test void persistenceFailurePreservesResponseAndDoesNotStoreRawUrl() throws Exception {
        var repository = mock(ReportRepository.class);
        doThrow(new IllegalStateException("database unavailable")).when(repository).capture(any(),anyInt(),anyString(),anyLong(),nullable(java.util.UUID.class));
        var request = new MockHttpServletRequest("GET", "/api/v1/secret-user-input");
        request.setQueryString("password=secret");
        var response = new MockHttpServletResponse();
        new ErrorCaptureFilter(repository).doFilter(request,response,(req,res) -> {
            ((jakarta.servlet.http.HttpServletResponse) res).setStatus(401);
            res.getWriter().write("original response");
        });
        assertThat(response.getStatus()).isEqualTo(401);
        assertThat(response.getContentAsString()).isEqualTo("original response");
        verify(repository).capture(any(),eq(401),eq("/unmapped-or-security"),anyLong(),isNull());
    }
}
