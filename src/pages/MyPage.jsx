
import { useEffect, useState, useContext } from 'react';
import Header from '../components/Header';
import '../styles/MyPage.css';
import { apiRequest } from '../services/apiClient';
import { AuthContext } from '../contexts/AuthContext';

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

// JSON 형태의 피드백 데이터를 배열로 변환
const parseList = (value) => {
    if (!value) return [];

    if (Array.isArray(value)) {
        return value.map((item) =>
            typeof item === 'string' ? item : JSON.stringify(item)
        );
    }

    if (typeof value === 'object') {
        return Object.values(value).map((item) =>
            typeof item === 'string' ? item : JSON.stringify(item)
        );
    }

    try {
        const parsed = JSON.parse(value);

        if (Array.isArray(parsed)) {
            return parsed.map((item) =>
                typeof item === 'string' ? item : JSON.stringify(item)
            );
        }

        if (typeof parsed === 'object' && parsed !== null) {
            return Object.values(parsed).map((item) =>
                typeof item === 'string' ? item : JSON.stringify(item)
            );
        }

        return [String(parsed)];
    } catch {
        return String(value)
            .split('\n')
            .map((item) => item.trim())
            .filter(Boolean);
    }
};

// 날짜와 시간 분리
const formatDateTime = (value) => {
    if (!value) {
        return { date: '', time: '' };
    }

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
        return { date: '', time: '' };
    }

    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');

    const time = date.toLocaleTimeString('ko-KR', {
        hour: '2-digit',
        minute: '2-digit',
        hour12: false
    });

    return {
        date: `${year}-${month}-${day}`,
        time
    };
};

// 답변 분석 데이터 변환
const parseAnalysis = (value) => {
    if (!value) return [];

    let parsed = value;

    if (typeof value === 'string') {
        try {
            parsed = JSON.parse(value);
        } catch {
            return [];
        }
    }

    if (!parsed || typeof parsed !== 'object') {
        return [];
    }

    const analysis = Array.isArray(parsed)
        ? parsed
        : Object.entries(parsed).map(([label, value]) => ({
            label,
            value
        }));

    return analysis
        .map((item) => {
            if (typeof item !== 'object' || item === null) {
                return null;
            }

            const label =
                item.label ??
                item.name ??
                item.category ??
                item.type;

            const value =
                item.value ??
                item.score ??
                item.percentage;

            const numericValue = Number(value);

            if (
                !label ||
                value === undefined ||
                !Number.isFinite(numericValue)
            ) {
                return null;
            }

            return {
                label,
                value: Math.max(0, Math.min(100, numericValue))
            };
        })
        .filter(Boolean);
};

