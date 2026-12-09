package com.assetflow.auth;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

import com.assetflow.auth.service.MasterAccountService;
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

@SpringBootTest(properties = {
    "spring.datasource.url=jdbc:h2:mem:master;MODE=PostgreSQL;DB_CLOSE_DELAY=-1",
    "spring.datasource.username=sa", "spring.datasource.password=",
    "assetflow.auth.jwt-secret=integration-test-secret-at-least-32-bytes",
    "assetflow.master.enabled=true", "assetflow.master.email=master@assetflow.local",
    "assetflow.master.password=test-master-password-1234"
})
@AutoConfigureMockMvc
class MasterAccountIntegrationTest {
    @Autowired MockMvc mvc;
    @Autowired ObjectMapper json;
    @Autowired MemberRepository members;
    @Autowired MasterAccountService master;
    @Autowired PasswordEncoder passwords;
    @Autowired org.springframework.jdbc.core.JdbcTemplate jdbc;

    @Test void bootstrapsOnceLogsInAndAccessesAdminWithoutIdConfiguration() throws Exception {
        var member = members.findByEmail("master@assetflow.local").orElseThrow();
        assertThat(passwords.matches("test-master-password-1234", member.getPasswordHash())).isTrue();
        assertThat(member.getRole()).isEqualTo(com.assetflow.member.domain.MemberRole.ADMIN);
        master.run(null);
        assertThat(members.count()).isEqualTo(1);
        var csrf = mvc.perform(get("/api/v1/auth/csrf")).andExpect(status().isOk()).andReturn().getResponse();
        var token = json.readTree(csrf.getContentAsString());
        var cookie = MockCookie.parse(csrf.getHeaders("Set-Cookie").stream().filter(c -> c.startsWith("XSRF-TOKEN=")).findFirst().orElseThrow());
        var login = mvc.perform(post("/api/v1/auth/login").cookie(cookie)
                .header(token.get("headerName").asText(),token.get("token").asText())
                .contentType(MediaType.APPLICATION_JSON).content("{\"email\":\"master@assetflow.local\",\"password\":\"test-master-password-1234\"}"))
                .andExpect(status().isOk()).andExpect(jsonPath("$.role").value("ADMIN")).andReturn().getResponse();
        var auth = MockCookie.parse(login.getHeaders("Set-Cookie").stream().filter(c -> c.startsWith("assetflow_access=")).findFirst().orElseThrow());
        mvc.perform(get("/api/v1/admin/errors").cookie(auth))
                .andExpect(status().isOk()).andExpect(jsonPath("$.testsEnabled").value(false));
        // 초기화가 비활성이어도 DB 등급만으로 접근한다. 기존 JWT의 권한 주장도 신뢰하지 않는다.
        new MasterAccountService(members,passwords,false,"","").run(null);
        mvc.perform(get("/api/v1/admin/errors").cookie(auth)).andExpect(status().isOk());
        jdbc.update("UPDATE members SET role='USER' WHERE id=?", member.getId());
        mvc.perform(get("/api/v1/admin/errors").cookie(auth).header("X-Role","ADMIN")).andExpect(status().isForbidden());
        mvc.perform(get("/api/v1/auth/me").cookie(auth)).andExpect(jsonPath("$.role").value("USER"));
    }
}
