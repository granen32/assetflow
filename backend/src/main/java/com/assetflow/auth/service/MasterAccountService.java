package com.assetflow.auth.service;

import com.assetflow.member.domain.Member;
import com.assetflow.member.repository.MemberRepository;
import java.nio.charset.StandardCharsets;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** 최초 관리자 계정의 ADMIN 등급을 DB에 저장한다. 이후에는 초기화 설정 없이 일반 로그인한다. */
@Service
public class MasterAccountService implements ApplicationRunner {
    private final MemberRepository members;
    private final PasswordEncoder passwords;
    private final boolean enabled;
    private final String email;
    private final String password;

    public MasterAccountService(MemberRepository members, PasswordEncoder passwords,
            @Value("${assetflow.master.enabled:false}") boolean enabled,
            @Value("${assetflow.master.email:master@assetflow.local}") String email,
            @Value("${assetflow.master.password:}") String password) {
        this.members = members;
        this.passwords = passwords;
        this.enabled = enabled;
        this.email = email.trim();
        this.password = password;
    }

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        if (!enabled) return;
        if (email.length() > 255 || !email.matches("[^\\s@]+@[^\\s@]+\\.[^\\s@]+")
                || password.length() < 12 || password.getBytes(StandardCharsets.UTF_8).length > 72) {
            throw new IllegalStateException("마스터 이메일과 비밀번호(12자 이상, UTF-8 72바이트 이하)를 서버 환경변수로 설정해 주세요.");
        }
        Member member = members.findByEmail(email).orElse(null);
        if (member == null) {
            member = new Member(email, "마스터 관리자", passwords.encode(password));
            member.grantAdmin();
            members.saveAndFlush(member);
        } else if (member.getPasswordHash() == null || !passwords.matches(password, member.getPasswordHash())) {
            // 같은 이메일의 회원을 비밀번호 확인 없이 승격하거나 기존 비밀번호를 덮어쓰지 않는다.
            throw new IllegalStateException("기존 마스터 이메일의 비밀번호가 일치하지 않습니다. 계정을 덮어쓰지 않습니다.");
        }
        member.grantAdmin();
    }
}
