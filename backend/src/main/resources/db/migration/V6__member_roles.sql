-- 기존 회원과 자산 데이터는 보존하고, 권한을 명시적으로 부여하기 전까지 USER로 유지한다.
ALTER TABLE members ADD COLUMN role VARCHAR(10) NOT NULL DEFAULT 'USER';
ALTER TABLE members ADD CONSTRAINT chk_member_role CHECK (role IN ('USER', 'ADMIN'));
