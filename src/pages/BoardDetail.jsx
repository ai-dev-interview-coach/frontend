import { useContext, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { ArrowLeft, Heart, MessageCircle, Pencil, Trash2, UserRound } from 'lucide-react';
import Header from '../components/Header';
import { AuthContext } from '../contexts/AuthContext';
import { apiRequest } from '../services/apiClient';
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
            apiRequest(`/api/boards/${id}`).finally(() => pending.delete(id))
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
    const { user, isAuthenticated } = useContext(AuthContext);
    const [detail, setPost] = useState(null);
    const [comments, setComments] = useState([]);
    const [editingId, setEditingId] = useState(null);
    const [editText, setEditText] = useState('');
    const [loading, setLoading] = useState(true);
    const [comment, setComment] = useState('');
    const [editing, setEditing] = useState(false);
    const [title, setTitle] = useState('');
    const [content, setContent] = useState('');
    const userId = isAuthenticated && user?.id != null ? String(user.id) : null;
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
            authorId: c.mine ? userId : null // 내 댓글에만 삭제 버튼 표시
        }))
    };
    // 닉네임은 중복될 수 있어 태그까지 같아야 내 글이다
    const isOwner = !!post && isAuthenticated
        && user?.nickname === post.author && user?.nicknameTag === post.authorTag;
    const liked = false;

    useEffect(() => {
        let active = true;
        getPostOnce(id)
            .then(data => {
                if (active) setPost(toPost(data));
            })
            .catch(console.error)
            .finally(() => {
                if (active) setLoading(false);
            });
        return () => {
            active = false;
        };
    }, [id]);

    // 댓글 목록 조회 (로그인 상태가 바뀌면 '내 댓글' 여부를 다시 확인)
    useEffect(() => {
        let active = true;
        apiRequest(`/api/boards/${id}/comments`)
            .then(data => {
                if (active) setComments(data);
            })
            .catch(console.error);
        return () => {
            active = false;
        };
    }, [id, userId]);

    async function loadComments() {
        setComments(await apiRequest(`/api/boards/${id}/comments`));
    }

    // 3. 좋아요 (백엔드 API 연결 전)
    function toggleLike() {
        alert('좋아요 기능은 준비 중입니다.');
    }

    // 4. 댓글 등록 및 본인 댓글 삭제
    async function addComment(event) {
        event.preventDefault();
        if (userId === null) {
            navigate('/login');
            return;
        }
        if (!comment.trim()) return;
        try {
            await apiRequest(`/api/boards/${id}/comments`, {
                method: 'POST',
                body: { content: comment.trim() }
            });
            setComment('');
            await loadComments();
        } catch (error) {
            alert(error.message);
        }
    }
    async function updateComment(event) {
        event.preventDefault();
        if (!editText.trim()) return;
        try {
            await apiRequest(`/api/comments/${editingId}`, {
                method: 'PUT',
                body: { content: editText.trim() }
            });
            setEditingId(null);
            await loadComments();
        } catch (error) {
            alert(error.message);
        }
    }
    async function deleteComment(reply) {
        if (!confirm('댓글을 삭제하시겠습니까?')) return;
        try {
            await apiRequest(`/api/comments/${reply.id}`, { method: 'DELETE' });
            await loadComments();
        } catch (error) {
            alert(error.message);
        }
    }

    // 5. 본인 게시글 수정 및 삭제
    async function saveEdit(event) {
        event.preventDefault();
        if (!isOwner || !title.trim() || !content.trim()) return;
        try {
            const data = await apiRequest(`/api/boards/${id}`, {
                method: 'PUT',
                body: { title: title.trim(), content: content.trim() }
            });
            setPost(toPost(data));
            setEditing(false);
        } catch (error) {
            alert(error.message);
        }
    }
    async function deletePost() {
        if (!isOwner || !confirm('게시글을 삭제하시겠습니까?')) return;
        try {
            await apiRequest(`/api/boards/${id}`, { method: 'DELETE' });
            navigate(`/board?category=${encodeURIComponent(post.category)}`);
        } catch (error) {
            alert(error.message);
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
                        <section className="bd-card">게시글을 찾을 수 없습니다.</section>
                    ) : (
                        <>
                            <section className="bd-card">
                                <div className="bd-top">
                                    <span className="bd-category">{post.category}</span>
                                    {isOwner && !editing && (
                                        <div className="bd-actions">
                                            <button
                                                type="button"
                                                onClick={() => {
                                                    setTitle(post.title);
                                                    setContent(post.content);
                                                    setEditing(true);
                                                }}
                                            >
                                                <Pencil size={17} /> 수정
                                            </button>
                                            <button type="button" onClick={deletePost}>
                                                <Trash2 size={17} /> 삭제
                                            </button>
                                        </div>
                                    )}
                                </div>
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
                                            <button type="button" onClick={() => setEditing(false)}>
                                                취소
                                            </button>
                                            <button className="bd-primary" type="submit">
                                                저장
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
                                                {post.date.slice(0, 10).replaceAll('-', '.')}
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
                                        maxLength={500}
                                        value={comment}
                                        onChange={e => setComment(e.target.value)}
                                        disabled={!isAuthenticated}
                                    />
                                    <button
                                        className="bd-primary"
                                        type="submit"
                                        disabled={!isAuthenticated || !comment.trim()}
                                    >
                                        등록
                                    </button>
                                </form>
                                {post.replies.length === 0 && (
                                    <p className="bd-muted">등록된 테스트 댓글이 없습니다.</p>
                                )}
                                {post.replies.map(reply => (
                                    <article className="bd-reply" key={reply.id}>
                                        <div className="bd-author">
                                            <UserRound size={20} /> <Nickname name={reply.author} tag={reply.authorTag} />
                                            <time>{reply.date}</time>
                                            {userId !== null &&
                                                String(reply.authorId) === userId && (
                                                    <div
                                                        className="bd-actions"
                                                        style={{ marginLeft: 'auto' }}
                                                    >
                                                        <button
                                                            type="button"
                                                            onClick={() => {
                                                                setEditingId(reply.id);
                                                                setEditText(reply.content);
                                                            }}
                                                        >
                                                            수정
                                                        </button>
                                                        <button
                                                            type="button"
                                                            onClick={() => deleteComment(reply)}
                                                        >
                                                            삭제
                                                        </button>
                                                    </div>
                                                )}
                                        </div>
                                        {editingId === reply.id ? (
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
                                                        onClick={() => setEditingId(null)}
                                                    >
                                                        취소
                                                    </button>
                                                    <button className="bd-primary" type="submit">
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
