import { useNavigate, useSearchParams } from 'react-router-dom';
import Pagination from '../../components/Pagination';
import { useAsyncData } from '../../hooks/useAsyncData';
import { getAdminSubmissions } from '../../services/adminApi';
import { DIFFICULTY_LABELS, SUBMISSION_STATUS_LABELS, formatDateTime } from '../../utils/labels';
import Nickname from '../../components/Nickname';

const PAGE_SIZE = 20;

// 상태 탭. 기본은 검토할 건의(PENDING), 'ALL' 은 전체
const STATUS_TABS = [
    { value: 'PENDING', label: '검토 중' },
    { value: 'APPROVED', label: '반영됨' },
    { value: 'REJECTED', label: '반려됨' },
    { value: 'CANCELED', label: '취소됨' },
    { value: 'ALL', label: '전체' },
];

function AdminSubmissions() {
    const navigate = useNavigate();
    const [params, setParams] = useSearchParams();
    const tab = params.get('status') ?? 'PENDING';
    const page = Number(params.get('page') ?? 0);

    const { data, error, loading } = useAsyncData(
        () => getAdminSubmissions({ status: tab === 'ALL' ? undefined : tab, page, size: PAGE_SIZE }),
        tab + ':' + page,
    );

    function changeTab(value) {
        setParams(value === 'PENDING' ? {} : { status: value });
    }

    function changePage(next) {
        const query = new URLSearchParams(params);
        query.set('page', next);
        setParams(query);
    }

    const submissions = data?.content ?? [];

    return (
        <section className="admin-card">
            <div className="admin-card-header">
                <h2>질문 건의</h2>
                {data && <span className="admin-muted">{data.totalElements}건</span>}
            </div>

            <div className="admin-segment" role="tablist" aria-label="건의 상태">
                {STATUS_TABS.map(({ value, label }) => (
                    <button
                        key={value}
                        type="button"
                        role="tab"
                        aria-selected={tab === value}
                        className={tab === value ? 'is-active' : ''}
                        onClick={() => changeTab(value)}
                    >
                        {label}
                    </button>
                ))}
            </div>

            {error && <p className="admin-message is-error" role="alert">{error}</p>}

            <ul className="admin-list" aria-busy={loading}>
                {submissions.map((item) => (
                    <li key={item.id}>
                        <button
                            type="button"
                            className="admin-list-item"
                            onClick={() => navigate('/admin/submissions/' + item.id)}
                        >
                            <div className="admin-list-main">
                                <span className={'admin-badge is-' + item.status.toLowerCase()}>
                                    {SUBMISSION_STATUS_LABELS[item.status]}
                                </span>
                                <p className="admin-list-title">{item.content}</p>
                            </div>
                            <div className="admin-list-meta">
                                <span>{item.categoryName}</span>
                                <span>{DIFFICULTY_LABELS[item.difficulty]}</span>
                                <span><Nickname name={item.submitterNickname} tag={item.submitterNicknameTag} /></span>
                                <span>{formatDateTime(item.createdAt)}</span>
                            </div>
                        </button>
                    </li>
                ))}
            </ul>
            {!loading && submissions.length === 0 && !error && (
                <p className="admin-empty">해당하는 건의가 없습니다.</p>
            )}
            {loading && !data && <p className="admin-empty">불러오는 중...</p>}

            <Pagination page={page} totalPages={data?.totalPages} onChange={changePage} />
        </section>
    );
}

export default AdminSubmissions;
