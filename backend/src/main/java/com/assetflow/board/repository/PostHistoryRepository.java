package com.assetflow.board.repository;

import com.assetflow.board.domain.PostHistory;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

public interface PostHistoryRepository extends JpaRepository<PostHistory,Long> {
    Page<PostHistory> findByPostIdOrderByIdDesc(long postId, Pageable pageable);
}
