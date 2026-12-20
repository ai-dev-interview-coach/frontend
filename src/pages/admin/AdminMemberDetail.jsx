import { Link, useParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { useAsyncData } from '../../hooks/useAsyncData';
import { getAdminMember } from '../../services/adminApi';
import {
    MEMBER_STATUS_LABELS, PROVIDER_LABELS, ROLE_LABELS, SESSION_STATUS_LABELS,
    SUBMISSION_STATUS_LABELS, formatDateTime,
} from '../../utils/labels';
import Nickname from '../../components/Nickname';

function AdminMemberDetail() {
    const { memberId } = useParams();
    const { data: member, error, loading } = useAsyncData(() => getAdminMember(memberId), memberId);

    return (
        <>
            <Link to="/admin/members" className="admin-back">
                <ArrowLeft size={16} aria-hidden="true" /> 회원 목록
            </Link>

            {error && <p className="admin-message is-error" role="alert">{error}</p>}
            {loading && !member && <p className="admin-status">불러오는 중...</p>}

            {member && (
                <div className="admin-grid">
                    <section className="admin-card">
                        <div className="admin-card-header">
                            <h2><Nickname name={member.nickname} tag={member.nicknameTag} /></h2>
                            <span className={'admin-badge is-' + member.status.toLowerCase()}>
                                {MEMBER_STATUS_LABELS[member.status]}
                            </span>
                        </div>
                        <dl className="admin-dl">
                            <dt>회원 ID</dt><dd>{member.id}</dd>
                            <dt>이메일</dt><dd>{member.email ?? '-'}</dd>
                            <dt>역할</dt><dd>{ROLE_LABELS[member.role]}</dd>
                            <dt>가입 방식</dt><dd>{PROVIDER_LABELS[member.provider] ?? '이메일'}</dd>
                            <dt>이메일 인증</dt><dd>{formatDateTime(member.emailVerifiedAt)}</dd>
                            <dt>닉네임 설정</dt><dd>{member.nicknameOnboarded ? '완료' : '임시 닉네임'}</dd>
                            <dt>닉네임 변경</dt><dd>{formatDateTime(member.nicknameChangedAt)}</dd>
                            <dt>가입일</dt><dd>{formatDateTime(member.createdAt)}</dd>
                            {member.withdrawnAt && (<><dt>탈퇴일</dt><dd>{formatDateTime(member.withdrawnAt)}</dd></>)}
                            {member.suspensionReason && (<><dt>정지 사유</dt><dd>{member.suspensionReason}</dd></>)}
                        </dl>
                    </section>

                    <section className="admin-card">
                        <div className="admin-card-header"><h2>면접 이용 현황</h2></div>
                        <div className="admin-stats">
                            <div><span>전체 면접</span><strong>{member.interviews.total}</strong></div>
                            <div>
                                <span>평균 점수 (완료)</span>
                                <strong>{member.interviews.averageScore ?? '-'}</strong>
                            </div>
                        </div>
                        <dl className="admin-dl">
                            {Object.entries(SESSION_STATUS_LABELS).map(([value, label]) => (
                                <FragmentRow key={value} label={label} value={(member.interviews.byStatus?.[value] ?? 0) + '회'} />
                            ))}
                            <dt>마지막 면접</dt><dd>{formatDateTime(member.interviews.lastInterviewAt)}</dd>
                        </dl>
                    </section>

                    <section className="admin-card">
                        <div className="admin-card-header"><h2>질문 건의</h2></div>
                        <dl className="admin-dl">
                            {Object.entries(SUBMISSION_STATUS_LABELS).map(([value, label]) => (
                                <FragmentRow key={value} label={label} value={(member.questionSubmissions?.[value] ?? 0) + '건'} />
                            ))}
                        </dl>
                    </section>
                </div>
            )}
        </>
    );
}

function FragmentRow({ label, value }) {
    return (
        <>
            <dt>{label}</dt>
            <dd>{value}</dd>
        </>
    );
}

export default AdminMemberDetail;
