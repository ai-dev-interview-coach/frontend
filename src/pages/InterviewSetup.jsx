import { useEffect, useState } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import {
    Mic, BriefcaseBusiness, CodeXml, Server, ChartNoAxesColumn,
    ShieldCheck, Cloud, Smartphone, Layers, Check, Play,
    ChevronDown, Info,
} from 'lucide-react';
import Header from '../components/Header';
import { useAuth } from '../hooks/useAuth';
import { getCategories } from '../services/interviewApi';
import '../styles/InterviewSetup.css';

// 임시 디자인 확인용
// 화면 확인이 끝나면 false로 변경
const PREVIEW_WITHOUT_LOGIN = true;

// 기획서 기준 대분류 6개 / 소분류 28개
const CATEGORY_PREVIEW = [
    {
        name: '프론트엔드',
        icon: CodeXml,
        children: ['HTML/CSS', 'JavaScript', 'React', 'HTTP', '브라우저']
    },
    {
        name: '백엔드',
        icon: Server,
        children: ['Java', 'Spring Boot', 'REST API', 'JPA', 'SQL']
    },
    {
        name: '데이터·AI',
        icon: ChartNoAxesColumn,
        children: ['Python', 'SQL', '통계', '머신러닝', '데이터 처리']
    },
    {
        name: '정보보안',
        icon: ShieldCheck,
        children: ['네트워크', '암호화', '인증·인가', '웹 보안']
    },
    {
        name: '클라우드·DevOps',
        icon: Cloud,
        children: ['Linux', 'Docker', 'CI/CD', 'AWS', 'Kubernetes']
    },
    {
        name: '앱 개발',
        icon: Smartphone,
        children: ['Android', 'Kotlin', 'Swift', '앱 생명주기']
    },
];

const difficulties = [
    { value: 'beginner', label: '초급', level: 1 },
    { value: 'intermediate', label: '중급', level: 2 },
    { value: 'advanced', label: '고급', level: 3 },
];

// 서버 카테고리 응답 데이터 변환
function normalizeCategories(data) {
    const list = Array.isArray(data)
        ? data
        : data?.categories ?? data?.content;

    if (!Array.isArray(list)) {
        throw new Error('카테고리 응답 형식을 확인해주세요.');
    }

    const normalizeName = name =>
        String(name ?? '')
            .replace(/[\s·/ㆍ-]/g, '')
            .toLowerCase();

    const names = new Map(
        CATEGORY_PREVIEW.map(item => [
            normalizeName(item.name),
            item
        ])
    );

    const normalized = list.map(item => {
        const name = item.name ?? item.categoryName;
        const known = names.get(normalizeName(name));

        const children =
            item.children ??
            item.subCategories ??
            item.childCategories ??
            [];

        return {
            id: item.id ?? item.categoryId,
            name,
            icon: known?.icon ?? BriefcaseBusiness,

            children: Array.isArray(children)
                ? children.map(child => ({
                    id: child.id ?? child.categoryId,
                    name: child.name ?? child.categoryName,
                })).filter(child => child.id != null && child.name)
                : [],
        };
    }).filter(item =>
        item.id != null &&
        item.name &&
        item.children.length > 0
    );

    if (!normalized.length) {
        throw new Error('등록된 면접 분야를 확인해주세요.');
    }

    return normalized;
}

// 화면 확인용 카테고리 생성
function createPreviewCategories() {
    return CATEGORY_PREVIEW.map((category, i) => ({
        ...category,
        id: 'preview-' + i,

        children: category.children.map((name, j) => ({
            id: 'preview-' + i + '-' + j,
            name,
        })),
    }));
}

