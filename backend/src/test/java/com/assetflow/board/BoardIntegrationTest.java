package com.assetflow.board;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

import com.assetflow.auth.service.TokenService;
import com.assetflow.member.domain.Member;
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

@SpringBootTest(properties={
    "spring.datasource.url=${TEST_DB_URL:jdbc:h2:mem:board;MODE=PostgreSQL;DB_CLOSE_DELAY=-1}",
    "spring.datasource.username=${TEST_DB_USERNAME:sa}","spring.datasource.password=${TEST_DB_PASSWORD:}",
    "assetflow.auth.jwt-secret=integration-test-secret-at-least-32-bytes", "assetflow.auth.rate-limit=1000"
})
@AutoConfigureMockMvc
class BoardIntegrationTest {
    @org.springframework.beans.factory.annotation.Value("${spring.datasource.url}") String databaseUrl;
    @org.junit.jupiter.api.BeforeEach void ensureTestDatabase() {
        if (!databaseUrl.startsWith("jdbc:h2:") && !databaseUrl.matches("jdbc:postgresql://[^/]+/assetflow_board_test(?:\\?.*)?"))
            throw new IllegalStateException("게시판 검증 전용 assetflow_board_test DB가 필요합니다.");
    }
    @Autowired MockMvc mvc;
    @Autowired ObjectMapper json;
    @Autowired MemberRepository members;
    @Autowired PasswordEncoder passwords;
    @Autowired TokenService tokens;
    @Autowired org.springframework.jdbc.core.JdbcTemplate jdbc;
    MockCookie account(boolean admin) {
        Member member = new Member(java.util.UUID.randomUUID()+"@example.test","Board user",passwords.encode("password-test-1234"));
        if(admin) member.grantAdmin();
        member = members.saveAndFlush(member);
        return MockCookie.parse(tokens.loginCookie(member.getId()).toString());
    }
    MockHttpServletRequestBuilder csrf(MockHttpServletRequestBuilder request) throws Exception {
        var response=mvc.perform(get("/api/v1/auth/csrf")).andReturn().getResponse();
        var token=json.readTree(response.getContentAsString());
        return request.cookie(MockCookie.parse(response.getHeaders("Set-Cookie").stream().filter(c->c.startsWith("XSRF-TOKEN=")).findFirst().orElseThrow()))
                .header(token.get("headerName").asText(),token.get("token").asText());
    }
    long create(MockCookie actor,String title) throws Exception {
        var response=mvc.perform(csrf(post("/api/v1/board/posts")).cookie(actor).contentType(MediaType.APPLICATION_JSON)
                .content(json.writeValueAsString(java.util.Map.of("title",title,"body","<script>plain text only</script>"))))
                .andExpect(status().isCreated()).andExpect(jsonPath("$.canEdit").value(true)).andReturn();
        return json.readTree(response.getResponse().getContentAsString()).get("id").asLong();
    }
    @Test void crudAuthorizationHistoryConflictAndDeletedVisibility() throws Exception {
        var author=account(false);var stranger=account(false);var admin=account(true);
        long id=create(author,"Original title");
        mvc.perform(get("/api/v1/board/posts/"+id).cookie(stranger)).andExpect(status().isOk()).andExpect(jsonPath("$.canEdit").value(false));
        String update="{\"title\":\"Updated\",\"body\":\"new body\",\"version\":0}";
        mvc.perform(csrf(patch("/api/v1/board/posts/"+id)).cookie(stranger).contentType(MediaType.APPLICATION_JSON).content(update)).andExpect(status().isForbidden());
        mvc.perform(get("/api/v1/board/posts/"+id+"/history").cookie(stranger)).andExpect(status().isForbidden());
        mvc.perform(csrf(patch("/api/v1/board/posts/"+id)).cookie(author).contentType(MediaType.APPLICATION_JSON).content(update)).andExpect(status().isOk()).andExpect(jsonPath("$.version").value(1));
        mvc.perform(csrf(patch("/api/v1/board/posts/"+id)).cookie(author).contentType(MediaType.APPLICATION_JSON).content(update)).andExpect(status().isConflict());
        mvc.perform(csrf(delete("/api/v1/board/posts/"+id+"?version=1")).cookie(stranger)).andExpect(status().isForbidden());
        mvc.perform(csrf(delete("/api/v1/board/posts/"+id+"?version=0")).cookie(admin)).andExpect(status().isConflict());
        mvc.perform(csrf(delete("/api/v1/board/posts/"+id+"?version=1")).cookie(admin)).andExpect(status().isNoContent());
        mvc.perform(get("/api/v1/board/posts/"+id).cookie(author)).andExpect(status().isNotFound());
        mvc.perform(get("/api/v1/board/posts/"+id+"/history").cookie(author)).andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements").value(3)).andExpect(jsonPath("$.content[0].action").value("DELETE"))
                .andExpect(jsonPath("$.content[1].title").value("Updated")).andExpect(jsonPath("$.content[2].title").value("Original title"));
        mvc.perform(get("/api/v1/board/posts?deleted=true").cookie(stranger)).andExpect(jsonPath("$.totalElements").value(0));
        mvc.perform(get("/api/v1/board/posts?deleted=true").cookie(author)).andExpect(jsonPath("$.totalElements").value(1));
        assertThat(jdbc.queryForObject("SELECT COUNT(*) FROM board_posts WHERE id=? AND deleted_at IS NOT NULL",Long.class,id)).isEqualTo(1);
    }
    @Test void validatesInputCsrfAndPaginationWithoutLeakingBodies() throws Exception {
        var user=account(false);
        mvc.perform(get("/api/v1/board/posts")).andExpect(status().isUnauthorized());
        mvc.perform(post("/api/v1/board/posts").cookie(user).contentType(MediaType.APPLICATION_JSON).content("{}"))
                .andExpect(status().isForbidden());
        for(String title:new String[]{" ","x".repeat(121)})
            mvc.perform(csrf(post("/api/v1/board/posts")).cookie(user).contentType(MediaType.APPLICATION_JSON)
                    .content(json.writeValueAsString(java.util.Map.of("title",title,"body","body")))).andExpect(status().isBadRequest());
        mvc.perform(get("/api/v1/board/posts?page=-1").cookie(user)).andExpect(status().isBadRequest());
        create(user,"List entry");
        mvc.perform(get("/api/v1/board/posts").cookie(user)).andExpect(status().isOk()).andExpect(jsonPath("$.content[0].body").doesNotExist());
    }
    @Test void adminCanEditOthersAndRoleRevocationIsImmediate() throws Exception {
        var author=account(false);var admin=account(true);long id=create(author,"Admin edit test");
        String update="{\"title\":\"Admin updated\",\"body\":\"body\",\"version\":0}";
        mvc.perform(csrf(patch("/api/v1/board/posts/"+id)).cookie(admin).contentType(MediaType.APPLICATION_JSON).content(update)).andExpect(status().isOk());
        var me=mvc.perform(get("/api/v1/auth/me").cookie(admin)).andReturn().getResponse();
        jdbc.update("UPDATE members SET role='USER' WHERE id=?",json.readTree(me.getContentAsString()).get("id").asLong());
        mvc.perform(csrf(delete("/api/v1/board/posts/"+id+"?version=1")).cookie(admin)).andExpect(status().isForbidden());
    }
}
