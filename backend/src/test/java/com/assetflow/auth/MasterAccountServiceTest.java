package com.assetflow.auth;

import static org.assertj.core.api.Assertions.assertThat;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

import com.assetflow.auth.service.MasterAccountService;
import com.assetflow.member.domain.Member;
import com.assetflow.member.repository.MemberRepository;
import java.util.Optional;
import org.junit.jupiter.api.Test;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;

class MasterAccountServiceTest {
    private final MemberRepository members = mock(MemberRepository.class);
    private final BCryptPasswordEncoder passwords = new BCryptPasswordEncoder();
    private final String secret = "test-master-password-1234";
    private MasterAccountService service(boolean enabled, String password) {
        return new MasterAccountService(members, passwords, enabled, "master@assetflow.local", password);
    }
    @Test void createsHashedMasterAndReusesMatchingAccount() {
        var stored = new Member("master@assetflow.local", "test", passwords.encode(secret));
        when(members.findByEmail(anyString())).thenReturn(Optional.empty());
        when(members.saveAndFlush(any(Member.class))).thenAnswer(invocation -> {
            Member created = invocation.getArgument(0);
            assertThat(created.getPasswordHash()).isNotEqualTo(secret);
            assertThat(passwords.matches(secret, created.getPasswordHash())).isTrue();
            assertThat(created.getRole()).isEqualTo(com.assetflow.member.domain.MemberRole.ADMIN);
            return stored;
        });
        var master = service(true, secret);
        master.run(null);
        when(members.findByEmail(anyString())).thenReturn(Optional.of(stored));
        master.run(null);
        assertThat(stored.getRole()).isEqualTo(com.assetflow.member.domain.MemberRole.ADMIN);
        verify(members,times(1)).saveAndFlush(any());
    }
    @Test void rejectsWrongPasswordAndDemoWithoutOverwriting() {
        when(members.findByEmail(anyString())).thenReturn(Optional.of(new Member("master@assetflow.local", "기존", passwords.encode(secret))));
        assertThrows(IllegalStateException.class, () -> service(true, "wrong-password-1234").run(null));
        when(members.findByEmail(anyString())).thenReturn(Optional.of(new Member("master@assetflow.local", "데모")));
        assertThrows(IllegalStateException.class, () -> service(true, secret).run(null));
        verify(members,never()).saveAndFlush(any());
    }
    @Test void disabledDoesNothingAndInvalidPasswordsFailClosed() {
        var disabled = service(false, "");
        disabled.run(null);
        assertThrows(IllegalStateException.class, () -> service(true, "short").run(null));
        assertThrows(IllegalStateException.class, () -> service(true, "가".repeat(25)).run(null));
        verifyNoInteractions(members);
    }
}
