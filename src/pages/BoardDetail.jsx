import { useContext, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Heart, MessageCircle, Pencil, Trash2, UserRound } from 'lucide-react';
import Header from '../components/Header';
import { AuthContext } from '../contexts/AuthContext';
import { getPosts, updatePostMeta, changeOwnPost } from '../services/boardData';
import '../styles/Board.css';
import '../styles/BoardDetail.css';

// 1. 주소의 게시글 ID가 바뀌면 상세 화면 상태도 초기화
export default function BoardDetail() {
    const { id } = useParams();
    return <Detail key={id} id={id} />;
}

function Detail({ id }) {
    // 2. 로그인 정보와 게시글 상태
    const navigate = useNavigate();
    const { user, isAuthenticated } = useContext(AuthContext);
    const [post, setPost] = useState(() => getPosts().find(p => String(p.id) === id));
    const [comment, setComment] = useState('');
    const [editing, setEditing] = useState(false);
    const [title, setTitle] = useState(post?.title || '');
    const [content, setContent] = useState(post?.content || '');
    const userId = isAuthenticated && user?.id != null ? String(user.id) : null;
    const isOwner = !!post && userId !== null && String(post.authorId) === userId;
    const liked = userId !== null && !!post?.likedBy.includes(userId);

    function refresh() {
        setPost(getPosts().find(p => String(p.id) === id));
    }
    function requireLogin() {
        if (userId !== null) return true;
        navigate('/login');
        return false;
    }
    function saveMeta(update) {
        try { updatePostMeta(id, update); refresh(); return true; }
        catch { alert('저장하지 못했습니다.'); return false; }
    }

    // 3. 좋아요 등록 및 취소
    function toggleLike() {
        if (!requireLogin()) return;
        saveMeta(meta => {
            const ids = Array.isArray(meta.likedBy) ? meta.likedBy : [];
            return { ...meta, likedBy: ids.includes(userId) ? ids.filter(x => x !== userId) : [...ids, userId] };
        });
    }

    // 4. 댓글 등록 및 본인 댓글 삭제
    function addComment(event) {
        event.preventDefault();
        if (!requireLogin() || !comment.trim()) return;
        const reply = { id: crypto.randomUUID(), authorId: userId, author: user.nickname || '사용자', content: comment.trim(), date: new Date().toLocaleString('ko-KR') };
        if (saveMeta(meta => ({ ...meta, replies: [...(meta.replies || []), reply] }))) setComment('');
    }
    function deleteComment(reply) {
        if (userId === null || String(reply.authorId) !== userId || !confirm('댓글을 삭제하시겠습니까?')) return;
        saveMeta(meta => ({ ...meta, replies: (meta.replies || []).filter(r => r.id !== reply.id || String(r.authorId) !== userId) }));
    }

    // 5. 본인 게시글 수정 및 삭제
    function saveEdit(event) {
        event.preventDefault();
        if (!isOwner || !title.trim() || !content.trim()) return;
        try { changeOwnPost(id, userId, { title: title.trim(), content: content.trim() }); refresh(); setEditing(false); }
        catch (error) { alert(error.message); }
    }
    function deletePost() {
        if (!isOwner || !confirm('게시글을 삭제하시겠습니까?')) return;
        try { changeOwnPost(id, userId, null); navigate(`/board?category=${encodeURIComponent(post.category)}`); }
        catch (error) { alert(error.message); }
    }

    // 6. 화면 구성
    return (
        <>
            <Header />
            <main className="board-page bd-page">
                <div className="board-container">
                    <div className="board-heading"><span className="board-heading-icon"><MessageCircle size={32} /></span><div><h1>커뮤니티</h1><p>함께 성장하는 개발자들의 공간</p></div></div>
                    <Link className="bd-back" to={post ? `/board?category=${encodeURIComponent(post.category)}` : "/board"}><ArrowLeft size={20} /> 목록으로</Link>
                    {!post ? <section className="bd-card">게시글을 찾을 수 없습니다.</section> : <>
                        <section className="bd-card">
                            <div className="bd-top"><span className="bd-category">{post.category}</span>{isOwner && !editing && <div className="bd-actions"><button type="button" onClick={() => { setTitle(post.title); setContent(post.content); setEditing(true); }}><Pencil size={17} /> 수정</button><button type="button" onClick={deletePost}><Trash2 size={17} /> 삭제</button></div>}</div>
                            {editing && isOwner ? <form className="bd-edit" onSubmit={saveEdit}><input aria-label="제목" maxLength={100} value={title} onChange={e => setTitle(e.target.value)} required /><textarea aria-label="본문" value={content} onChange={e => setContent(e.target.value)} required /><div className="bd-actions"><button type="button" onClick={() => setEditing(false)}>취소</button><button className="bd-primary" type="submit">저장</button></div></form> : <>
                                <h2>{post.title}</h2>
                                <div className="bd-author"><UserRound size={20} /> {post.author}<span> | </span><time>{post.date.slice(0, 10).replaceAll('-', '.')}</time></div>
                                <div className="bd-content">{post.content}</div>
                            </>}
                            <div className="bd-reactions"><button type="button" aria-pressed={liked} className={liked ? 'bd-liked' : ''} onClick={toggleLike}><Heart size={23} fill={liked ? 'currentColor' : 'none'} /> 좋아요 {post.likes}</button><span><MessageCircle size={23} /> 댓글 {post.comments}</span></div>
                        </section>
                        <section className="bd-card">
                            <h3>댓글 <span>{post.comments}</span></h3>
                            <form className="bd-comment-form" onSubmit={addComment}><textarea aria-label="댓글" placeholder={isAuthenticated ? '댓글을 입력하세요.' : '로그인 후 댓글을 작성할 수 있습니다.'} maxLength={500} value={comment} onChange={e => setComment(e.target.value)} disabled={!isAuthenticated} /><button className="bd-primary" type="submit" disabled={!isAuthenticated || !comment.trim()}>등록</button></form>
                            {post.replies.length === 0 && <p className="bd-muted">등록된 테스트 댓글이 없습니다.</p>}
                            {post.replies.map(reply => <article className="bd-reply" key={reply.id}><div className="bd-author"><UserRound size={20} /> {reply.author}<time>{reply.date}</time>{userId !== null && String(reply.authorId) === userId && <button type="button" className="bd-delete-reply" onClick={() => deleteComment(reply)}>삭제</button>}</div><p>{reply.content}</p></article>)}
                        </section>
                    </>}
                </div>
            </main>
        </>
    );
}
