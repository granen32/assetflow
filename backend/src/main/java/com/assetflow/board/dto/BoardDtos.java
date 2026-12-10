package com.assetflow.board.dto;

import jakarta.validation.constraints.*;
import java.time.Instant;
import java.util.List;

public final class BoardDtos {
    private BoardDtos() {}
    public record Create(@NotBlank @Size(max=120) String title, @NotBlank @Size(max=10000) String body) {}
    public record Update(@NotBlank @Size(max=120) String title, @NotBlank @Size(max=10000) String body, @NotNull @PositiveOrZero Long version) {}
    public record Item(long id, long authorId, String authorName, String title, Instant createdAt, Instant updatedAt, long version) {}
    public record Detail(long id, long authorId, String authorName, String title, String body, Instant createdAt, Instant updatedAt, long version, boolean canEdit) {}
    public record History(long id, long actorId, String actorName, String action, String title, String body, long postVersion, Instant occurredAt) {}
    public record PageResult<T>(List<T> content, int page, int size, long totalElements, int totalPages) {}
}
