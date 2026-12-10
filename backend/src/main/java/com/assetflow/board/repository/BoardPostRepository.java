package com.assetflow.board.repository;

import com.assetflow.board.domain.BoardPost;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

public interface BoardPostRepository extends JpaRepository<BoardPost,Long> {
    Page<BoardPost> findByDeletedAtIsNull(Pageable pageable);
    Page<BoardPost> findByDeletedAtIsNotNull(Pageable pageable);
    Page<BoardPost> findByDeletedAtIsNotNullAndAuthorId(long authorId, Pageable pageable);
}
