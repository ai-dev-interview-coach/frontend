import { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Search } from 'lucide-react';
import Pagination from '../../components/Pagination';
import { useAsyncData } from '../../hooks/useAsyncData';
import { getAdminMembers } from '../../services/adminApi';
import {
    MEMBER_STATUS_LABELS, PROVIDER_LABELS, ROLE_LABELS, formatDateTime,
} from '../../utils/labels';
import Nickname from '../../components/Nickname';

const PAGE_SIZE = 20;

// 회원 목록. 검색 조건은 주소(쿼리 스트링)에 두어 상세에서 돌아와도 유지된다
function AdminMembers() {
    const navigate = useNavigate();
    const [params, setParams] = useSearchParams();
    const keyword = params.get('keyword') ?? '';
    const status = params.get('status') ?? '';
    const role = params.get('role') ?? '';
    const page = Number(params.get('page') ?? 0);

    const [keywordInput, setKeywordInput] = useState(keyword);

    const { data, error, loading } = useAsyncData(
        () => getAdminMembers({ keyword, status, role, page, size: PAGE_SIZE }),
        params.toString(),
    );

    function updateParams(next) {
        const merged = { keyword, status, role, page: 0, ...next };
        const query = new URLSearchParams();
        Object.entries(merged).forEach(([key, value]) => {
            if (value !== '' && value !== 0) query.set(key, value);
        });
        setParams(query);
    }

    function handleSearch(event) {
        event.preventDefault();
        updateParams({ keyword: keywordInput.trim() });
    }

    const members = data?.content ?? [];

    return (
        <section className="admin-card">
            <div className="admin-card-header">
                <h2>회원 목록</h2>
                {data && <span className="admin-muted">총 {data.totalElements}명</span>}
            </div>

            <form className="admin-filters" onSubmit={handleSearch}>
                <div className="admin-search">
                    <Search size={18} aria-hidden="true" />
                    <input
                        type="search"
                        placeholder="이메일 또는 닉네임"
                        value={keywordInput}
                        onChange={(e) => setKeywordInput(e.target.value)}
                        aria-label="이메일 또는 닉네임 검색"
                    />
                </div>
                <select value={status} onChange={(e) => updateParams({ status: e.target.value })} aria-label="회원 상태">
                    <option value="">전체 상태</option>
                    {Object.entries(MEMBER_STATUS_LABELS).map(([value, label]) => (
                        <option key={value} value={value}>{label}</option>
                    ))}
                </select>
                <select value={role} onChange={(e) => updateParams({ role: e.target.value })} aria-label="역할">
                    <option value="">전체 역할</option>
                    {Object.entries(ROLE_LABELS).map(([value, label]) => (
                        <option key={value} value={value}>{label}</option>
                    ))}
                </select>
                <button type="submit" className="admin-btn admin-btn-primary">검색</button>
            </form>

            {error && <p className="admin-message is-error" role="alert">{error}</p>}

            <div className="admin-table-wrap" aria-busy={loading}>
                <table className="admin-table">
                    <thead>
                        <tr>
                            <th>ID</th>
                            <th>닉네임</th>
                            <th>이메일</th>
                            <th>가입 방식</th>
                            <th>역할</th>
                            <th>상태</th>
                            <th>가입일</th>
                        </tr>
                    </thead>
                    <tbody>
                        {members.map((member) => (
                            <tr
                                key={member.id}
                                className="is-clickable"
                                tabIndex={0}
                                onClick={() => navigate('/admin/members/' + member.id)}
                                onKeyDown={(e) => e.key === 'Enter' && navigate('/admin/members/' + member.id)}
                            >
                                <td>{member.id}</td>
                                <td><Nickname name={member.nickname} tag={member.nicknameTag} /></td>
                                <td>{member.email ?? '-'}</td>
                                <td>{PROVIDER_LABELS[member.provider] ?? '이메일'}</td>
                                <td>
                                    <span className={'admin-badge ' + (member.role === 'ADMIN' ? 'is-accent' : '')}>
                                        {ROLE_LABELS[member.role]}
                                    </span>
                                </td>
                                <td>
                                    <span className={'admin-badge is-' + member.status.toLowerCase()}>
                                        {MEMBER_STATUS_LABELS[member.status]}
                                    </span>
                                </td>
                                <td>{formatDateTime(member.createdAt)}</td>
                            </tr>
                        ))}
                    </tbody>
                </table>
                {!loading && members.length === 0 && !error && (
                    <p className="admin-empty">조건에 맞는 회원이 없습니다.</p>
                )}
                {loading && !data && <p className="admin-empty">불러오는 중...</p>}
            </div>

            <Pagination page={page} totalPages={data?.totalPages} onChange={(next) => updateParams({ page: next })} />
        </section>
    );
}

export default AdminMembers;
