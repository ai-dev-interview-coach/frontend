import { useState } from 'react';
import Header from '../components/Header';
import '../styles/MyPage.css';

// 추가: Lucide 아이콘 라이브러리
import {
    ClipboardList,
    Trophy,
    TrendingUp,
    CircleHelp,
    MessageSquare,
    ChartNoAxesColumnIncreasing,
    Pencil,
    Check,
    CircleAlert
} from 'lucide-react';

// 임시 면접 기록
// TODO: 백엔드 연동 시 실제 API 데이터로 교체
const interviewRecords = [
    {
        id: 1,
        date: '2026-11-26',
        time: '14:30',
        title: '프론트엔드 면접 연습',
        category: '프론트엔드',
        score: 82,
        questions: [
            {
                text: 'React의 장점과 사용 이유는 무엇인가요?',
                strengths: [
                    'React의 특징을 구조적으로 잘 설명했습니다.',
                    '실제 경험을 예시로 들어 신뢰도가 높았습니다.'
                ],
                improvements: [
                    'React를 선택한 근거를 더 구체적으로 제시해보세요.',
                    '실제 프로젝트에서의 개선 효과를 설명하면 좋습니다.'
                ],
                analysis: [
                    { label: '이해도', value: 85 },
                    { label: '논리성', value: 78 },
                    { label: '구체성', value: 80 },
                    { label: '전달력', value: 88 }
                ]
            },
            {
                text: '상태 관리란 무엇인가요?',
                strengths: ['상태 관리의 기본 개념을 설명했습니다.'],
                improvements: ['상태 관리의 사용 사례를 추가해보세요.'],
                analysis: [
                    { label: '이해도', value: 80 },
                    { label: '논리성', value: 75 },
                    { label: '구체성', value: 70 },
                    { label: '전달력', value: 82 }
                ]
            },
            {
                text: '성능 최적화를 위해 어떤 방법을 사용해봤나요?',
                strengths: ['성능 최적화 방법을 제시했습니다.'],
                improvements: ['최적화 전후의 차이를 설명해보세요.'],
                analysis: [
                    { label: '이해도', value: 82 },
                    { label: '논리성', value: 80 },
                    { label: '구체성', value: 85 },
                    { label: '전달력', value: 84 }
                ]
            }
        ]
    },
    {
        id: 2,
        date: '2026-11-24',
        time: '19:10',
        title: 'JavaScript 심화 질문 연습',
        category: '프론트엔드',
        score: 76,
        questions: []
    },
    {
        id: 3,
        date: '2026-11-21',
        time: '16:00',
        title: 'React 기본기 점검',
        category: '프론트엔드',
        score: 88,
        questions: []
    },
    {
        id: 4,
        date: '2026-11-19',
        time: '14:20',
        title: '웹 성능 개선 관련 질문',
        category: '프론트엔드',
        score: 81,
        questions: []
    },
    {
        id: 5,
        date: '2026-11-18',
        time: '15:00',
        title: 'Spring Boot 기술면접',
        category: '백엔드',
        score: 92,
        questions: []
    },
    {
        id: 6,
        date: '2026-11-17',
        time: '13:00',
        title: '네트워크 기초 면접',
        category: '기타',
        score: 73,
        questions: []
    }
];

// 직무 필터 목록
const categories = [
    '전체',
    '프론트엔드',
    '백엔드',
    '기타'
];

