package com.assetflow.board.domain;

import jakarta.persistence.*;
import java.time.Instant;

@Entity
@Table(name = "board_posts")
public class BoardPost {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY) private Long id;
    @Column(nullable=false) private Long authorId;
    @Column(nullable=false,length=120) private String title;
    @Column(nullable=false,length=10000) private String body;
    @Column(nullable=false) private Instant createdAt;
    @Column(nullable=false) private Instant updatedAt;
    private Instant deletedAt;
    @Version private long version;
    protected BoardPost() {}
    public BoardPost(long authorId, String title, String body) {
        this.authorId = authorId; this.title = title; this.body = body;
        createdAt = updatedAt = Instant.now();
    }
    public void update(String title, String body) { this.title = title; this.body = body; updatedAt = Instant.now(); }
    public void delete() { deletedAt = updatedAt = Instant.now(); }
    public Long getId() { return id; }
    public Long getAuthorId() { return authorId; }
    public String getTitle() { return title; }
    public String getBody() { return body; }
    public Instant getCreatedAt() { return createdAt; }
    public Instant getUpdatedAt() { return updatedAt; }
    public Instant getDeletedAt() { return deletedAt; }
    public long getVersion() { return version; }
}
