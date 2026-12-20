
import { useEffect, useState, useContext } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import Header from '../components/Header';
import '../styles/MyPage.css';
import { apiRequest } from '../services/apiClient';
import { retryInterview } from '../services/interviewApi';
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
    CircleAlert, RotateCcw, GitCompare, X
} from 'lucide-react';
import Nickname from '../components/Nickname';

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

// 핵심 포인트 판정 단계. 서버 analysis.keyPoints[].coverage 값
const COVERAGE_LEVELS = {
    FULL: { text: '충분히 설명', className: 'is-full' },
    PARTIAL: { text: '일부 설명', className: 'is-partial' },
    NONE: { text: '다루지 않음', className: 'is-none' }
};

// 답변 분석 데이터 변환. 서버 analysis({ keyPoints, misconceptions })를 화면용으로 맞춘다
const normalizeAnalysis = (value) => {
    const keyPoints = (Array.isArray(value?.keyPoints) ? value.keyPoints : [])
        .filter((item) => item && item.label && COVERAGE_LEVELS[item.coverage])
        .map((item) => ({
            code: item.code ?? item.label,
            label: item.label,
            coverage: item.coverage,
            evidence: item.evidence || ''
        }));

    const misconceptions = (Array.isArray(value?.misconceptions) ? value.misconceptions : [])
        .filter((item) => item && item.label)
        .map((item) => ({
            code: item.code ?? item.label,
            label: item.label,
            evidence: item.evidence || ''
        }));

    return { keyPoints, misconceptions };
};

const ALLOW_MYPAGE_PREVIEW = false;
const previewMember = { nickname: '홍길동 (예시)', email: 'hong@example.com', interestJob: '프론트엔드' };
const previewSummary = { completedSessions: 2, avgTotalScore: 80, highestScore: 85 };
const previewRecords = [
    { id: 'preview-2', date: '2026-12-17', time: '15:30', title: 'React 재면접 연습', category: '프론트엔드', score: 85 },
    { id: 'preview-1', date: '2026-12-15', time: '14:30', title: 'React 기술면접 연습', category: '프론트엔드', score: 75 },
];
const previewQuestions = [
    'React의 가상 DOM(Virtual DOM)이 무엇인가요?',
    'React에서 상태 관리란 무엇인가요?',
    'React의 성능 최적화 방법을 설명해주세요.',
];
const makePreviewDetail = (scores, answers) => previewQuestions.map((text, i) => ({
    id: i + 1,
    text,
    myAnswer: answers[i],
    modelAnswer: '',
    score: scores[i],
    strengths: ['예시 피드백: 핵심 개념을 설명했습니다.'],
    improvements: ['예시 피드백: 실제 사례를 보완해보세요.'],
    analysis: {
        keyPoints: [
            { code: 'KP1', label: '예시 핵심 포인트: 개념을 정확히 설명한다', coverage: 'FULL', evidence: '' },
            { code: 'KP2', label: '예시 핵심 포인트: 동작 원리를 설명한다', coverage: scores[i] >= 80 ? 'FULL' : 'PARTIAL', evidence: '' },
            { code: 'KP3', label: '예시 핵심 포인트: 실제 사례를 든다', coverage: 'NONE', evidence: '' }
        ],
        misconceptions: []
    },
}));
const previewDetails = {
    'preview-1': makePreviewDetail([75, 72, 78], [
        '가상 DOM은 실제 DOM을 변경하기 전 비교하는 구조입니다.',
        '상태는 화면에서 사용하는 데이터입니다.',
        '불필요한 렌더링을 줄이는 방식이 있습니다.',
    ]),
    'preview-2': makePreviewDetail([85, 82, 88], [
        '가상 DOM은 변경 전후의 UI를 비교하여 필요한 변경사항을 실제 DOM에 반영하는 방식입니다.',
        '상태는 컴포넌트가 관리하는 값이며 변경되면 React가 화면을 다시 렌더링합니다.',
        '컴포넌트 분리와 메모이제이션 등을 활용하되 실제 렌더링 비용을 먼저 확인합니다.',
    ]),
};

function scoreText(score) {
    return score == null ? '—' : score + '점';
}

