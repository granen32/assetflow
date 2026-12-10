package com.assetflow.board.domain;

import jakarta.persistence.*;
import java.time.Instant;

@Entity
@Table(name="board_post_history")
public class PostHistory {
    @Id @GeneratedValue(strategy=GenerationType.IDENTITY) private Long id;
    @Column(nullable=false) private Long postId;
    @Column(nullable=false) private Long actorId;
    @Column(nullable=false,length=10) private String action;
    @Column(nullable=false,length=120) private String title;
    @Column(nullable=false,length=10000) private String body;
    @Column(nullable=false) private long postVersion;
    @Column(nullable=false) private Instant occurredAt;
    protected PostHistory() {}
    public PostHistory(BoardPost post, long actorId, String action) {
        postId = post.getId(); this.actorId = actorId; this.action = action;
        title = post.getTitle(); body = post.getBody(); postVersion = post.getVersion(); occurredAt = Instant.now();
    }
    public Long getId() { return id; }
    public Long getActorId() { return actorId; }
    public String getAction() { return action; }
    public String getTitle() { return title; }
    public String getBody() { return body; }
    public long getPostVersion() { return postVersion; }
    public Instant getOccurredAt() { return occurredAt; }
}
