import { useCallback, useEffect, useState } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import {
    Mic, BriefcaseBusiness, CodeXml, Server, ChartNoAxesColumn,
    ShieldCheck, Cloud, Smartphone, Layers, Check, Play,
    ChevronDown, Info, ListOrdered, TriangleAlert,
} from 'lucide-react';
import Header from '../components/Header';
import { useAuth } from '../hooks/useAuth';
import {
    abandonInterview, getCategories, getMyInterviews, startInterview,
} from '../services/interviewApi';
import '../styles/InterviewSetup.css';

// 상위 카테고리 이름으로 아이콘을 고른다. 공백·가운뎃점·'및' 등은 무시하고 비교한다
const CATEGORY_ICONS = [
    { names: ['프론트엔드'], icon: CodeXml },
    { names: ['백엔드'], icon: Server },
    { names: ['데이터ai', '데이터및ai'], icon: ChartNoAxesColumn },
    { names: ['정보보안'], icon: ShieldCheck },
    { names: ['클라우드devops'], icon: Cloud },
    { names: ['앱개발'], icon: Smartphone },
];

const normalizeName = name =>
    String(name ?? '').replace(/[\s·/ㆍ-]/g, '').toLowerCase();

function iconFor(name) {
    const key = normalizeName(name);
    return CATEGORY_ICONS.find(item => item.names.includes(key))?.icon ?? BriefcaseBusiness;
}

const difficulties = [
    { value: 'BEGINNER', label: '초급', level: 1 },
    { value: 'INTERMEDIATE', label: '중급', level: 2 },
    { value: 'ADVANCED', label: '고급', level: 3 },
];

const ALL_SUBCATEGORIES = 'all';
const MAX_QUESTION_COUNT = 10;
const DEFAULT_QUESTION_COUNT = 5;

// 난이도별 출제 가능한 질문 수. questionCounts를 주지 않는 이전 서버면 제한하지 않는다 (부족하면 시작 시 409)
function countOf(category, difficulty) {
    if (!category) return 0;
    if (!category.questionCounts) return MAX_QUESTION_COUNT;
    return category.questionCounts[difficulty] ?? 0;
}

// 서버 카테고리 응답(트리)을 화면용으로 바꾼다. 하위 카테고리는 한 단계만 보여준다
function normalizeCategories(data) {
    if (!Array.isArray(data)) throw new Error('카테고리 응답 형식을 확인해주세요.');

    return data.map(item => ({
        id: item.id,
        name: item.name,
        icon: iconFor(item.name),
        questionCounts: item.questionCounts ?? null,
        children: (item.children ?? []).map(child => ({
            id: child.id,
            name: child.name,
            questionCounts: child.questionCounts ?? null,
        })),
    }));
}

