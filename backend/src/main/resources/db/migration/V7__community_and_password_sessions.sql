ALTER TABLE members ADD COLUMN auth_version BIGINT NOT NULL DEFAULT 0;

CREATE TABLE board_posts (
    id BIGSERIAL PRIMARY KEY,
    author_id BIGINT NOT NULL REFERENCES members(id),
    title VARCHAR(120) NOT NULL,
    body VARCHAR(10000) NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL,
    deleted_at TIMESTAMP WITH TIME ZONE,
    version BIGINT NOT NULL DEFAULT 0
);
CREATE INDEX idx_board_posts_active ON board_posts(deleted_at, created_at, id);
CREATE TABLE board_post_history (
    id BIGSERIAL PRIMARY KEY,
    post_id BIGINT NOT NULL REFERENCES board_posts(id),
    actor_id BIGINT NOT NULL REFERENCES members(id),
    action VARCHAR(10) NOT NULL CHECK(action IN ('CREATE','UPDATE','DELETE')),
    title VARCHAR(120) NOT NULL,
    body VARCHAR(10000) NOT NULL,
    post_version BIGINT NOT NULL,
    occurred_at TIMESTAMP WITH TIME ZONE NOT NULL
);
CREATE INDEX idx_board_history_post ON board_post_history(post_id, id);
