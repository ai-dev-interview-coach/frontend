
import { useState } from 'react';
import Header from '../components/Header';
import Footer from '../components/Footer';
import { Megaphone, Search, ChevronLeft, ChevronRight } from 'lucide-react';
import '../styles/Notice.css';

function Notice() {

    // 로그인 및 관리자 권한 (추후 인증 정보와 연동)
    const isLogin = true;
    const isAdmin = true;

    // 검색어 상태 관리
    const [keyword, setKeyword] = useState('');

    // 현재 페이지 상태 관리
    const [currentPage, setCurrentPage] = useState(1);

    // 한 페이지에 출력할 게시글 개수
    const postsPerPage = 5;

    // 공지사항 더미데이터
    const notices = [
        {
            id: 1,
            title: "InterMate 서비스 이용 안내",
            date: "2026.12.11",
            views: 128,
            isPinned: true
        },
        {
            id: 2,
            title: "InterMate 업데이트 안내 101.80.01",
            date: "2026.12.10",
            views: 96,
            isPinned: true
        },
        {
            id: 3,
            title: "서비스 업데이트 안내",
            date: "2026.12.09",
            views: 52,
            isPinned: false
        },
        {
            id: 4,
            title: "커뮤니티 이용 수칙 안내",
            date: "2026.12.08",
            views: 43,
            isPinned: false
        },
        {
            id: 5,
            title: "InterMate 서비스 오픈 안내",
            date: "2026.12.07",
            views: 31,
            isPinned: false
        },
        {
            id: 6,
            title: "AI 면접 기능 이용 방법",
            date: "2026.12.06",
            views: 78,
            isPinned: false
        },
        {
            id: 7,
            title: "회원가입 및 로그인 안내",
            date: "2026.12.05",
            views: 62,
            isPinned: false
        }
    ];

    // 중요 공지를 상단에 배치하고 최신 날짜순으로 정렬
    const sortedNotices = [...notices].sort((a, b) => {
        if (a.isPinned !== b.isPinned) {
            return Number(b.isPinned) - Number(a.isPinned);
        }

        return b.date.localeCompare(a.date);
    });

    // 제목에 검색어가 포함된 공지사항만 추출
    const filteredNotices = sortedNotices.filter((notice) =>
        notice.title.toLowerCase().includes(keyword.trim().toLowerCase())
    );

    // 검색 결과를 기준으로 전체 페이지 개수 계산
    const totalPages = Math.max(
        1,
        Math.ceil(filteredNotices.length / postsPerPage)
    );

    // 현재 페이지에 출력할 게시글의 시작 위치 계산
    const startIndex = (currentPage - 1) * postsPerPage;

    // 현재 페이지에 해당하는 게시글만 추출
    const currentNotices = filteredNotices.slice(
        startIndex,
        startIndex + postsPerPage
    );

    // 검색어 변경 시 검색어를 저장하고 첫 페이지로 이동
    function handleSearch(event) {
        setKeyword(event.target.value);
        setCurrentPage(1);
    }

    // 이전 페이지 이동
    function handlePrevPage() {
        if (currentPage > 1) {
            setCurrentPage(currentPage - 1);
        }
    }

    // 다음 페이지 이동
    function handleNextPage() {
        if (currentPage < totalPages) {
            setCurrentPage(currentPage + 1);
        }
    }

    // 공지사항 작성 버튼 (추후 작성 페이지 연결)
    function handleWrite() {
        alert("공지사항 작성 기능은 준비 중입니다.");
    }

    // 공지사항 제목 클릭 (추후 상세 페이지 연결)
    function handleNoticeClick(id) {
        alert(`${id}번 공지사항 상세 페이지는 준비 중입니다.`);
    }

    return (
        <>
            <Header />

            <main className="notice">

                {/* 공지사항 제목 및 설명 */}
                <div className="notice-heading">
                    <h1 className="notice-title">
                        <Megaphone className="notice-title-icon" />
                        공지사항
                    </h1>

                    <p className="notice-description">
                        InterMate의 새로운 소식과 서비스 안내를 확인하세요.
                    </p>
                </div>

                {/* 검색창, 게시글 개수, 작성 버튼 */}
                <div className="notice-toolbar">

                    <div className="notice-search">
                        <Search className="notice-search-icon" />

                        <input
                            type="text"
                            className="notice-search-input"
                            placeholder="공지사항 검색"
                            aria-label="공지사항 검색"
                            value={keyword}
                            onChange={handleSearch}
                        />
                    </div>

                    <div className="notice-count">
                        전체 {filteredNotices.length}건
                    </div>

                    {/* 로그인한 관리자에게만 작성 버튼 출력 */}
                    {isLogin && isAdmin && (
                        <button
                            type="button"
                            className="notice-write-btn"
                            onClick={handleWrite}
                        >
                            공지사항 작성
                        </button>
                    )}
                </div>

                {/* 공지사항 목록 */}
                <div className="notice-table-wrapper">

                    <table className="notice-table">

                        {/* 테이블 제목 영역 */}
                        <thead className="notice-table-header">
                            <tr>
                                <th>번호</th>
                                <th>제목</th>
                                <th>작성일</th>
                                <th>조회</th>
                            </tr>
                        </thead>

                        {/* 테이블 데이터 영역 */}
                        <tbody className="notice-table-body">

                            {/* 검색 결과가 없으면 안내 문구 출력 */}
                            {currentNotices.length === 0 ? (
                                <tr>
                                    <td
                                        colSpan={4}
                                        className="notice-empty"
                                    >
                                        검색 결과가 없습니다.
                                    </td>
                                </tr>
                            ) : (

                                /* 공지사항 데이터를 한 줄씩 반복 출력 */
                                currentNotices.map((notice) => (
                                    <tr
                                        className="notice-table-row"
                                        key={notice.id}
                                    >
                                        <td className="notice-number">

                                            {/* 중요 공지와 일반 게시글 구분 */}
                                            {notice.isPinned ? (
                                                <span className="notice-pinned">
                                                    공지
                                                </span>
                                            ) : (
                                                notice.id
                                            )}
                                        </td>

                                        <td className="notice-post-title">
                                            <button
                                                type="button"
                                                className="notice-title-btn"
                                                onClick={() => handleNoticeClick(notice.id)}
                                            >
                                                {notice.title}
                                            </button>
                                        </td>

                                        <td className="notice-date">
                                            {notice.date}
                                        </td>

                                        <td className="notice-views">
                                            {notice.views}
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>

                {/* 페이지네이션 */}
                <div className="notice-pagination">

                    {/* 이전 페이지 버튼 */}
                    <button
                        type="button"
                        className="notice-page-prev"
                        aria-label="이전 페이지"
                        onClick={handlePrevPage}
                        disabled={currentPage === 1}
                    >
                        <ChevronLeft />
                    </button>

                    {/* 전체 페이지 개수만큼 번호 버튼 생성 */}
                    {Array.from({ length: totalPages }, (_, index) => (
                        <button
                            type="button"
                            key={index + 1}
                            className={
                                currentPage === index + 1
                                    ? "notice-page-number active"
                                    : "notice-page-number"
                            }
                            aria-current={
                                currentPage === index + 1 ? "page" : undefined
                            }
                            onClick={() => setCurrentPage(index + 1)}
                        >
                            {index + 1}
                        </button>
                    ))}

                    {/* 다음 페이지 버튼 */}
                    <button
                        type="button"
                        className="notice-page-next"
                        aria-label="다음 페이지"
                        onClick={handleNextPage}
                        disabled={currentPage === totalPages}
                    >
                        <ChevronRight />
                    </button>

                </div>
            </main>

            <Footer />
        </>
    );
}

export default Notice;
