import { useState } from 'react';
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

// 게시판 카테고리
const categories = [
    { name: '정보용', icon: FileText },
    { name: '소통용', icon: Users },
    { name: '건의용', icon: Lightbulb }
];

// 임시 게시글 데이터
// 추후 백엔드 API 데이터로 교체
const posts = [
    { id: 1, category: '정보용', title: '신입 개발자가 알아야 할 Java 핵심 개념', author: 'user01', views: 124, date: '2026.11.30' },
    { id: 2, category: '정보용', title: 'SQLD 공부 자료 공유합니다', author: 'user02', views: 86, date: '2026.11.30' },
    { id: 3, category: '정보용', title: '프론트엔드 기술면접 질문 정리', author: 'user03', views: 42, date: '2026.11.30' },
    { id: 4, category: '정보용', title: 'Spring Boot 핵심 개념 정리', author: 'user04', views: 35, date: '2026.11.29' },
    { id: 5, category: '정보용', title: 'React 공부 방법 공유합니다', author: 'user05', views: 52, date: '2026.11.28' },
    { id: 6, category: '정보용', title: '개발자 포트폴리오 작성 팁', author: 'user06', views: 72, date: '2026.11.28' },
    { id: 7, category: '정보용', title: 'JavaScript 기초 문법 정리', author: 'user07', views: 24, date: '2026.11.27' },

    { id: 8, category: '소통용', title: '다들 기술면접 준비 어떻게 하시나요?', author: 'user08', views: 42, date: '2026.11.30' },
    { id: 9, category: '소통용', title: '개발 공부하시는 분들 소통해요', author: 'user09', views: 31, date: '2026.11.29' },
    { id: 10, category: '소통용', title: '첫 프로젝트 진행 후기', author: 'user10', views: 56, date: '2026.11.28' },

    { id: 11, category: '건의용', title: '면접 질문을 즐겨찾기하고 싶어요', author: 'user11', views: 22, date: '2026.11.30' },
    { id: 12, category: '건의용', title: '면접 직무 추가 건의합니다', author: 'user12', views: 18, date: '2026.11.29' },
    { id: 13, category: '건의용', title: '면접 결과 비교 기능이 있으면 좋겠습니다', author: 'user13', views: 15, date: '2026.11.28' }
];

function Board() {

    const navigate = useNavigate();

    // 선택한 카테고리
    const [selectedCategory, setSelectedCategory] = useState('정보용');

    // 검색어
    const [keyword, setKeyword] = useState('');

    // 현재 페이지 번호
    const [currentPage, setCurrentPage] = useState(1);

    // 한 페이지에 출력할 게시글 개수
    const postsPerPage = 3;

    // 카테고리 및 검색어에 맞는 게시글 추출
    const filteredPosts = posts.filter(post =>
        post.category === selectedCategory &&
        post.title.toLowerCase().includes(keyword.toLowerCase())
    );

    // 전체 페이지 수
    const totalPages = Math.ceil(
        filteredPosts.length / postsPerPage
    );

    // 현재 페이지의 게시글만 추출
    const currentPosts = filteredPosts.slice(
        (currentPage - 1) * postsPerPage,
        currentPage * postsPerPage
    );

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

                        {/* 추후 로그인 상태 및 글 작성 페이지 연결 */}
                        <button
                            type="button"
                            className="board-write-btn"
                            onClick={() => navigate('/login')}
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
                                {currentPosts.map(post => (
                                    <tr key={post.id}>

                                        <td>
                                            <div className="board-post-title">

                                                <span className="board-post-icon">
                                                    <FileText size={20} />
                                                </span>

                                                <span>{post.title}</span>

                                            </div>
                                        </td>

                                        <td>{post.author}</td>
                                        <td>{post.views}</td>
                                        <td>{post.date}</td>

                                    </tr>
                                ))}

                                {/* 검색 결과가 없는 경우 */}
                                {currentPosts.length === 0 && (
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