function MyPage() {

    // 현재 선택된 직무 필터
    const [selectedCategory, setSelectedCategory] = useState('전체');

    // 현재 펼쳐진 면접 기록
    const [openId, setOpenId] = useState(1);

    // 현재 선택된 질문 번호
    const [selectedQuestion, setSelectedQuestion] = useState(0);

    // 현재 정렬 방식
    const [sortType, setSortType] = useState('latest');

    // 직무별 면접 기록 필터링
    const filteredRecords = interviewRecords.filter((record) =>
        selectedCategory === '전체' ||
        record.category === selectedCategory
    );

    // 면접 기록 정렬
    const sortedRecords = [...filteredRecords].sort((a, b) => {
        if (sortType === 'highest') {
            return b.score - a.score;
        }

        if (sortType === 'oldest') {
            return `${a.date}T${a.time}`.localeCompare(`${b.date}T${b.time}`);
        }

        return `${b.date}T${b.time}`.localeCompare(`${a.date}T${a.time}`);
    });

    // 전체 면접 횟수
    const totalCount = interviewRecords.length;

    // 평균 점수
    const averageScore = totalCount > 0
        ? Math.round(
            interviewRecords.reduce(
                (sum, record) => sum + record.score, 0
            ) / totalCount
        )
        : 0;

    // 최고 점수
    const highestScore = totalCount > 0
        ? Math.max(
            ...interviewRecords.map((record) => record.score)
        )
        : 0;

    // 면접 기록 펼치기 및 접기
    const toggleRecord = (id) => {
        setOpenId(openId === id ? null : id);
        setSelectedQuestion(0);
    };

    // 날짜 표시 형식 변경
    const formatDate = (date) => {
        const day = new Date(`${date}T00:00:00`);

        const weekdays = [
            '일', '월', '화', '수', '목', '금', '토'
        ];

        return `${day.getMonth() + 1}.${day.getDate()} (${weekdays[day.getDay()]})`;
    };

    return (
        <>
            <Header />

            <main className="mypage">

                <div className="mypage-container">

                    {/* 마이페이지 제목 */}
                    <div className="mypage-title">
                        <h1>마이페이지</h1>
                        <p>
                            나의 면접 연습 기록과 성장을
                            한눈에 확인해보세요.
                        </p>
                    </div>

                    {/* 상단 프로필 및 통계 영역 */}
                    <section className="mypage-profile">

                        {/* 사용자 프로필 */}
                        <div className="mypage-user">

                            {/* 임시 프로필 이미지 */}
                            <div className="mypage-avatar">
                                <div className="mypage-avatar-head"></div>
                                <div className="mypage-avatar-body"></div>
                            </div>

                            <div className="mypage-user-info">
                                <h2>홍길동</h2>
                                <p>hong@example.com</p>
                            </div>

                        </div>

                        {/* 관심 직무 */}
                        <div className="mypage-job">
                            <span>관심 직무</span>

                            <div className="mypage-job-select">
                                <span className="mypage-tag">
                                    프론트엔드
                                </span>

                                {/* 변경: 기존 연필 문자 대신 아이콘 적용 */}
                                {/* TODO: 관심 직무 수정 기능 연결 */}
                                <button
                                    type="button"
                                    aria-label="관심 직무 수정"
                                >
                                    <Pencil size={19} aria-hidden="true" />
                                </button>
                            </div>
                        </div>

                        {/* 면접 통계 */}
                        <div className="mypage-stats">

                            <div className="mypage-stat">

                                {/* 추가: 총 면접 연습 아이콘 */}
                                <span className="mypage-stat-label">
                                    <ClipboardList size={20} aria-hidden="true" />
                                    총 면접 연습
                                </span>

                                <strong>{totalCount}회</strong>
                            </div>

                            <div className="mypage-stat">

                                {/* 추가: 평균 점수 아이콘 */}
                                <span className="mypage-stat-label">
                                    <Trophy size={20} aria-hidden="true" />
                                    평균 점수
                                </span>

                                <strong>{averageScore}점</strong>
                            </div>

                            <div className="mypage-stat">

                                {/* 추가: 최고 점수 아이콘 */}
                                <span className="mypage-stat-label">
                                    <TrendingUp size={20} aria-hidden="true" />
                                    최고 점수
                                </span>

                                <strong>{highestScore}점</strong>
                            </div>

                        </div>

                    </section>

                    {/* 면접 기록 전체 영역 */}
                    <section className="mypage-records">

                        {/* 제목 및 직무 필터 */}
                        <div className="mypage-records-header">

                            <h2>면접 기록</h2>

                            <div className="mypage-filters">

                                {categories.map((category) => {

                                    // 직무별 기록 개수 계산
                                    const count = category === '전체'
                                        ? totalCount
                                        : interviewRecords.filter(
                                            (record) =>
                                                record.category === category
                                        ).length;

                                    return (
                                        <button
                                            key={category}
                                            type="button"
                                            className={
                                                selectedCategory === category
                                                    ? 'mypage-filter active'
                                                    : 'mypage-filter'
                                            }
                                            onClick={() => {
                                                setSelectedCategory(category);
                                                setOpenId(null);
                                                setSelectedQuestion(0);
                                            }}
                                        >
                                            {category} ({count})
                                        </button>
                                    );
                                })}

                            </div>

                            {/* 면접 기록 정렬 */}
                            <select
                                className="mypage-sort"
                                aria-label="면접 기록 정렬"
                                value={sortType}
                                onChange={(e) =>
                                    setSortType(e.target.value)
                                }
                            >
                                <option value="latest">최신순</option>
                                <option value="oldest">오래된순</option>
                                <option value="highest">높은 점수순</option>
                            </select>

                        </div>

                        {/* 면접 기록 타임라인 */}
                        <div className="mypage-timeline">

                            {sortedRecords.map((record) => {

                                // 현재 기록의 펼침 상태
                                const isOpen = openId === record.id;

                                // 현재 선택된 질문 데이터
                                const question =
                                    record.questions[selectedQuestion];

                                return (
                                    <article
                                        className={
                                            isOpen
                                                ? 'mypage-record open'
                                                : 'mypage-record'
                                        }
                                        key={record.id}
                                    >

                                        {/* 왼쪽 날짜 및 타임라인 */}
                                        <div className="mypage-date">

                                            <div className="mypage-dot"></div>

                                            <strong>
                                                {formatDate(record.date)}
                                            </strong>

                                            <span>{record.time}</span>

                                        </div>

                                        {/* 오른쪽 면접 기록 카드 */}
                                        <div className="mypage-record-card">

                                            {/* 기록 제목 및 총점 */}
                                            <button
                                                type="button"
                                                className="mypage-record-summary"
                                                aria-expanded={isOpen}
                                                onClick={() =>
                                                    toggleRecord(record.id)
                                                }
                                            >

                                                <div className="mypage-record-info">

                                                    <h3>{record.title}</h3>

                                                    <span className="mypage-tag">
                                                        {record.category}
                                                    </span>

                                                </div>

                                                <div className="mypage-score">
                                                    <span>총점</span>
                                                    <strong>
                                                        {record.score}점
                                                    </strong>
                                                </div>

                                                {/* 펼치기 및 접기 화살표 */}
                                                <span className="mypage-arrow">
                                                </span>

                                            </button>

                                            {/* 기록이 펼쳐졌을 때 상세 출력 */}
                                            {isOpen && (

                                                question ? (

                                                    <div className="mypage-record-detail">

                                                        {/* 1. 질문 목록 */}
                                                        <div className="mypage-questions">

                                                            {/* 추가: 질문 아이콘 */}
                                                            <h3>
                                                                <CircleHelp size={22} aria-hidden="true" />
                                                                질문 ({record.questions.length}개)
                                                            </h3>

                                                            <div className="mypage-question-list">

                                                                {record.questions.map(
                                                                    (item, index) => (

                                                                        <button
                                                                            key={index}
                                                                            type="button"
                                                                            className={
                                                                                selectedQuestion === index
                                                                                    ? 'mypage-question active'
                                                                                    : 'mypage-question'
                                                                            }
                                                                            onClick={() =>
                                                                                setSelectedQuestion(index)
                                                                            }
                                                                        >
                                                                            <span>{index + 1}</span>
                                                                            {item.text}
                                                                        </button>

                                                                    )
                                                                )}

                                                            </div>

                                                        </div>

                                                        {/* 2. AI 피드백 */}
                                                        <div className="mypage-feedback">

                                                            {/* 추가: AI 피드백 아이콘 */}
                                                            <h3>
                                                                <MessageSquare size={22} aria-hidden="true" />
                                                                AI 피드백
                                                            </h3>

                                                            <div className="mypage-feedback-box">

                                                                {/* 변경: 잘한 점 체크 아이콘 */}
                                                                <h4>
                                                                    <Check size={20} aria-hidden="true" />
                                                                    잘한 점
                                                                </h4>

                                                                <ul>
                                                                    {question.strengths.map(
                                                                        (item, index) => (
                                                                            <li key={index}>
                                                                                {item}
                                                                            </li>
                                                                        )
                                                                    )}
                                                                </ul>

                                                                {/* 변경: 보완할 점 느낌표 아이콘 */}
                                                                <h4>
                                                                    <CircleAlert size={20} aria-hidden="true" />
                                                                    보완할 점
                                                                </h4>

                                                                <ul>
                                                                    {question.improvements.map(
                                                                        (item, index) => (
                                                                            <li key={index}>
                                                                                {item}
                                                                            </li>
                                                                        )
                                                                    )}
                                                                </ul>

                                                            </div>

                                                        </div>

                                                        {/* 3. 답변 분석 */}
                                                        <div className="mypage-analysis">

                                                            {/* 추가: 답변 분석 아이콘 */}
                                                            <h3>
                                                                <ChartNoAxesColumnIncreasing
                                                                    size={22}
                                                                    aria-hidden="true"
                                                                />
                                                                답변 분석
                                                            </h3>

                                                            <div className="mypage-analysis-list">

                                                                {question.analysis.map(
                                                                    (item) => (

                                                                        <div
                                                                            className="mypage-analysis-item"
                                                                            key={item.label}
                                                                        >

                                                                            <span>
                                                                                {item.label}
                                                                            </span>

                                                                            {/* 그래프 배경 */}
                                                                            <div className="mypage-progress">

                                                                                {/* 실제 점수만큼 채우기 */}
                                                                                <div
                                                                                    className="mypage-progress-fill"
                                                                                    style={{
                                                                                        width: `${item.value}%`
                                                                                    }}
                                                                                ></div>

                                                                            </div>

                                                                            <span>
                                                                                {item.value}%
                                                                            </span>

                                                                        </div>

                                                                    )
                                                                )}

                                                            </div>

                                                        </div>

                                                    </div>

                                                ) : (

                                                    <div className="mypage-empty">
                                                        상세 면접 데이터가 없습니다.
                                                    </div>

                                                )

                                            )}

                                        </div>

                                    </article>
                                );
                            })}

                            {/* 면접 기록이 없을 때 */}
                            {sortedRecords.length === 0 && (
                                <p className="mypage-empty">
                                    면접 기록이 없습니다.
                                </p>
                            )}

                        </div>

                    </section>

                </div>

            </main>
        </>
    );
}

export default MyPage;