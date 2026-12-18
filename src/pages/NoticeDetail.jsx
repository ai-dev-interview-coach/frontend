import { useNavigate, useParams } from 'react-router-dom';

import {
    ArrowLeft,
    Megaphone,
    Eye,
    Pencil,
    Trash2
} from 'lucide-react';

import Header from '../components/Header';
import { useAuth } from '../hooks/useAuth';

import {
    getNotice,
    deleteNotice
} from '../services/noticeData';

import '../styles/Notice.css';
import '../styles/NoticeDetail.css';

function NoticeDetail() {
    const navigate = useNavigate();
    const { id } = useParams();
    const { user, status } = useAuth();

    const notice = getNotice(id);

    const isAdmin =
        status === 'authenticated' &&
        user?.role === 'ADMIN';

    // 공지사항 삭제
    function handleDelete() {
        if (!isAdmin) return;

        const confirmed = window.confirm(
            '공지사항을 삭제하시겠습니까?'
        );

        if (!confirmed) return;

        // TODO: 백엔드 삭제 API 연동
        deleteNotice(id);

        navigate('/notice', { replace: true });
    }

    return (
        <>
            <Header />

            <main className="notice notice-detail-page">

                <button
                    type="button"
                    className="notice-detail-back"
                    onClick={() => navigate('/notice')}
                >
                    <ArrowLeft size={20} />
                    공지사항 목록
                </button>

                <div className="notice-heading">
                    <h1 className="notice-title">
                        <Megaphone className="notice-title-icon" />
                        공지사항
                    </h1>
                </div>

                {!notice ? (
                    <div className="notice-detail-card">
                        존재하지 않는 공지사항입니다.
                    </div>
                ) : (
                    <article className="notice-detail-card">

                        <div className="notice-detail-heading">

                            <div className="notice-detail-title">
                                {notice.isPinned && (
                                    <span className="notice-pinned">
                                        공지
                                    </span>
                                )}

                                <h2>{notice.title}</h2>
                            </div>

                            {isAdmin && (
                                <div className="notice-detail-actions">

                                    <button
                                        type="button"
                                        className="notice-detail-edit"
                                        onClick={() =>
                                            navigate(`/notice/${id}/edit`)
                                        }
                                    >
                                        <Pencil size={17} />
                                        수정
                                    </button>

                                    <button
                                        type="button"
                                        className="notice-detail-delete"
                                        onClick={handleDelete}
                                    >
                                        <Trash2 size={17} />
                                        삭제
                                    </button>

                                </div>
                            )}
                        </div>

                        <div className="notice-detail-meta">
                            <span>관리자</span>

                            <span className="notice-detail-divider" />

                            <time>{notice.date}</time>

                            <span className="notice-detail-divider" />

                            <span className="notice-detail-views">
                                <Eye size={18} />
                                {notice.views}
                            </span>
                        </div>

                        <div className="notice-detail-content">
                            {notice.content}
                        </div>

                    </article>
                )}

                <div className="notice-detail-bottom">
                    <button
                        type="button"
                        onClick={() => navigate('/notice')}
                    >
                        목록으로
                    </button>
                </div>
            </main>
        </>
    );
}

export default NoticeDetail;