function MyPage() {

    // 인증 상태
    const { status } = useContext(AuthContext);

    // 현재 선택된 직무 필터
    const [selectedCategory, setSelectedCategory] = useState('전체');

    // 현재 펼쳐진 면접 기록
    const [openId, setOpenId] = useState(null);

    // 현재 선택된 질문 번호
    const [selectedQuestion, setSelectedQuestion] = useState(0);

    // 현재 정렬 방식
    const [sortType, setSortType] = useState('latest');

    // 백엔드 데이터
    const [member, setMember] = useState(null);
    const [summary, setSummary] = useState(null);
    const [interviewRecords, setInterviewRecords] = useState([]);

    // 면접 상세 데이터 캐시
    const [detailCache, setDetailCache] = useState({});
    const [detailLoading, setDetailLoading] = useState(false);

    // 로딩 및 오류 상태
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    // 마이페이지 데이터 조회
    useEffect(() => {
        let isMounted = true;

        // 인증 복구가 끝날 때까지 대기
        if (status === 'loading') {
            return () => {
                isMounted = false;
            };
        }

        // 로그인하지 않은 상태에서는 API 호출하지 않음
        if (status !== 'authenticated') {
            setLoading(false);
            setMember(null);
            setSummary(null);
            setInterviewRecords([]);

            return () => {
                isMounted = false;
            };
        }

        const fetchMyPageData = async () => {
            try {
                setLoading(true);
                setError('');

                const [
                    memberData,
                    summaryData,
                    recordsData
                ] = await Promise.all([
                    apiRequest('/api/members/me'),
                    apiRequest('/api/me/summary'),
                    apiRequest('/api/me/interviews?page=0&size=100')
                ]);

                if (!isMounted) return;

                setMember(memberData);
                setSummary(summaryData);

                // 면접 기록 목록 변환
                const records = Array.isArray(recordsData)
                    ? recordsData
                    : recordsData?.content ?? [];

                const mappedRecords = records.map((record) => {
                    const dateTime = formatDateTime(
                        record.completedAt ?? record.completeAt
                    );

                    return {
                        id: record.interviewId,
                        date: dateTime.date,
                        time: dateTime.time,
                        title: `${record.categoryName ?? '면접'} 면접 연습`,
                        category: record.categoryName ?? '기타',
                        score: record.totalScore,
                        questions: []
                    };
                });

                setInterviewRecords(mappedRecords);

                // 이전에 조회한 상세 데이터 초기화
                setDetailCache({});
                setOpenId(null);

            } catch (err) {
                console.error('마이페이지 데이터 조회 실패:', err);

                if (isMounted) {
                    setError('마이페이지 데이터를 불러오지 못했습니다.');
                }
            } finally {
                if (isMounted) {
                    setLoading(false);
                }
            }
        };

        fetchMyPageData();

        return () => {
            isMounted = false;
        };

    }, [status]);

    // 실제 면접 기록에 존재하는 직무 목록
    const categories = [
        '전체',
        ...new Set(interviewRecords.map((record) => record.category))
    ];

    // 직무별 면접 기록 필터링
    const filteredRecords = interviewRecords.filter((record) =>
        selectedCategory === '전체' ||
        record.category === selectedCategory
    );

    // 면접 기록 정렬
    const sortedRecords = [...filteredRecords].sort((a, b) => {
        if (sortType === 'highest') {
            return (b.score ?? -1) - (a.score ?? -1);
        }

        if (sortType === 'oldest') {
            return `${a.date}T${a.time}`.localeCompare(
                `${b.date}T${b.time}`
            );
        }

        return `${b.date}T${b.time}`.localeCompare(
            `${a.date}T${a.time}`
        );
    });

    // 전체 면접 횟수
    const totalCount = summary?.completedSessions ?? 0;

    // 평균 점수
    const averageScore = summary?.avgTotalScore != null
        ? Math.round(summary.avgTotalScore)
        : null;

    // 최고 점수
    const highestScore = summary?.highestScore ?? null;

    // 면접 상세 데이터 조회
    const fetchInterviewDetail = async (id) => {
        if (detailCache[id]) return;

        try {
            setDetailLoading(true);

            const detail = await apiRequest(
                `/api/me/interviews/${id}`
            );

            const answers = (detail.answers ?? []).map((answer) => ({
                id: answer.answerId,
                text: answer.question ?? '',
                myAnswer: answer.myAnswer ?? '',
                modelAnswer: answer.modelAnswer ?? '',
                score: answer.score,
                strengths: parseList(answer.strengths),
                improvements: parseList(answer.improvements),
                analysis: parseAnalysis(answer.judgements)
            }));

            setDetailCache((prev) => ({
                ...prev,
                [id]: answers
            }));

        } catch (err) {
            console.error('면접 상세 조회 실패:', err);
            setError('면접 상세 데이터를 불러오지 못했습니다.');
        } finally {
            setDetailLoading(false);
        }
    };

    // 면접 기록 펼치기 및 접기
    const toggleRecord = async (id) => {
        if (openId === id) {
            setOpenId(null);
            setSelectedQuestion(0);
            return;
        }

        setOpenId(id);
        setSelectedQuestion(0);

        await fetchInterviewDetail(id);
    };

    // 날짜 표시 형식 변경
    const formatDate = (date) => {
        if (!date) return '-';

        const day = new Date(`${date}T00:00:00`);

        if (Number.isNaN(day.getTime())) return '-';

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
                                <h2>{member?.nickname ?? '-'}</h2>
                                <p>{member?.email ?? '-'}</p>
                            </div>

                        </div>

                        {/* 관심 직무 */}
                        <div className="mypage-job">
                            <span>관심 직무</span>

                            <div className="mypage-job-select">
                                <span className="mypage-tag">
                                    {member?.interestJob ?? '미설정'}
                                </span>

                                <button
                                    type="button"
                                    aria-label="관심 직무 수정"
                                    onClick={() => {
                                        // 관심 직무 API 구현 후 연결
                                    }}
                                >
                                    <Pencil size={19} aria-hidden="true" />
                                </button>
                            </div>
                        </div>

                        {/* 면접 통계 */}
                        <div className="mypage-stats">

                            <div className="mypage-stat">

                                <span className="mypage-stat-label">
                                    <ClipboardList size={20} aria-hidden="true" />
                                    총 면접 연습
                                </span>

                                <strong>{totalCount}회</strong>
                            </div>

                            <div className="mypage-stat">

                                <span className="mypage-stat-label">
                                    <Trophy size={20} aria-hidden="true" />
                                    평균 점수
                                </span>

                                <strong>
                                    {averageScore !== null
                                        ? `${averageScore}점`
                                        : '-'}
                                </strong>
                            </div>

                            <div className="mypage-stat">

                                <span className="mypage-stat-label">
                                    <TrendingUp size={20} aria-hidden="true" />
                                    최고 점수
                                </span>

                                <strong>
                                    {highestScore !== null
                                        ? `${highestScore}점`
                                        : '-'}
                                </strong>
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

                            {loading && (
                                <p className="mypage-empty">
                                    면접 기록을 불러오는 중입니다.
                                </p>
                            )}

                            {!loading && status !== 'authenticated' && (
                                <p className="mypage-empty">
                                    로그인이 필요합니다.
                                </p>
                            )}

                            {!loading && error && (
                                <p className="mypage-empty">
                                    {error}
                                </p>
                            )}

                            {!loading && !error && status === 'authenticated' && sortedRecords.map((record) => {

                                // 현재 기록의 펼침 상태
                                const isOpen = openId === record.id;

                                // 현재 면접의 질문 목록
                                const questions = detailCache[record.id] ?? [];

                                // 현재 선택된 질문 데이터
                                const question = questions[selectedQuestion];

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

                                            <span>{record.time || '-'}</span>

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
                                                        {record.score != null
                                                            ? `${record.score}점`
                                                            : '-'}
                                                    </strong>
                                                </div>

                                                <span className="mypage-arrow">
                                                </span>

                                            </button>

                                            {/* 기록이 펼쳐졌을 때 상세 출력 */}
                                            {isOpen && (

                                                detailLoading && !detailCache[record.id] ? (

                                                    <div className="mypage-empty">
                                                        면접 상세 데이터를 불러오는 중입니다.
                                                    </div>

                                                ) : question ? (

                                                    <div className="mypage-record-detail">

                                                        {/* 1. 질문 목록 */}
                                                        <div className="mypage-questions">

                                                            <h3>
                                                                <CircleHelp size={22} aria-hidden="true" />
                                                                질문 ({questions.length}개)
                                                            </h3>

                                                            <div className="mypage-question-list">

                                                                {questions.map(
                                                                    (item, index) => (

                                                                        <button
                                                                            key={item.id ?? index}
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

                                                            <h3>
                                                                <MessageSquare size={22} aria-hidden="true" />
                                                                AI 피드백
                                                            </h3>

                                                            <div className="mypage-feedback-box">

                                                                {/* 내 답변 */}
                                                                <h4>내 답변</h4>

                                                                <p>
                                                                    {question.myAnswer || '등록된 답변이 없습니다.'}
                                                                </p>

                                                                {/* 모범 답변 */}
                                                                <h4>모범 답변</h4>

                                                                <p>
                                                                    {question.modelAnswer || '등록된 모범 답변이 없습니다.'}
                                                                </p>

                                                                {/* 잘한 점 */}
                                                                <h4>
                                                                    <Check size={20} aria-hidden="true" />
                                                                    잘한 점
                                                                </h4>

                                                                <ul>
                                                                    {question.strengths.length > 0 ? (
                                                                        question.strengths.map(
                                                                            (item, index) => (
                                                                                <li key={index}>
                                                                                    {item}
                                                                                </li>
                                                                            )
                                                                        )
                                                                    ) : (
                                                                        <li>등록된 피드백이 없습니다.</li>
                                                                    )}
                                                                </ul>

                                                                {/* 보완할 점 */}
                                                                <h4>
                                                                    <CircleAlert size={20} aria-hidden="true" />
                                                                    보완할 점
                                                                </h4>

                                                                <ul>
                                                                    {question.improvements.length > 0 ? (
                                                                        question.improvements.map(
                                                                            (item, index) => (
                                                                                <li key={index}>
                                                                                    {item}
                                                                                </li>
                                                                            )
                                                                        )
                                                                    ) : (
                                                                        <li>등록된 피드백이 없습니다.</li>
                                                                    )}
                                                                </ul>

                                                            </div>

                                                        </div>

                                                        {/* 3. 답변 분석 */}
                                                        <div className="mypage-analysis">

                                                            <h3>
                                                                <ChartNoAxesColumnIncreasing
                                                                    size={22}
                                                                    aria-hidden="true"
                                                                />
                                                                답변 분석
                                                            </h3>

                                                            <div className="mypage-analysis-list">

                                                                {question.analysis.length > 0 ? (
                                                                    question.analysis.map(
                                                                        (item) => (

                                                                            <div
                                                                                className="mypage-analysis-item"
                                                                                key={item.label}
                                                                            >

                                                                                <span>
                                                                                    {item.label}
                                                                                </span>

                                                                                <div className="mypage-progress">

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
                                                                    )
                                                                ) : (
                                                                    <p className="mypage-empty">
                                                                        등록된 답변 분석 데이터가 없습니다.
                                                                    </p>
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
                            {!loading &&
                                !error &&
                                status === 'authenticated' &&
                                sortedRecords.length === 0 && (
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