function ComparisonDialog({ record, questions, records, loadDetail, onClose }) {
    const options = records.filter(item => item.id !== record.id && item.category === record.category);
    const [targetId, setTargetId] = useState('');
    const [comparison, setComparison] = useState(null);
    const [questionIndex, setQuestionIndex] = useState(0);
    const [pending, setPending] = useState(false);
    const [message, setMessage] = useState('');
    const selected = options.find(item => String(item.id) === targetId);

    useEffect(() => {
        const handleKey = event => {
            if (event.key === 'Escape') onClose();
        };
        window.addEventListener('keydown', handleKey);
        return () => window.removeEventListener('keydown', handleKey);
    }, [onClose]);

    async function compare() {
        if (!selected || pending) return;
        setPending(true);
        setMessage('');
        setComparison(null);
        try {
            const otherQuestions = await loadDetail(selected.id);
            if (!otherQuestions) throw new Error('기록 조회 실패');
            const sameQuestions = otherQuestions.length === questions.length &&
                questions.every((question, index) => question.text && question.text.trim() === otherQuestions[index]?.text?.trim());
            if (!sameQuestions) {
                setMessage('질문 구성이 동일한 면접 기록만 비교할 수 있습니다.');
                return;
            }
            const currentDate = record.date + 'T' + record.time;
            const selectedDate = selected.date + 'T' + selected.time;
            const currentIsLater = currentDate >= selectedDate;
            setComparison(currentIsLater
                ? { before: selected, after: record, beforeQuestions: otherQuestions, afterQuestions: questions }
                : { before: record, after: selected, beforeQuestions: questions, afterQuestions: otherQuestions });
            setQuestionIndex(0);
        } catch {
            setMessage('비교할 면접 기록을 불러오지 못했습니다.');
        } finally {
            setPending(false);
        }
    }

    const beforeQuestion = comparison?.beforeQuestions[questionIndex];
    const afterQuestion = comparison?.afterQuestions[questionIndex];
    const delta = comparison && comparison.before.score != null && comparison.after.score != null
        ? comparison.after.score - comparison.before.score : null;

    return (
        <div className="mypage-compare-overlay" onClick={onClose}>
            <section className="mypage-compare-modal" role="dialog" aria-modal="true"
                aria-labelledby="mypage-compare-title" onClick={event => event.stopPropagation()}>
                <div className="mypage-compare-heading">
                    <h2 id="mypage-compare-title"><GitCompare size={24} /> 면접 기록 비교</h2>
                    <button type="button" aria-label="닫기" onClick={onClose}><X size={24} /></button>
                </div>
                <p className="mypage-compare-muted">동일한 질문 구성의 이전·이후 면접 기록을 비교합니다.</p>
                {options.length > 0 ? (
                    <div className="mypage-compare-select">
                        <select aria-label="비교할 기록" value={targetId} disabled={pending}
                            onChange={event => {
                                setTargetId(event.target.value);
                                setComparison(null);
                                setMessage('');
                            }}>
                            <option value="">비교할 기록을 선택하세요.</option>
                            {options.map(item => <option key={item.id} value={String(item.id)}>{item.date} {item.title} ({scoreText(item.score)})</option>)}
                        </select>
                        <button type="button" className="mypage-action-primary" disabled={!selected || pending} onClick={compare}>{pending ? '불러오는 중' : '비교하기'}</button>
                    </div>
                ) : <p className="mypage-compare-muted">같은 직무의 다른 면접 기록이 없습니다.</p>}
                {message && <p className="mypage-compare-muted" role="status">{message}</p>}
                {comparison && (
                    <>
                        <div className="mypage-compare-scores">
                            <div><span>이전 면접</span><strong>{scoreText(comparison.before.score)}</strong><small>{comparison.before.date}</small></div>
                            <div><span>점수 변화</span><strong>{delta == null ? '—' : (delta > 0 ? '+' : '') + delta + '점'}</strong></div>
                            <div><span>이후 면접</span><strong>{scoreText(comparison.after.score)}</strong><small>{comparison.after.date}</small></div>
                        </div>
                        <div className="mypage-compare-questions">
                            {questions.map((item, index) => <button key={index} type="button"
                                className={questionIndex === index ? 'active' : ''}
                                onClick={() => setQuestionIndex(index)}>Q{index + 1}</button>)}
                        </div>
                        <h3>{beforeQuestion.text}</h3>
                        <div className="mypage-compare-answers">
                            <div><h4>이전 답변 · {scoreText(beforeQuestion.score)}</h4><p>{beforeQuestion.myAnswer || '답변 없음'}</p></div>
                            <div><h4>이후 답변 · {scoreText(afterQuestion.score)}</h4><p>{afterQuestion.myAnswer || '답변 없음'}</p></div>
                        </div>
                    </>
                )}
            </section>
        </div>
    );
}