function InterviewSetup() {
    const navigate = useNavigate();
    const location = useLocation();
    const { status } = useAuth();

    const [categories, setCategories] = useState([]);
    const [categoryId, setCategoryId] = useState('');
    const [subcategoryId, setSubcategoryId] = useState(ALL_SUBCATEGORIES);
    const [difficulty, setDifficulty] = useState('');
    const [questionCount, setQuestionCount] = useState(DEFAULT_QUESTION_COUNT);
    const [activeInterview, setActiveInterview] = useState(null);
    const [loading, setLoading] = useState(true);
    const [starting, setStarting] = useState(false);
    const [error, setError] = useState('');
    const [loadError, setLoadError] = useState('');
    const [retryCount, setRetryCount] = useState(0);

    // 진행 중인 면접은 하나만 둘 수 있으므로, 있으면 이어하기·중단을 먼저 안내한다
    const loadActiveInterview = useCallback(() =>
        getMyInterviews({ status: 'IN_PROGRESS', size: 1 })
            .then(page => setActiveInterview(page.content?.[0] ?? null)), []);

    useEffect(() => {
        if (status !== 'authenticated') return;
        let active = true;

        Promise.all([getCategories(), loadActiveInterview()])
            .then(([data]) => {
                if (!active) return;
                setCategories(normalizeCategories(data));
                setLoadError('');
            })
            .catch(err => {
                if (active) setLoadError(err.message || '면접 분야를 불러오지 못했습니다.');
            })
            .finally(() => {
                if (active) setLoading(false);
            });

        return () => {
            active = false;
        };
    }, [status, retryCount, loadActiveInterview]);

    const selectedCategory = categories.find(item => String(item.id) === categoryId);
    const subcategories = selectedCategory?.children ?? [];
    const selectedSubcategory = subcategories.find(item => String(item.id) === subcategoryId);
    // 세부 분야를 '전체'로 두면 상위 카테고리로 출제한다 (하위 카테고리 질문 포함)
    const scope = selectedSubcategory ?? selectedCategory;
    const selectedDifficulty = difficulties.find(item => item.value === difficulty);

    const availableCount = scope && selectedDifficulty
        ? countOf(scope, selectedDifficulty.value)
        : 0;
    const maxCount = Math.min(MAX_QUESTION_COUNT, availableCount);
    const effectiveCount = Math.min(questionCount, maxCount);

    const canStart = Boolean(scope && selectedDifficulty && effectiveCount > 0 && !starting && !activeInterview);

    function handleCategoryChange(id) {
        setCategoryId(String(id));
        setSubcategoryId(ALL_SUBCATEGORIES);
        setError('');
    }

    function handleRetry() {
        setLoading(true);
        setRetryCount(count => count + 1);
    }

    async function handleStart(e) {
        e.preventDefault();
        if (!canStart) return;

        setStarting(true);
        setError('');
        try {
            const session = await startInterview({
                categoryId: scope.id,
                difficulty: selectedDifficulty.value,
                questionCount: effectiveCount,
            });
            navigate('/interview/progress?session=' + session.sessionId);
        } catch (err) {
            setError(err.message || '면접을 시작하지 못했습니다.');
            if (err.code === 'ACTIVE_SESSION_EXISTS') loadActiveInterview().catch(() => {});
            setStarting(false);
        }
    }

    function handleResume() {
        navigate('/interview/progress?session=' + activeInterview.sessionId);
    }

    async function handleAbandonActive() {
        if (!window.confirm('진행 중인 면접을 중단할까요? 중단한 면접은 이어서 진행할 수 없습니다.')) return;
        setError('');
        try {
            await abandonInterview(activeInterview.sessionId);
        } catch (err) {
            // 이미 완료·중단된 면접이면 목록을 다시 확인하면 된다
            if (err.code !== 'SESSION_NOT_IN_PROGRESS') setError(err.message);
        }
        loadActiveInterview().catch(err => setError(err.message));
    }

    if (status === 'guest') {
        return <Navigate to="/login" state={{ from: location }} replace />;
    }

    return (
        <>
            <Header />

            <main className="interview-setup">

                {/* 제목 영역 */}
                <div className="interview-setup-heading">
                    <h1>
                        <span className="interview-setup-heading-icon">
                            <Mic size={30} />
                        </span>
                        AI 면접 설정
                    </h1>

                    <p>
                        직무와 난이도를 선택하고 AI 면접을 시작하세요.
                    </p>
                </div>

                {/* 면접 진행 단계 */}
                <div className="interview-setup-steps" aria-label="면접 진행 단계">
                    {['면접 설정', '면접 진행', '결과 확인'].map((step, i) => (
                        <div
                            key={step}
                            className={'interview-setup-step' + (i === 0 ? ' is-current' : '')}
                            aria-current={i === 0 ? 'step' : undefined}
                        >
                            <span>{i + 1}</span>
                            <p>{step}</p>
                        </div>
                    ))}
                </div>

                {/* 면접 설정 카드 */}
                <form className="interview-setup-card" onSubmit={handleStart}>

                    {status === 'loading' || loading ? (

                        <p className="interview-setup-status" role="status">
                            면접 분야를 불러오는 중입니다...
                        </p>

                    ) : loadError ? (

                        <div className="interview-setup-message is-error" role="alert">
                            <Info size={18} />
                            <span>면접 분야를 불러오지 못했습니다: {loadError}</span>
                            <button type="button" onClick={handleRetry}>다시 시도</button>
                        </div>

                    ) : (
                        <>

                            {/* 진행 중인 면접 안내 */}
                            {activeInterview && (
                                <div className="interview-setup-message is-warning" role="status">
                                    <TriangleAlert size={18} />
                                    <span>
                                        진행 중인 면접이 있습니다
                                        ({activeInterview.category?.name} · {activeInterview.answeredCount}/{activeInterview.totalQuestions}).
                                        이어서 진행하거나 중단한 뒤 새로 시작할 수 있습니다.
                                    </span>
                                    <button type="button" onClick={handleResume}>이어하기</button>
                                    <button type="button" onClick={handleAbandonActive}>중단</button>
                                </div>
                            )}

                            {/* 대분류 선택 */}
                            <fieldset className="interview-setup-job">

                                <legend>
                                    <BriefcaseBusiness size={25} />
                                    직무 선택
                                </legend>

                                <div className="interview-setup-job-grid">

                                    {categories.map(item => {
                                        const Icon = item.icon;
                                        const selected = String(item.id) === categoryId;

                                        return (
                                            <button
                                                key={item.id}
                                                type="button"
                                                className={'interview-setup-option' + (selected ? ' is-selected' : '')}
                                                aria-pressed={selected}
                                                onClick={() => handleCategoryChange(item.id)}
                                            >
                                                <Icon size={26} />

                                                <span>{item.name}</span>

                                                {selected && (
                                                    <span className="interview-setup-check">
                                                        <Check size={14} />
                                                    </span>
                                                )}
                                            </button>
                                        );
                                    })}

                                </div>
                            </fieldset>

                            {/* 소분류 선택 */}
                            <div className="interview-setup-row">

                                <label htmlFor="interview-subcategory">
                                    <Layers size={25} />
                                    세부 분야
                                </label>

                                <div className="interview-setup-select">

                                    <select
                                        id="interview-subcategory"
                                        value={selectedCategory ? subcategoryId : ''}
                                        disabled={!selectedCategory}
                                        onChange={e => setSubcategoryId(e.target.value)}
                                    >
                                        {selectedCategory ? (
                                            <option value={ALL_SUBCATEGORIES}>전체 (모든 세부 분야)</option>
                                        ) : (
                                            <option value="">직무를 먼저 선택하세요</option>
                                        )}

                                        {subcategories.map(item => (
                                            <option key={item.id} value={String(item.id)}>
                                                {item.name}
                                            </option>
                                        ))}
                                    </select>

                                    <ChevronDown size={19} aria-hidden="true" />

                                </div>
                            </div>

                            {/* 난이도 선택 */}
                            <div className="interview-setup-row" role="group" aria-label="난이도 선택">

                                <span className="interview-setup-row-label">
                                    <ChartNoAxesColumn size={25} />
                                    난이도
                                </span>

                                <div className="interview-setup-difficulties">

                                    {difficulties.map(item => {
                                        const selected = item.value === difficulty;
                                        const count = countOf(scope, item.value);

                                        return (
                                            <button
                                                key={item.value}
                                                type="button"
                                                className={'interview-setup-option' + (selected ? ' is-selected' : '')}
                                                aria-pressed={selected}
                                                disabled={Boolean(scope) && count === 0}
                                                title={scope && count === 0 ? '이 분야에는 아직 출제할 질문이 없습니다.' : undefined}
                                                onClick={() => setDifficulty(item.value)}
                                            >

                                                <span className="interview-setup-bars" aria-hidden="true">
                                                    {[1, 2, 3].map(bar => (
                                                        <i key={bar} className={bar <= item.level ? 'filled' : ''} />
                                                    ))}
                                                </span>

                                                <span>{item.label}</span>

                                                {scope?.questionCounts && (
                                                    <span className="interview-setup-count">{count}문항</span>
                                                )}

                                                {selected && (
                                                    <span className="interview-setup-check">
                                                        <Check size={14} />
                                                    </span>
                                                )}

                                            </button>
                                        );
                                    })}

                                </div>
                            </div>

                            {/* 질문 수 선택 */}
                            <div className="interview-setup-row">

                                <label htmlFor="interview-question-count">
                                    <ListOrdered size={25} />
                                    질문 수
                                </label>

                                <div className="interview-setup-select">
                                    <select
                                        id="interview-question-count"
                                        value={maxCount > 0 ? effectiveCount : ''}
                                        disabled={maxCount === 0}
                                        onChange={e => setQuestionCount(Number(e.target.value))}
                                    >
                                        {maxCount === 0 ? (
                                            <option value="">
                                                {scope && selectedDifficulty
                                                    ? '출제할 질문이 없습니다'
                                                    : '분야와 난이도를 먼저 선택하세요'}
                                            </option>
                                        ) : (
                                            Array.from({ length: maxCount }, (_, i) => i + 1).map(n => (
                                                <option key={n} value={n}>{n}개 (꼬리 질문 제외)</option>
                                            ))
                                        )}
                                    </select>

                                    <ChevronDown size={19} aria-hidden="true" />
                                </div>
                            </div>

                            {error && (
                                <div className="interview-setup-message is-error" role="alert">
                                    <Info size={18} />
                                    <span>{error}</span>
                                </div>
                            )}

                            {/* 면접 시작 버튼 */}
                            <button className="interview-setup-start" type="submit" disabled={!canStart}>
                                <Play size={23} fill="currentColor" />
                                {starting ? '면접을 준비하는 중...' : 'AI 면접 시작하기'}
                            </button>

                        </>
                    )}

                </form>

            </main>
        </>
    );
}

export default InterviewSetup;
