import { useContext, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';

import {
    MessageCircle,
    FileText,
    Users,
    Lightbulb,
    Search,
    Pencil,
    Eye,
    UserRound,
    ChevronLeft,
    ChevronRight
} from 'lucide-react';

import Header from '../components/Header';
import { AuthContext } from '../contexts/AuthContext';
import '../styles/Board.css';
import { apiRequest } from '../services/apiClient';
import Nickname from '../components/Nickname';

// ========================================
// 1. 게시판 카테고리
// ========================================

const categories = [
    { name: '정보용', type: 'INFO', icon: FileText },
    { name: '소통용', type: 'COMMUNITY', icon: Users },
    { name: '건의용', type: 'SUGGESTION', icon: Lightbulb }
];

function Board() {

    // ========================================
    // 2. 로그인 정보 및 상태 관리
    // ========================================

    const { isAuthenticated } = useContext(AuthContext);

    const [category, setCategory] = useState(() => {
        const selected = new URLSearchParams(window.location.search).get('category');
        return categories.some(item => item.name === selected) ? selected : '정보용';
    });
    const [keyword, setKeyword] = useState('');
    const [page, setPage] = useState(1);

    const [result, setResult] = useState(null);
    const [retry, setRetry] = useState(0);
    const pageSize = 5;
    const search = keyword.trim();
    const requestKey = JSON.stringify([category, search, page, retry]);

    // ========================================
    // 3. 카테고리 변경
    // ========================================

    function changeCategory(name) {
        setCategory(name);
        setPage(1);
    }

    // ========================================
    // 4. 서버 게시글 조회 (카테고리, 검색, 페이지)
    // ========================================

    useEffect(() => {
        let active = true;
        const type = categories.find(item => item.name === category).type;
        const params = new URLSearchParams({
            boardType: type,
            page: String(page - 1),
            size: String(pageSize)
        });
        if (search) params.set('keyword', search);

        apiRequest(`/api/boards?${params}`, { auth: false })
            .then(data => {
                if (!active) return;
                if (!Array.isArray(data?.content)) {
                    throw new Error('게시글 응답 형식이 올바르지 않습니다.');
                }
                const total = Math.max(1, Number(data.totalPages) || 0);
                if (page > total) {
                    setPage(total);
                    return;
                }
                setResult({ key: requestKey, data, error: null });
            })
            .catch(error => {
                if (active) {
                    setResult({ key: requestKey, data: null, error: error.message || '게시글을 불러오지 못했습니다.' });
                }
            });

        // 이전 요청이 늦게 도착해 새 목록을 덮어쓰지 않도록 처리
        return () => {
            active = false;
        };
    }, [category, search, page, pageSize, requestKey]);

    // ========================================
    // 5. 페이지네이션
    // ========================================

    const loading = result?.key !== requestKey;
    const error = loading ? null : result.error;
    const visiblePosts = loading ? [] : (result.data?.content ?? []);
    const totalPages = loading ? 1 : Math.max(1, Number(result.data?.totalPages) || 0);
    const currentPage = page;

    // ========================================
    // 6. 화면 구성
    // ========================================

    return (
        <>
            <Header />

            <main className="board-page">
                <div className="board-container">

                    {/* 게시판 제목 */}
                    <section className="board-heading">
                        <div className="board-heading-icon">
                            <MessageCircle size={32} />
                        </div>

                        <div>
                            <h1>커뮤니티</h1>
                            <p>함께 성장하는 개발자들의 공간</p>
                        </div>
                    </section>

                    {/* 카테고리 */}
                    <div className="board-tabs">
                        {categories.map(({ name, icon: Icon }) => (
                            <button
                                key={name}
                                type="button"
                                className={category === name ? 'active' : ''}
                                onClick={() => changeCategory(name)}
                            >
                                <Icon size={22} />
                                {name}
                            </button>
                        ))}
                    </div>

                    {/* 검색 및 필터 */}
                    <div className="board-toolbar">

                        <div className="board-filters">

                            <select
                                aria-label="게시글 정렬"
                                value="latest"
                                disabled
                                title="현재 서버는 최신순만 지원합니다."
                            >
                                <option value="latest">최신순</option>
                                <option value="likes" disabled>좋아요순 (준비 중)</option>
                            </select>

                            <label className="board-my-posts">
                                <input
                                    type="checkbox"
                                    checked={false}
                                    disabled
                                    title="내 글 필터는 서버 연동 후 지원합니다."
                                />
                                내가 쓴 글만 보기
                            </label>

                        </div>

                        <div className="board-actions">

                            <div className="board-search">
                                <Search size={20} />

                                <input
                                    type="search"
                                    aria-label="게시글 검색"
                                    placeholder="게시글 검색"
                                    value={keyword}
                                    onChange={e => {
                                        setKeyword(e.target.value);
                                        setPage(1);
                                    }}
                                />
                            </div>

                            <Link
                                to={isAuthenticated
                                    ? '/board/write'
                                    : '/login'}
                                className="board-write-button"
                            >
                                <Pencil size={20} />
                                글 작성
                            </Link>

                        </div>

                    </div>

                    {/* 게시글 목록 */}
                    <section className="board-list">

                        {loading ? (
                            <div className="board-empty" role="status">
                                게시글을 불러오는 중입니다.
                            </div>
                        ) : error ? (
                            <div className="board-empty" role="alert">
                                <p>{error}</p>
                                <button type="button" className="board-write-button" onClick={() => setRetry(value => value + 1)}>
                                    다시 시도
                                </button>
                            </div>
                        ) : visiblePosts.length === 0 ? (
                            <div className="board-empty">
                                게시글이 없습니다.
                            </div>
                        ) : (
                            visiblePosts.map(post => (

                                <Link
                                    key={post.id}
                                    to={`/board/${post.id}`}
                                    className="board-post"
                                >

                                    <div className="board-post-icon">
                                        <FileText size={30} />
                                    </div>

                                    <div className="board-post-content">

                                        <h2>{post.title}</h2>

                                        {post.content && <p>{post.content}</p>}

                                        <div className="board-tags">
                                            <span>{category}</span>
                                        </div>

                                    </div>

                                    <div className="board-post-meta">

                                        <div className="board-author">
                                            <UserRound size={19} />
                                            <Nickname name={post.nickName} tag={post.nicknameTag} />
                                        </div>

                                        <span className="board-date">
                                            {post.createdAt?.slice(0, 10).replaceAll('-', '.') ?? ''}
                                        </span>

                                        <span className="board-count" aria-label={`조회수 ${post.viewCount}회`}>
                                            <Eye size={23} />
                                            {post.viewCount}
                                        </span>

                                    </div>

                                </Link>
                            ))
                        )}

                    </section>

                    {/* 페이지 이동 */}
                    <div className="board-pagination">

                        <button
                            type="button"
                            aria-label="이전 페이지"
                            disabled={loading || !!error || currentPage <= 1}
                            onClick={() => setPage(currentPage - 1)}
                        >
                            <ChevronLeft size={20} />
                        </button>

                        {Array.from(
                            { length: totalPages },
                            (_, index) => index + 1
                        ).map(number => (

                            <button
                                key={number}
                                type="button"
                                className={currentPage === number ? 'active' : ''}
                                disabled={loading || !!error}
                                onClick={() => setPage(number)}
                            >
                                {number}
                            </button>

                        ))}

                        <button
                            type="button"
                            aria-label="다음 페이지"
                            disabled={loading || !!error || currentPage >= totalPages}
                            onClick={() => setPage(currentPage + 1)}
                        >
                            <ChevronRight size={20} />
                        </button>

                    </div>

                </div>
            </main>
        </>
    );
}

export default Board;
