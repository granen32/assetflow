package com.assetflow.auth;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

import com.assetflow.auth.service.TokenService;
import com.assetflow.member.repository.MemberRepository;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockCookie;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;

@SpringBootTest(properties = {
    "spring.datasource.url=jdbc:h2:mem:password-change;MODE=PostgreSQL;DB_CLOSE_DELAY=-1",
    "spring.datasource.username=sa", "spring.datasource.password=",
    "assetflow.auth.jwt-secret=integration-test-secret-at-least-32-bytes", "assetflow.auth.rate-limit=1000"
})
@AutoConfigureMockMvc
class PasswordChangeIntegrationTest {
    @Autowired MockMvc mvc;
    @Autowired ObjectMapper json;
    @Autowired MemberRepository members;
    @Autowired PasswordEncoder passwords;
    @Autowired com.assetflow.auth.service.AuthService auth;
    @Autowired TokenService tokens;

    private MockHttpServletRequestBuilder csrf(MockHttpServletRequestBuilder request) throws Exception {
        var response = mvc.perform(get("/api/v1/auth/csrf")).andReturn().getResponse();
        var body = json.readTree(response.getContentAsString());
        var cookie = response.getHeaders("Set-Cookie").stream().filter(c -> c.startsWith("XSRF-TOKEN=")).findFirst().orElseThrow();
        return request.cookie(MockCookie.parse(cookie)).header(body.get("headerName").asText(),body.get("token").asText());
    }
    private MockCookie register(String email) throws Exception {
        var response = mvc.perform(csrf(post("/api/v1/auth/register")).contentType(MediaType.APPLICATION_JSON)
                .content(json.writeValueAsString(java.util.Map.of("email",email,"nickname","Password tester","password","old-password-1234"))))
                .andExpect(status().isCreated()).andReturn().getResponse();
        return MockCookie.parse(response.getHeaders("Set-Cookie").stream().filter(c -> c.startsWith(TokenService.COOKIE_NAME+"=")).findFirst().orElseThrow());
    }
    private String body(String current, String next) throws Exception {
        return json.writeValueAsString(java.util.Map.of("currentPassword",current,"newPassword",next));
    }
    @Test void changesHashAndRejectsOldPassword() throws Exception {
        var cookie = register("change@example.test");
        // 같은 회원의 두 번째 기기도 독립 쿠키를 발급받는다.
        var secondLogin = mvc.perform(csrf(post("/api/v1/auth/login")).contentType(MediaType.APPLICATION_JSON)
                .content(json.writeValueAsString(java.util.Map.of("email","change@example.test","password","old-password-1234"))))
                .andExpect(status().isOk()).andReturn().getResponse();
        var otherDevice = MockCookie.parse(secondLogin.getHeaders("Set-Cookie").stream().filter(c -> c.startsWith(TokenService.COOKIE_NAME+"=")).findFirst().orElseThrow());
        mvc.perform(csrf(patch("/api/v1/auth/password")).cookie(cookie).contentType(MediaType.APPLICATION_JSON)
                .content(body("old-password-1234","new-password-1234")))
                .andExpect(status().isNoContent()).andExpect(header().string("Set-Cookie", org.hamcrest.Matchers.containsString("Max-Age=0")));
        var stored = members.findByEmail("change@example.test").orElseThrow();
        assertThat(passwords.matches("new-password-1234",stored.getPasswordHash())).isTrue();
        mvc.perform(get("/api/v1/auth/me").cookie(cookie)).andExpect(status().isUnauthorized());
        mvc.perform(get("/api/v1/auth/me").cookie(otherDevice)).andExpect(status().isUnauthorized());
        assertThat(stored.getAuthVersion()).isEqualTo(1);
        for (String password : new String[]{"old-password-1234","new-password-1234"}) {
            mvc.perform(csrf(post("/api/v1/auth/login")).contentType(MediaType.APPLICATION_JSON)
                    .content(json.writeValueAsString(java.util.Map.of("email","change@example.test","password",password))))
                    .andExpect(status().is(password.startsWith("old") ? 401 : 200));
        }
    }
    @Test void rejectsWrongSameInvalidAndMissingCsrf() throws Exception {
        var cookie = register("invalid-change@example.test");
        mvc.perform(patch("/api/v1/auth/password").cookie(cookie).contentType(MediaType.APPLICATION_JSON).content(body("old-password-1234","new-password-1234")))
                .andExpect(status().isForbidden());
        for (String[] values : new String[][]{{"wrong-password","new-password-1234"},{"old-password-1234","old-password-1234"},{"old-password-1234","short"},{"old-password-1234","가".repeat(25)}}) {
            mvc.perform(csrf(patch("/api/v1/auth/password")).cookie(cookie).contentType(MediaType.APPLICATION_JSON).content(body(values[0],values[1])))
                    .andExpect(status().isBadRequest());
        }
        mvc.perform(csrf(patch("/api/v1/auth/password")).contentType(MediaType.APPLICATION_JSON).content(body("old-password-1234","new-password-1234")))
                .andExpect(status().isUnauthorized());
    }
    @Test void loginVerifiedBeforePasswordChangeCannotMintANewVersionAfterChange() throws Exception {
        var cookie = register("login-race@example.test");
        var verified = auth.login(new com.assetflow.auth.dto.LoginRequest("login-race@example.test","old-password-1234"));
        mvc.perform(csrf(patch("/api/v1/auth/password")).cookie(cookie).contentType(MediaType.APPLICATION_JSON)
                .content(body("old-password-1234","new-password-1234"))).andExpect(status().isNoContent());
        var lateCookie = MockCookie.parse(tokens.loginCookie(verified.member().id(),verified.authVersion()).toString());
        mvc.perform(get("/api/v1/auth/me").cookie(lateCookie)).andExpect(status().isUnauthorized());
    }
}