function InterviewSetup() {
    const navigate = useNavigate();
    const location = useLocation();
    const { status } = useAuth();

    const [categories, setCategories] = useState([]);
    const [categoryId, setCategoryId] = useState('');
    const [subcategoryId, setSubcategoryId] = useState('');
    const [difficulty, setDifficulty] = useState('');
    const [loading, setLoading] = useState(true);
    const [preview, setPreview] = useState(false);
    const [error, setError] = useState('');
    const [retryCount, setRetryCount] = useState(0);

    // 서버 카테고리 조회
    useEffect(() => {

        if (status === 'loading') return;

        if (
            !PREVIEW_WITHOUT_LOGIN &&
            status !== 'authenticated'
        ) return;

        let active = true;

        const request = status === 'authenticated'
            ? getCategories().then(data => ({
                categories: normalizeCategories(data),
                preview: false,
            }))
            : Promise.resolve({
                categories: createPreviewCategories(),
                preview: true,
            });

        request
            .then(result => {
                if (!active) return;

                setCategories(result.categories);
                setPreview(result.preview);
                setError('');
            })
            .catch(err => {
                if (!active) return;

                setCategories(createPreviewCategories());
                setPreview(true);

                setError(
                    err.message ||
                    '카테고리를 불러오지 못했습니다.'
                );
            })
            .finally(() => {
                if (active) setLoading(false);
            });

        return () => {
            active = false;
        };

    }, [status, retryCount]);

    // 선택한 대분류
    const selectedCategory = categories.find(
        item => String(item.id) === categoryId
    );

    // 선택한 대분류의 소분류
    const subcategories = selectedCategory?.children ?? [];

    const selectedSubcategory = subcategories.find(
        item => String(item.id) === subcategoryId
    );

    // 선택한 난이도
    const selectedDifficulty = difficulties.find(
        item => item.value === difficulty
    );

    // 면접 시작 가능 여부 확인
    const canStart = Boolean(
        selectedCategory &&
        selectedSubcategory &&
        selectedDifficulty &&
        !loading
    );

    // 대분류 변경 시 소분류 초기화
    function handleCategoryChange(id) {
        setCategoryId(String(id));
        setSubcategoryId('');
    }

    // 카테고리 다시 조회
    function handleRetry() {
        setLoading(true);
        setCategoryId('');
        setSubcategoryId('');
        setRetryCount(count => count + 1);
    }

    // 면접 설정값을 다음 페이지에 전달
    function handleStart(e) {
        e.preventDefault();

        if (!canStart) return;

        navigate('/interview/progress', {
            state: {
                settings: {
                    parentCategoryId: preview
                        ? null
                        : selectedCategory.id,

                    categoryId: preview
                        ? null
                        : selectedSubcategory.id,

                    categoryName: selectedCategory.name,
                    subcategoryName: selectedSubcategory.name,
                    difficulty: selectedDifficulty.value,
                    difficultyLabel: selectedDifficulty.label,
                    preview,
                },
            },
        });
    }

    // 로그인 확인
    if (!PREVIEW_WITHOUT_LOGIN && status === 'guest') {
        return (
            <Navigate
                to="/login"
                state={{ from: location }}
                replace
            />
        );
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
                <div
                    className="interview-setup-steps"
                    aria-label="면접 진행 단계"
                >
                    {['면접 설정', '면접 진행', '결과 확인'].map(
                        (step, i) => (
                            <div
                                key={step}
                                className={
                                    'interview-setup-step' +
                                    (i === 0 ? ' is-current' : '')
                                }
                                aria-current={
                                    i === 0 ? 'step' : undefined
                                }
                            >
                                <span>{i + 1}</span>
                                <p>{step}</p>
                            </div>
                        )
                    )}
                </div>

                {/* 면접 설정 카드 */}
                <form
                    className="interview-setup-card"
                    onSubmit={handleStart}
                >

                    {status === 'loading' || loading ? (

                        <p
                            className="interview-setup-status"
                            role="status"
                        >
                            면접 분야를 불러오는 중입니다...
                        </p>

                    ) : (
                        <>

                            {/* 서버 연결 오류 안내 */}
                            {preview && error && (
                                <div
                                    className="interview-setup-message"
                                    role="status"
                                >
                                    <Info size={18} />

                                    <span>
                                        서버 카테고리 조회 실패: {error}
                                        화면 확인용 데이터입니다.
                                    </span>

                                    <button
                                        type="button"
                                        onClick={handleRetry}
                                    >
                                        다시 시도
                                    </button>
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

                                        const selected =
                                            String(item.id) === categoryId;

                                        return (
                                            <button
                                                key={item.id}
                                                type="button"
                                                className={
                                                    'interview-setup-option' +
                                                    (selected
                                                        ? ' is-selected'
                                                        : '')
                                                }
                                                aria-pressed={selected}
                                                onClick={() =>
                                                    handleCategoryChange(item.id)
                                                }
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
                                        value={subcategoryId}
                                        disabled={!selectedCategory}
                                        onChange={e =>
                                            setSubcategoryId(e.target.value)
                                        }
                                    >
                                        <option value="">
                                            {selectedCategory
                                                ? '세부 분야를 선택하세요'
                                                : '직무를 먼저 선택하세요'}
                                        </option>

                                        {subcategories.map(item => (
                                            <option
                                                key={item.id}
                                                value={String(item.id)}
                                            >
                                                {item.name}
                                            </option>
                                        ))}
                                    </select>

                                    <ChevronDown
                                        size={19}
                                        aria-hidden="true"
                                    />

                                </div>
                            </div>

                            {/* 난이도 선택 */}
                            <div
                                className="interview-setup-row"
                                role="group"
                                aria-label="난이도 선택"
                            >

                                <span className="interview-setup-row-label">
                                    <ChartNoAxesColumn size={25} />
                                    난이도
                                </span>

                                <div className="interview-setup-difficulties">

                                    {difficulties.map(item => {

                                        const selected =
                                            item.value === difficulty;

                                        return (
                                            <button
                                                key={item.value}
                                                type="button"
                                                className={
                                                    'interview-setup-option' +
                                                    (selected
                                                        ? ' is-selected'
                                                        : '')
                                                }
                                                aria-pressed={selected}
                                                onClick={() =>
                                                    setDifficulty(item.value)
                                                }
                                            >

                                                <span
                                                    className="interview-setup-bars"
                                                    aria-hidden="true"
                                                >
                                                    {[1, 2, 3].map(bar => (
                                                        <i
                                                            key={bar}
                                                            className={
                                                                bar <= item.level
                                                                    ? 'filled'
                                                                    : ''
                                                            }
                                                        />
                                                    ))}
                                                </span>

                                                <span>{item.label}</span>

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

                            {/* 면접 시작 버튼 */}
                            <button
                                className="interview-setup-start"
                                type="submit"
                                disabled={!canStart}
                            >
                                <Play
                                    size={23}
                                    fill="currentColor"
                                />
                                AI 면접 시작하기
                            </button>

                        </>
                    )}

                </form>

            </main>
        </>
    );
}

export default InterviewSetup;