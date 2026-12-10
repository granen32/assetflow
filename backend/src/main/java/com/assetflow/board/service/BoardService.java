package com.assetflow.board.service;

import com.assetflow.board.domain.*;
import com.assetflow.board.dto.BoardDtos.*;
import com.assetflow.board.repository.*;
import com.assetflow.member.domain.Member;
import com.assetflow.member.domain.MemberRole;
import com.assetflow.member.repository.MemberRepository;
import com.assetflow.global.exception.BusinessException;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class BoardService {
    private final BoardPostRepository posts;
    private final PostHistoryRepository history;
    private final MemberRepository members;
    public BoardService(BoardPostRepository posts, PostHistoryRepository history, MemberRepository members) {
        this.posts = posts; this.history = history; this.members = members;
    }
    private PageRequest page(int page) {
        if (page < 0 || page > 10000) throw new IllegalArgumentException("페이지 범위를 확인해 주세요.");
        return PageRequest.of(page,20,Sort.by(Sort.Direction.DESC,"id"));
    }
    private Member member(long id) { return members.findById(id).orElseThrow(() -> new BusinessException(HttpStatus.UNAUTHORIZED,"로그인이 필요합니다.")); }
    private Map<Long,String> names(Set<Long> ids) {
        return members.findAllById(ids).stream().collect(Collectors.toMap(Member::getId, Member::getNickname));
    }
    private boolean canEdit(Member actor, BoardPost post) {
        return actor.getId().equals(post.getAuthorId()) || (actor.getRole()==MemberRole.ADMIN && actor.getPasswordHash()!=null);
    }
    private void authorize(Member actor, BoardPost post) {
        if (!canEdit(actor,post)) throw new BusinessException(HttpStatus.FORBIDDEN,"작성자 또는 관리자만 사용할 수 있습니다.");
    }
    private BoardPost post(long id, boolean deletedAllowed) {
        BoardPost post = posts.findById(id).orElseThrow(() -> new BusinessException(HttpStatus.NOT_FOUND,"게시글을 찾을 수 없습니다."));
        if (!deletedAllowed && post.getDeletedAt()!=null) throw new BusinessException(HttpStatus.NOT_FOUND,"게시글을 찾을 수 없습니다.");
        return post;
    }
    private Detail detail(BoardPost post, Member actor) {
        return new Detail(post.getId(),post.getAuthorId(),member(post.getAuthorId()).getNickname(),post.getTitle(),post.getBody(),post.getCreatedAt(),post.getUpdatedAt(),post.getVersion(),canEdit(actor,post));
    }
    @Transactional(readOnly=true)
    public PageResult<Item> list(long actorId, int page, boolean deleted) {
        Member actor = member(actorId);
        boolean admin = actor.getRole()==MemberRole.ADMIN && actor.getPasswordHash()!=null;
        var result = deleted ? (admin ? posts.findByDeletedAtIsNotNull(page(page)) : posts.findByDeletedAtIsNotNullAndAuthorId(actorId,page(page))) : posts.findByDeletedAtIsNull(page(page));
        var authors = names(result.stream().map(BoardPost::getAuthorId).collect(Collectors.toSet()));
        return new PageResult<>(result.stream().map(p -> new Item(p.getId(),p.getAuthorId(),authors.get(p.getAuthorId()),p.getTitle(),p.getCreatedAt(),p.getUpdatedAt(),p.getVersion())).toList(),page,20,result.getTotalElements(),result.getTotalPages());
    }
    @Transactional(readOnly=true)
    public Detail get(long actorId,long id) { return detail(post(id,false),member(actorId)); }
    @Transactional
    public Detail create(long actorId, Create body) {
        Member actor = member(actorId);
        BoardPost post = posts.saveAndFlush(new BoardPost(actorId,body.title().trim(),body.body().trim()));
        history.save(new PostHistory(post,actorId,"CREATE"));
        return detail(post,actor);
    }
    @Transactional
    public Detail update(long actorId,long id, Update body) {
        Member actor = member(actorId); BoardPost post = post(id,false); authorize(actor,post);
        checkVersion(post,body.version()); post.update(body.title().trim(),body.body().trim());
        posts.flush(); history.save(new PostHistory(post,actorId,"UPDATE"));
        return detail(post,actor);
    }
    @Transactional
    public void delete(long actorId,long id,long version) {
        Member actor = member(actorId); BoardPost post = post(id,false); authorize(actor,post);
        checkVersion(post,version); post.delete(); posts.flush(); history.save(new PostHistory(post,actorId,"DELETE"));
    }
    private void checkVersion(BoardPost post,long version) {
        if (post.getVersion()!=version) throw new BusinessException(HttpStatus.CONFLICT,"게시글이 변경되었습니다. 최신 내용을 불러온 후 다시 시도해 주세요.");
    }
    @Transactional(readOnly=true)
    public PageResult<History> history(long actorId,long id,int page) {
        BoardPost post = post(id,true); authorize(member(actorId),post);
        var result = history.findByPostIdOrderByIdDesc(id,page(page));
        var actors = names(result.stream().map(PostHistory::getActorId).collect(Collectors.toSet()));
        return new PageResult<>(result.stream().map(h -> new History(h.getId(),h.getActorId(),actors.get(h.getActorId()),h.getAction(),h.getTitle(),h.getBody(),h.getPostVersion(),h.getOccurredAt())).toList(),page,20,result.getTotalElements(),result.getTotalPages());
    }
}
