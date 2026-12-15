import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
    MessageCircle,
    FileText,
    Users,
    Lightbulb,
    Search,
    Pencil,
    ChevronLeft,
    ChevronRight
} from 'lucide-react';

import Header from '../components/Header';
import '../styles/Board.css';

// 백엔드 API 주소 (.env.local의 VITE_API_BASE_URL)
const API = import.meta.env.VITE_API_BASE_URL;

// 게시판 카테고리 (type은 백엔드 BoardType 값)
const categories = [
    { name: '정보용', type: 'INFO', icon: FileText },
    { name: '소통용', type: 'COMMUNITY', icon: Users },
    { name: '건의용', type: 'SUGGESTION', icon: Lightbulb }
];

function Board() {

    const navigate = useNavigate();

    // 선택한 카테고리 (상세 화면에서 돌아올 때 주소의 category 사용)
    const [selectedCategory, setSelectedCategory] = useState(() => {
        const selected = new URLSearchParams(window.location.search).get('category');
        return categories.some(c => c.name === selected) ? selected : '정보용';
    });

    // 검색어
    const [keyword, setKeyword] = useState('');

    // 정렬, 내 글 보기 (백엔드 구현 후 조회 조건에 연결)
    const [sort, setSort] = useState('latest');
    const [myPostsOnly, setMyPostsOnly] = useState(false);

    // 현재 페이지 번호
    const [currentPage, setCurrentPage] = useState(1);

    // 한 페이지에 출력할 게시글 개수
    const postsPerPage = 3;

    // 서버에서 받아온 게시글과 전체 페이지 수
    const [posts, setPosts] = useState([]);
    const [totalPages, setTotalPages] = useState(0);

    // 카테고리, 페이지, 검색어가 바뀔 때마다 서버에서 목록 조회
    useEffect(() => {
        const controller = new AbortController();
        const type = categories.find(c => c.name === selectedCategory).type;
        const params = new URLSearchParams({
            boardType: type,
            page: currentPage - 1,   // 서버 페이지는 0부터 시작
            size: postsPerPage
        });
        if (keyword) params.set('keyword', keyword);

        fetch(`${API}/api/boards?${params}`, { signal: controller.signal })
            .then(res => {
                if (!res.ok) throw new Error(res.status);
                return res.json();
            })
            .then(data => {
                setPosts(data.content);
                setTotalPages(data.totalPages);
            })
            .catch(err => {
                if (err.name !== 'AbortError') console.error(err);
            });

        // 이전 요청이 늦게 도착해 화면을 덮어쓰지 않도록 취소
        return () => controller.abort();
    }, [selectedCategory, currentPage, keyword]);

    // 카테고리 변경
    function changeCategory(category) {
        setSelectedCategory(category);
        setKeyword('');
        setCurrentPage(1);
    }

    // 검색어 변경
    function handleSearch(e) {
        setKeyword(e.target.value);
        setCurrentPage(1);
    }

    return (
        <>
            <Header />

            <main className="board">
                <div className="board-container">

                    {/* 게시판 제목 */}
                    <section className="board-heading">
                        <div className="board-heading-icon">
                            <MessageCircle size={36} />
                        </div>

                        <div>
                            <h1>커뮤니티</h1>
                            <p>함께 성장하는 개발자들의 공간</p>
                        </div>
                    </section>

                    {/* 카테고리 탭 */}
                    <div className="board-tabs">
                        {categories.map(category => {
                            const Icon = category.icon;

                            return (
                                <button
                                    key={category.name}
                                    type="button"
                                    className={
                                        selectedCategory === category.name
                                            ? 'board-tab active'
                                            : 'board-tab'
                                    }
                                    onClick={() =>
                                        changeCategory(category.name)
                                    }
                                >
                                    <Icon size={24} />
                                    {category.name}
                                </button>
                            );
                        })}
                    </div>

                    {/* 검색창 및 글 작성 버튼 */}
                    <div className="board-toolbar">

                        <div className="board-filters">
                            <select
                                aria-label="게시글 정렬"
                                value={sort}
                                onChange={e => setSort(e.target.value)}
                            >
                                <option value="latest">최신순</option>
                                <option value="likes">좋아요순</option>
                            </select>

                            <label className="board-my-posts">
                                <input
                                    type="checkbox"
                                    checked={myPostsOnly}
                                    onChange={e => setMyPostsOnly(e.target.checked)}
                                />
                                내가 쓴 글만 보기
                            </label>
                        </div>

                        <div className="board-search">
                            <Search size={24} />

                            <input
                                type="search"
                                placeholder="게시글 검색"
                                aria-label="게시글 검색"
                                value={keyword}
                                onChange={handleSearch}
                            />
                        </div>

                        {/* 비로그인 상태면 BoardWrite에서 로그인으로 이동 */}
                        <button
                            type="button"
                            className="board-write-btn"
                            onClick={() => navigate('/board/write')}
                        >
                            <Pencil size={22} />
                            글 작성
                        </button>

                    </div>

                    {/* 게시글 목록 */}
                    <div className="board-table-wrapper">
                        <table className="board-table">

                            <thead>
                                <tr>
                                    <th>제목</th>
                                    <th>작성자</th>
                                    <th>조회</th>
                                    <th>작성일</th>
                                </tr>
                            </thead>

                            <tbody>
                                {posts.map(post => (
                                    <tr
                                        key={post.id}
                                        onClick={() => navigate(`/board/${post.id}`)}
                                        style={{ cursor: 'pointer' }}
                                    >

                                        <td>
                                            <div className="board-post-title">

                                                <span className="board-post-icon">
                                                    <FileText size={20} />
                                                </span>

                                                <span>{post.title}</span>

                                            </div>
                                        </td>

                                        <td>{post.nickName}</td>
                                        <td>{post.viewCount}</td>
                                        <td>
                                            {post.createdAt
                                                .substring(0, 10)
                                                .replaceAll('-', '.')}
                                        </td>

                                    </tr>
                                ))}

                                {/* 검색 결과가 없는 경우 */}
                                {posts.length === 0 && (
                                    <tr>
                                        <td
                                            colSpan={4}
                                            className="board-empty"
                                        >
                                            게시글이 없습니다.
                                        </td>
                                    </tr>
                                )}
                            </tbody>

                        </table>
                    </div>

                    {/* 페이지네이션 */}
                    {totalPages > 0 && (
                        <div className="board-pagination">

                            {/* 이전 페이지 */}
                            <button
                                type="button"
                                aria-label="이전 페이지"
                                disabled={currentPage === 1}
                                onClick={() =>
                                    setCurrentPage(currentPage - 1)
                                }
                            >
                                <ChevronLeft size={22} />
                            </button>

                            {/* 페이지 번호 */}
                            {Array.from(
                                { length: totalPages },
                                (_, index) => index + 1
                            ).map(page => (
                                <button
                                    key={page}
                                    type="button"
                                    className={
                                        currentPage === page
                                            ? 'active'
                                            : ''
                                    }
                                    onClick={() => setCurrentPage(page)}
                                >
                                    {page}
                                </button>
                            ))}

                            {/* 다음 페이지 */}
                            <button
                                type="button"
                                aria-label="다음 페이지"
                                disabled={currentPage === totalPages}
                                onClick={() =>
                                    setCurrentPage(currentPage + 1)
                                }
                            >
                                <ChevronRight size={22} />
                            </button>

                        </div>
                    )}

                </div>
            </main>
        </>
    );
}

export default Board;