function MyPageContent({ isPreview, status }) {

    // 인증 상태
    const navigate = useNavigate();
    const canViewRecords = isPreview || status === 'authenticated';
    const [compareId, setCompareId] = useState(null);

    // 현재 선택된 직무 필터
    const [selectedCategory, setSelectedCategory] = useState('전체');

    // 현재 펼쳐진 면접 기록
    const [openId, setOpenId] = useState(null);

    // 현재 선택된 질문 번호
    const [selectedQuestion, setSelectedQuestion] = useState(0);

    // 현재 정렬 방식
    const [sortType, setSortType] = useState('latest');

    // 백엔드 데이터
    const [member, setMember] = useState(isPreview ? previewMember : null);
    const [summary, setSummary] = useState(isPreview ? previewSummary : null);
    const [interviewRecords, setInterviewRecords] = useState(isPreview ? previewRecords : []);

    // 면접 상세 데이터 캐시
    const [detailCache, setDetailCache] = useState(isPreview ? previewDetails : {});
    const [detailLoading, setDetailLoading] = useState(false);

    // 로딩 및 오류 상태
    const [loading, setLoading] = useState(!isPreview && status !== 'guest');
    const [error, setError] = useState('');
    const [detailError, setDetailError] = useState('');

    // 재면접 요청 중인 기록 id와, 실패했을 때 그 기록 아래에 보여줄 메시지
    const [retryingId, setRetryingId] = useState(null);
    const [retryError, setRetryError] = useState({ id: null, message: '' });

    // 마이페이지 데이터 조회
    useEffect(() => {
        let isMounted = true;

        // 미리보기 및 비로그인 상태에서는 실제 API를 호출하지 않는다.
        if (isPreview || status !== 'authenticated') return;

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

    }, [status, isPreview]);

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
        if (detailCache[id]) return detailCache[id];

        try {
            setDetailLoading(true);
            setDetailError('');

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
                analysis: normalizeAnalysis(answer.analysis)
            }));

            setDetailCache((prev) => ({
                ...prev,
                [id]: answers
            }));
            return answers;

        } catch (err) {
            console.error('면접 상세 조회 실패:', err);
            setDetailError('면접 상세 데이터를 불러오지 못했습니다.');
            return null;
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
        setDetailError('');
        setSelectedQuestion(0);

        await fetchInterviewDetail(id);
    };

    // 같은 질문으로 새 면접을 만들어 바로 진행 화면으로 간다
    const handleRetry = async (record, questions) => {
        // 시안 데이터는 서버에 면접이 없으므로 진행 화면 미리보기로 보낸다
        if (isPreview) {
            navigate('/interview/progress', {
                state: {
                    settings: {
                        categoryName: record.category,
                        subcategoryName: 'React',
                        difficulty: 'intermediate',
                        difficultyLabel: '중급',
                        preview: true,
                        previewQuestions: questions.map(item => item.text),
                    },
                },
            });
            return;
        }

        setRetryingId(record.id);
        setRetryError({ id: null, message: '' });
        try {
            const retried = await retryInterview(record.id);
            navigate('/interview/progress?session=' + retried.sessionId);
        } catch (err) {
            setRetryingId(null);
            // 진행 중인 면접은 하나만 둘 수 있다. 설정 화면에서 이어하거나 중단할 수 있다
            if (err.code === 'ACTIVE_SESSION_EXISTS'
                && window.confirm('이미 진행 중인 면접이 있습니다. 면접 설정 화면에서 이어서 진행하거나 중단할 수 있어요. 이동할까요?')) {
                navigate('/interview');
                return;
            }
            setRetryError({ id: record.id, message: err.message || '재면접을 시작하지 못했습니다.' });
        }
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

                    {isPreview && <p className="mypage-preview-note">화면 테스트용 예시 데이터입니다. 실제 회원 기록이나 AI 평가가 아닙니다.</p>}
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
                                <h2>{member ? <Nickname name={member.nickname} tag={member.nicknameTag} /> : '-'}</h2>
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
                                    title="관심 직무 수정 API 연동 예정"
                                    disabled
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

                            {!loading && !canViewRecords && (
                                <p className="mypage-empty">
                                    로그인이 필요합니다.
                                </p>
                            )}

                            {!loading && error && (
                                <p className="mypage-empty">
                                    {error}
                                </p>
                            )}

                            {!loading && !error && canViewRecords && sortedRecords.map((record) => {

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

                                            {isOpen && questions.length > 0 && (
                                                <div className="mypage-record-actions">
                                                    <button className="mypage-action-secondary" type="button"
                                                        onClick={() => setCompareId(record.id)}>
                                                        <GitCompare size={17} /> 기록 비교
                                                    </button>
                                                    <button className="mypage-action-primary" type="button"
                                                        disabled={retryingId !== null}
                                                        onClick={() => handleRetry(record, questions)}>
                                                        <RotateCcw size={17} />
                                                        {retryingId === record.id ? '준비 중...' : '재면접'}
                                                    </button>
                                                    {retryError.id === record.id && (
                                                        <small className="mypage-action-error" role="alert">
                                                            {retryError.message}
                                                        </small>
                                                    )}
                                                </div>
                                            )}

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

                                                            {question.analysis.keyPoints.length > 0 ? (
                                                                <ul className="mypage-analysis-list">
                                                                    {question.analysis.keyPoints.map((item) => {
                                                                        const level = COVERAGE_LEVELS[item.coverage];
                                                                        return (
                                                                            <li className="mypage-analysis-item" key={item.code}>
                                                                                <span className={`mypage-coverage ${level.className}`}>
                                                                                    {level.text}
                                                                                </span>
                                                                                <div className="mypage-analysis-text">
                                                                                    <p>{item.label}</p>
                                                                                    {item.evidence && (
                                                                                        <small>&ldquo;{item.evidence}&rdquo;</small>
                                                                                    )}
                                                                                </div>
                                                                            </li>
                                                                        );
                                                                    })}
                                                                </ul>
                                                            ) : (
                                                                <p className="mypage-empty">
                                                                    등록된 답변 분석 데이터가 없습니다.
                                                                </p>
                                                            )}

                                                            {question.analysis.misconceptions.length > 0 && (
                                                                <div className="mypage-misconceptions">
                                                                    <h4>잘못 알고 있는 부분</h4>
                                                                    <ul className="mypage-analysis-list">
                                                                        {question.analysis.misconceptions.map((item) => (
                                                                            <li className="mypage-analysis-item" key={item.code}>
                                                                                <span className="mypage-coverage is-wrong">
                                                                                    오개념
                                                                                </span>
                                                                                <div className="mypage-analysis-text">
                                                                                    <p>{item.label}</p>
                                                                                    {item.evidence && (
                                                                                        <small>&ldquo;{item.evidence}&rdquo;</small>
                                                                                    )}
                                                                                </div>
                                                                            </li>
                                                                        ))}
                                                                    </ul>
                                                                </div>
                                                            )}

                                                        </div>

                                                    </div>

                                                ) : (

                                                    <div className="mypage-empty">
                                                        {detailError || '상세 면접 데이터가 없습니다.'}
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
                                canViewRecords &&
                                sortedRecords.length === 0 && (
                                    <p className="mypage-empty">
                                        면접 기록이 없습니다.
                                    </p>
                                )}

                        </div>

                    </section>

                </div>

            </main>
            {compareId !== null && interviewRecords.some(item => item.id === compareId) && (
                <ComparisonDialog
                    record={interviewRecords.find(item => item.id === compareId)}
                    questions={detailCache[compareId] ?? []}
                    records={interviewRecords}
                    loadDetail={fetchInterviewDetail}
                    onClose={() => setCompareId(null)}
                />
            )}
        </>
    );
}

function MyPage() {
    const { status } = useContext(AuthContext);
    const location = useLocation();
    const isPreview = ALLOW_MYPAGE_PREVIEW && new URLSearchParams(location.search).get('preview') === '1';
    return <MyPageContent key={isPreview ? 'preview' : status} isPreview={isPreview} status={status} />;
}

export default MyPage;
