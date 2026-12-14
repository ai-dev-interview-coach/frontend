import { useContext, useState } from 'react';
import { Link } from 'react-router-dom';

import {
    MessageCircle,
    FileText,
    Users,
    Lightbulb,
    Search,
    Pencil,
    Heart,
    UserRound,
    ChevronLeft,
    ChevronRight
} from 'lucide-react';

import Header from '../components/Header';
import { AuthContext } from '../contexts/AuthContext';
import '../styles/Board.css';
import { getPosts } from '../services/boardData';

// ========================================
// 1. 게시판 카테고리
// ========================================

const categories = [
    { name: '정보용', icon: FileText },
    { name: '소통용', icon: Users },
    { name: '건의용', icon: Lightbulb }
];

// ========================================
// 2. 테스트용 게시글 데이터
// 추후 백엔드 API 데이터로 교체
// ========================================


function Board() {

    // ========================================
    // 3. 로그인 정보 및 상태 관리
    // ========================================

    const { user, isAuthenticated } = useContext(AuthContext);

    const [category, setCategory] = useState(() => {
        const selected = new URLSearchParams(window.location.search).get('category');
        return categories.some(item => item.name === selected) ? selected : '정보용';
    });
    const [keyword, setKeyword] = useState('');
    const [sort, setSort] = useState('latest');
    const [myPostsOnly, setMyPostsOnly] = useState(false);
    const [page, setPage] = useState(1);

    const pageSize = 5;

    // ========================================
    // 4. 카테고리 변경
    // ========================================

    function changeCategory(name) {
        setCategory(name);
        setPage(1);
    }

    // ========================================
    // 5. 게시글 필터 및 정렬
    // ========================================

    const allPosts = getPosts();
    const filteredPosts = allPosts
        .filter(post => post.category === category)
        .filter(post => {
            const search = keyword.trim().toLowerCase();

            return (
                post.title.toLowerCase().includes(search) ||
                post.content.toLowerCase().includes(search)
            );
        })
        .filter(post => {
            if (!myPostsOnly || !isAuthenticated) return true;

            return user?.id != null && String(post.authorId) === String(user.id);
        })
        .sort((a, b) => {
            if (sort === 'likes') {
                return b.likes - a.likes;
            }

            // 새 글의 ID는 UUID 문자열이므로 숫자 뺄셈을 하지 않음
            const dateA = Date.parse(a.date) || 0;
            const dateB = Date.parse(b.date) || 0;
            return dateB - dateA;
        });

    // ========================================
    // 6. 페이지네이션
    // ========================================

    const totalPages = Math.max(
        1,
        Math.ceil(filteredPosts.length / pageSize)
    );

    const currentPage = Math.min(page, totalPages);

    const visiblePosts = filteredPosts.slice(
        (currentPage - 1) * pageSize,
        currentPage * pageSize
    );

    // ========================================
    // 7. 화면 구성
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
                                value={sort}
                                onChange={e => {
                                    setSort(e.target.value);
                                    setPage(1);
                                }}
                            >
                                <option value="latest">최신순</option>
                                <option value="likes">좋아요순</option>
                            </select>

                            <label className="board-my-posts">
                                <input
                                    type="checkbox"
                                    checked={isAuthenticated && myPostsOnly}
                                    disabled={!isAuthenticated}
                                    onChange={e => {
                                        setMyPostsOnly(e.target.checked);
                                        setPage(1);
                                    }}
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

                        {visiblePosts.length === 0 ? (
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

                                        <p>{post.content}</p>

                                        <div className="board-tags">
                                            {post.tags.map(tag => (
                                                <span key={tag}>{tag}</span>
                                            ))}
                                        </div>

                                    </div>

                                    <div className="board-post-meta">

                                        <div className="board-author">
                                            <UserRound size={19} />
                                            {post.author}
                                        </div>

                                        <span className="board-date">
                                            {post.date.slice(0, 10).replaceAll('-', '.')}
                                        </span>

                                        <span className="board-count" aria-label={`좋아요 ${post.likes}개`}>
                                            <Heart size={23} />
                                            {post.likes}
                                        </span>

                                        <span className="board-count" aria-label={`댓글 ${post.comments}개`}>
                                            <MessageCircle size={23} />
                                            {post.comments}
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
                            disabled={currentPage === 1}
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
                                onClick={() => setPage(number)}
                            >
                                {number}
                            </button>

                        ))}

                        <button
                            type="button"
                            aria-label="다음 페이지"
                            disabled={currentPage === totalPages}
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
