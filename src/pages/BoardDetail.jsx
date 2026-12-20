import { useContext, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { ArrowLeft, Heart, MessageCircle, Pencil, Trash2, UserRound } from 'lucide-react';
import Header from '../components/Header';
import { AuthContext } from '../contexts/AuthContext';
import { apiRequest } from '../services/apiClient';
import { isBoardOwner, apiErrorMessage } from '../utils/boardOwnership';
import '../styles/Board.css';
import '../styles/BoardDetail.css';
import Nickname from '../components/Nickname';

// 백엔드 응답을 화면에서 쓰던 이름으로 변환 (좋아요는 API 연결 전이라 0)
const categoryNames = { INFO: '정보용', COMMUNITY: '소통용', SUGGESTION: '건의용' };
const toPost = data => ({
    ...data,
    category: categoryNames[data.boardType],
    author: data.nickName,
    authorTag: data.nicknameTag,
    date: data.createdAt,
    likes: 0,
    likedBy: []
});

// StrictMode에서 effect가 두 번 실행돼도 상세 조회는 한 번만 요청 (조회수 중복 증가 방지)
const pending = new Map();
function getPostOnce(id) {
    if (!pending.has(id)) {
        pending.set(
            id,
            apiRequest(`/api/boards/${id}`, { auth: false }).finally(() => pending.delete(id))
        );
    }
    return pending.get(id);
}

// 1. 주소의 게시글 ID가 바뀌면 상세 화면 상태도 초기화
export default function BoardDetail() {
    const { id } = useParams();
    return <Detail key={id} id={id} />;
}

function Detail({ id }) {
    // 2. 로그인 정보와 게시글 상태
    const navigate = useNavigate();
    const { user, status, isAuthenticated } = useContext(AuthContext);
    const [detail, setPost] = useState(null);
    const [commentResult, setCommentResult] = useState(null);
    const [commentRetry, setCommentRetry] = useState(0);
    const [commentBusy, setCommentBusy] = useState(false);
    const [commentActionError, setCommentActionError] = useState('');
    const [postBusy, setPostBusy] = useState(false);
    const [postError, setPostError] = useState('');
    const [postActionError, setPostActionError] = useState('');
    const [editingId, setEditingId] = useState(null);
    const [editText, setEditText] = useState('');
    const [loading, setLoading] = useState(true);
    const [comment, setComment] = useState('');
    const [editing, setEditing] = useState(false);
    const [title, setTitle] = useState('');
    const [content, setContent] = useState('');
    const userId = isAuthenticated && user?.id != null ? String(user.id) : null;
    const commentKey = JSON.stringify([userId, commentRetry]);
    const commentLoading = status === 'loading' || commentResult?.key !== commentKey;
    const commentListError = commentLoading ? '' : commentResult.error;
    const comments = commentLoading ? [] : commentResult.items;
    const canComment = userId !== null && !commentLoading && !commentListError;
    // 화면에서 쓰던 형태로 게시글과 댓글을 합치기
    const post = detail && {
        ...detail,
        comments: comments.length,
        replies: comments.map(c => ({
            id: c.id,
            author: c.authorName,
            authorTag: c.authorNicknameTag,
            content: c.content,
            date: new Date(c.createdAt).toLocaleString('ko-KR'),
            mine: c.mine === true // 서버가 해당 로그인 사용자 본인의 댓글인지 판별
        }))
    };
    // 닉네임은 중복될 수 있어 태그까지 같아야 내 글이다
    const isOwner = isAuthenticated && isBoardOwner(user, post);
    const liked = false;

    useEffect(() => {
        let active = true;
        getPostOnce(id)
            .then(data => {
                if (active) setPost(toPost(data));
            })
            .catch(error => {
                if (active) setPostError(apiErrorMessage(error, '게시글을 불러오지 못했습니다.'));
            })
            .finally(() => {
                if (active) setLoading(false);
            });
        return () => {
            active = false;
        };
    }, [id]);

    // 댓글 목록의 mine은 인증 상태에 따라 달라진다.
    // 공개 GET은 만료된 토큰으로 요청해도 200(비로그인 데이터)이 올 수 있으므로
    // 로그인 상태에서는 먼저 보호된 내 정보 API로 인증 상태를 확인한다.
    useEffect(() => {
        if (status === 'loading') return;
        let active = true;
        async function fetchComments() {
            try {
                if (userId !== null) await apiRequest('/api/members/me');
                if (!active) return;
                const items = await apiRequest(`/api/boards/${id}/comments`, { auth: userId !== null });
                if (!Array.isArray(items)) throw new Error('댓글 응답 형식이 올바르지 않습니다.');
                if (active) setCommentResult({ key: commentKey, items, error: '' });
            } catch (error) {
                if (active) setCommentResult({
                    key: commentKey,
                    items: [],
                    error: apiErrorMessage(error, '댓글을 불러오지 못했습니다.')
                });
            }
        }
        fetchComments();
        return () => { active = false; };
    }, [id, userId, status, commentKey]);

    // 성공한 서버 요청의 결과만 반영한다. 재조회 실패를 등록 실패로 표시하지 않는다.
    function changeComments(transform) {
        setCommentResult(previous => previous?.key === commentKey
            ? { ...previous, items: transform(previous.items) }
            : previous);
    }

    // 3. 좋아요 (백엔드 API 연결 전)
    function toggleLike() {
        alert('좋아요 기능은 준비 중입니다.');
    }

    // 4. 댓글 등록·수정·삭제
    async function addComment(event) {
        event.preventDefault();
        if (userId === null) {
            navigate('/login');
            return;
        }
        if (!canComment || commentBusy || !comment.trim()) return;
        setCommentBusy(true);
        setCommentActionError('');
        try {
            const created = await apiRequest(`/api/boards/${id}/comments`, {
                method: 'POST',
                body: { content: comment.trim() }
            });
            setComment('');
            if (created?.id != null) {
                changeComments(items => [...items.filter(item => item.id !== created.id), created]);
            } else {
                setCommentRetry(value => value + 1);
            }
        } catch (error) {
            setCommentActionError(apiErrorMessage(error, '댓글 등록에 실패했습니다.'));
        } finally {
            setCommentBusy(false);
        }
    }

    async function updateComment(event) {
        event.preventDefault();
        const reply = comments.find(item => item.id === editingId);
        if (!canComment || commentBusy || reply?.mine !== true || !editText.trim()) return;
        const updatedContent = editText.trim();
        const replyId = editingId;
        setCommentBusy(true);
        setCommentActionError('');
        try {
            await apiRequest(`/api/comments/${replyId}`, {
                method: 'PUT',
                body: { content: updatedContent }
            });
            changeComments(items => items.map(item => item.id === replyId ? { ...item, content: updatedContent } : item));
            setEditingId(null);
        } catch (error) {
            setCommentActionError(apiErrorMessage(error, '댓글 수정에 실패했습니다.'));
        } finally {
            setCommentBusy(false);
        }
    }

    async function deleteComment(reply) {
        if (!canComment || commentBusy || reply.mine !== true || !confirm('댓글을 삭제하시겠습니까?')) return;
        setCommentBusy(true);
        setCommentActionError('');
        try {
            await apiRequest(`/api/comments/${reply.id}`, { method: 'DELETE' });
            changeComments(items => items.filter(item => item.id !== reply.id));
            if (editingId === reply.id) setEditingId(null);
        } catch (error) {
            setCommentActionError(apiErrorMessage(error, '댓글 삭제에 실패했습니다.'));
        } finally {
            setCommentBusy(false);
        }
    }

    // 5. 본인 게시글 수정 및 삭제
    async function saveEdit(event) {
        event.preventDefault();
        if (!isOwner || postBusy || !title.trim() || !content.trim()) return;
        setPostBusy(true);
        setPostActionError('');
        try {
            const data = await apiRequest(`/api/boards/${id}`, {
                method: 'PUT',
                body: { title: title.trim(), content: content.trim() }
            });
            setPost(toPost(data));
            setEditing(false);
        } catch (error) {
            setPostActionError(apiErrorMessage(error, '게시글 수정에 실패했습니다.'));
        } finally {
            setPostBusy(false);
        }
    }

    async function deletePost() {
        if (!isOwner || postBusy || !confirm('게시글을 삭제하시겠습니까?')) return;
        setPostBusy(true);
        setPostActionError('');
        try {
            await apiRequest(`/api/boards/${id}`, { method: 'DELETE' });
            navigate(`/board?category=${encodeURIComponent(post.category)}`);
        } catch (error) {
            setPostActionError(apiErrorMessage(error, '게시글 삭제에 실패했습니다.'));
        } finally {
            setPostBusy(false);
        }
    }

    if (loading) return <Header />;

    // 6. 화면 구성
    return (
        <>
            <Header />
            <main className="board-page bd-page">
                <div className="board-container">
                    <div className="board-heading">
                        <span className="board-heading-icon">
                            <MessageCircle size={32} />
                        </span>
                        <div>
                            <h1>커뮤니티</h1>
                            <p>함께 성장하는 개발자들의 공간</p>
                        </div>
                    </div>
                    <Link
                        className="bd-back"
                        to={
                            post ? `/board?category=${encodeURIComponent(post.category)}` : '/board'
                        }
                    >
                        <ArrowLeft size={20} /> 목록으로
                    </Link>
                    {!post ? (
                        <section className="bd-card" role="alert">{postError || '게시글을 찾을 수 없습니다.'}</section>
                    ) : (
                        <>
                            <section className="bd-card">
                                <div className="bd-top">
                                    <span className="bd-category">{post.category}</span>
                                    {isOwner && !editing && (
                                        <div className="bd-actions">
                                            <button
                                                type="button"
                                                disabled={postBusy}
                                                onClick={() => {
                                                    setPostActionError('');
                                                    setTitle(post.title);
                                                    setContent(post.content);
                                                    setEditing(true);
                                                }}
                                            >
                                                <Pencil size={17} /> 수정
                                            </button>
                                            <button type="button" disabled={postBusy} onClick={deletePost}>
                                                <Trash2 size={17} /> 삭제
                                            </button>
                                        </div>
                                    )}
                                </div>
                                {postActionError && <p className="bd-error" role="alert">{postActionError}</p>}
                                {editing && isOwner ? (
                                    <form className="bd-edit" onSubmit={saveEdit}>
                                        <input
                                            aria-label="제목"
                                            maxLength={100}
                                            value={title}
                                            onChange={e => setTitle(e.target.value)}
                                            required
                                        />
                                        <textarea
                                            aria-label="본문"
                                            value={content}
                                            onChange={e => setContent(e.target.value)}
                                            required
                                        />
                                        <div className="bw-markdown-preview">
                                            <h4>미리보기</h4>
                                            <div className="board-markdown">
                                                <ReactMarkdown remarkPlugins={[remarkGfm]} skipHtml>
                                                    {content || '작성한 내용이 여기에 표시됩니다.'}
                                                </ReactMarkdown>
                                            </div>
                                        </div>
                                        <div className="bd-actions">
                                            <button type="button" disabled={postBusy} onClick={() => setEditing(false)}>
                                                취소
                                            </button>
                                            <button className="bd-primary" type="submit" disabled={postBusy || !title.trim() || !content.trim()}>
                                                {postBusy ? '저장 중...' : '저장'}
                                            </button>
                                        </div>
                                    </form>
                                ) : (
                                    <>
                                        <h2>{post.title}</h2>
                                        <div className="bd-author">
                                            <UserRound size={20} /> <Nickname name={post.author} tag={post.authorTag} />
                                            <span> | </span>
                                            <time>
                                                {post.date?.slice(0, 10).replaceAll('-', '.') || '—'}
                                            </time>
                                        </div>
                                        <div className="bd-content board-markdown">
                                            <ReactMarkdown remarkPlugins={[remarkGfm]} skipHtml>
                                                {post.content}
                                            </ReactMarkdown>
                                        </div>
                                    </>
                                )}
                                <div className="bd-reactions">
                                    <button
                                        type="button"
                                        aria-pressed={liked}
                                        className={liked ? 'bd-liked' : ''}
                                        onClick={toggleLike}
                                    >
                                        <Heart size={23} fill={liked ? 'currentColor' : 'none'} /> 좋아요 {post.likes}
                                    </button>
                                    <span>
                                        <MessageCircle size={23} /> 댓글 {post.comments}
                                    </span>
                                </div>
                            </section>
                            <section className="bd-card">
                                <h3>
                                    댓글 <span>{post.comments}</span>
                                </h3>
                                <form className="bd-comment-form" onSubmit={addComment}>
                                    <textarea
                                        aria-label="댓글"
                                        placeholder={
                                            isAuthenticated
                                                ? '댓글을 입력하세요.'
                                                : '로그인 후 댓글을 작성할 수 있습니다.'
                                        }
                                        maxLength={1000}
                                        value={comment}
                                        onChange={e => setComment(e.target.value)}
                                        disabled={!canComment || commentBusy}
                                    />
                                    <button
                                        className="bd-primary"
                                        type="submit"
                                        disabled={!canComment || commentBusy || !comment.trim()}
                                    >
                                        등록
                                    </button>
                                </form>
                                {commentActionError && <p className="bd-error" role="alert">{commentActionError}</p>}
                                {commentLoading ? (
                                    <p className="bd-muted" role="status">댓글을 불러오는 중입니다.</p>
                                ) : commentListError ? (
                                    <div>
                                        <p className="bd-error" role="alert">{commentListError}</p>
                                        <button type="button" className="bd-primary" onClick={() => setCommentRetry(value => value + 1)}>다시 시도</button>
                                    </div>
                                ) : post.replies.length === 0 && (
                                    <p className="bd-muted">등록된 댓글이 없습니다.</p>
                                )}
                                {post.replies.map(reply => (
                                    <article className="bd-reply" key={reply.id}>
                                        <div className="bd-author">
                                            <UserRound size={20} /> <Nickname name={reply.author} tag={reply.authorTag} />
                                            <time>{reply.date}</time>
                                            {canComment && reply.mine && (
                                                    <div
                                                        className="bd-actions"
                                                        style={{ marginLeft: 'auto' }}
                                                    >
                                                        <button
                                                            type="button"
                                                            disabled={commentBusy}
                                                            onClick={() => {
                                                                setCommentActionError('');
                                                                setEditingId(reply.id);
                                                                setEditText(reply.content);
                                                            }}
                                                        >
                                                            수정
                                                        </button>
                                                        <button
                                                            type="button"
                                                            disabled={commentBusy}
                                                            onClick={() => deleteComment(reply)}
                                                        >
                                                            삭제
                                                        </button>
                                                    </div>
                                                )}
                                        </div>
                                        {canComment && reply.mine && editingId === reply.id ? (
                                            <form className="bd-edit" onSubmit={updateComment}>
                                                <textarea
                                                    aria-label="댓글 수정"
                                                    maxLength={1000}
                                                    value={editText}
                                                    onChange={e => setEditText(e.target.value)}
                                                    required
                                                />
                                                <div className="bd-actions">
                                                    <button
                                                        type="button"
                                                        disabled={commentBusy}
                                                        onClick={() => setEditingId(null)}
                                                    >
                                                        취소
                                                    </button>
                                                    <button className="bd-primary" type="submit" disabled={commentBusy || !editText.trim()}>
                                                        저장
                                                    </button>
                                                </div>
                                            </form>
                                        ) : (
                                            <p>{reply.content}</p>
                                        )}
                                    </article>
                                ))}
                            </section>
                        </>
                    )}
                </div>
            </main>
        </>
    );
}
