package com.assetflow.board.controller;

import com.assetflow.board.dto.BoardDtos.*;
import com.assetflow.board.service.BoardService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/board/posts")
public class BoardController {
    private final BoardService service;
    public BoardController(BoardService service) { this.service = service; }
    @GetMapping public PageResult<Item> list(@AuthenticationPrincipal Jwt jwt,@RequestParam(defaultValue="0") int page,@RequestParam(defaultValue="false") boolean deleted) { return service.list(Long.parseLong(jwt.getSubject()),page,deleted); }
    @GetMapping("/{id}") public Detail get(@AuthenticationPrincipal Jwt jwt,@PathVariable long id) { return service.get(Long.parseLong(jwt.getSubject()),id); }
    @PostMapping public ResponseEntity<Detail> create(@AuthenticationPrincipal Jwt jwt,@Valid @RequestBody Create body) {
        Detail created = service.create(Long.parseLong(jwt.getSubject()),body);
        return ResponseEntity.created(java.net.URI.create("/api/v1/board/posts/"+created.id())).body(created);
    }
    @PatchMapping("/{id}") public Detail update(@AuthenticationPrincipal Jwt jwt,@PathVariable long id,@Valid @RequestBody Update body) { return service.update(Long.parseLong(jwt.getSubject()),id,body); }
    @DeleteMapping("/{id}") public ResponseEntity<Void> delete(@AuthenticationPrincipal Jwt jwt,@PathVariable long id,@RequestParam long version) {
        service.delete(Long.parseLong(jwt.getSubject()),id,version); return ResponseEntity.noContent().build();
    }
    @GetMapping("/{id}/history") public PageResult<History> history(@AuthenticationPrincipal Jwt jwt,@PathVariable long id,@RequestParam(defaultValue="0") int page) { return service.history(Long.parseLong(jwt.getSubject()),id,page); }
}
