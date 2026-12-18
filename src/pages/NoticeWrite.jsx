import { useState } from 'react';
import { Navigate, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Megaphone } from 'lucide-react';

import Header from '../components/Header';
import { useAuth } from '../hooks/useAuth';

import {
    getNotice,
    createNotice,
    updateNotice
} from '../services/noticeData';

import '../styles/Notice.css';
import '../styles/NoticeWrite.css';

function NoticeWriteForm({ id, existingNotice }) {
    const navigate = useNavigate();
    const isEdit = Boolean(id);

    const [title, setTitle] = useState(
        existingNotice?.title ?? ''
    );

    const [content, setContent] = useState(
        existingNotice?.content ?? ''
    );

    const [isPinned, setIsPinned] = useState(
        existingNotice?.isPinned ?? false
    );

    // 공지사항 등록 및 수정
    function handleSubmit(e) {
        e.preventDefault();

        if (!title.trim() || !content.trim()) {
            alert('제목과 내용을 입력해주세요.');
            return;
        }

        const data = {
            title: title.trim(),
            content: content.trim(),
            isPinned
        };

        // TODO: 백엔드 공지사항 API 연동
        if (isEdit) {
            updateNotice(id, data);
            navigate(`/notice/${id}`);
        } else {
            const created = createNotice(data);
            navigate(`/notice/${created.id}`);
        }
    }

    function handleCancel() {
        navigate(isEdit ? `/notice/${id}` : '/notice');
    }

    return (
        <>
            <Header />

            <main className="notice notice-write-page">

                <button
                    className="notice-editor-back"
                    type="button"
                    onClick={() => navigate('/notice')}
                >
                    <ArrowLeft size={20} />
                    공지사항 목록
                </button>

                <div className="notice-heading">
                    <h1 className="notice-title">
                        <Megaphone className="notice-title-icon" />

                        {isEdit
                            ? '공지사항 수정'
                            : '공지사항 작성'}
                    </h1>

                    <p className="notice-description">
                        {isEdit
                            ? '공지사항의 내용을 수정하세요.'
                            : '서비스 소식과 안내 사항을 등록하세요.'}
                    </p>
                </div>

                <form
                    className="notice-editor-form"
                    onSubmit={handleSubmit}
                >
                    <div className="notice-editor-field">
                        <label htmlFor="notice-editor-title">
                            제목
                        </label>

                        <input
                            id="notice-editor-title"
                            type="text"
                            placeholder="공지사항 제목을 입력하세요."
                            value={title}
                            onChange={e => setTitle(e.target.value)}
                            required
                        />
                    </div>

                    <div className="notice-editor-field">
                        <label htmlFor="notice-editor-content">
                            내용
                        </label>

                        <textarea
                            id="notice-editor-content"
                            placeholder="공지사항 내용을 입력하세요."
                            value={content}
                            onChange={e => setContent(e.target.value)}
                            required
                        />
                    </div>

                    <div className="notice-editor-options">
                        <label className="notice-editor-pin">
                            <input
                                type="checkbox"
                                checked={isPinned}
                                onChange={e => setIsPinned(e.target.checked)}
                            />

                            중요 공지로 상단에 고정
                        </label>
                    </div>

                    <p className="notice-editor-preview">
                        현재 테스트용 데이터로 동작하며 서버에 저장되지 않습니다.
                    </p>

                    <div className="notice-editor-actions">
                        <button
                            type="button"
                            className="notice-editor-cancel"
                            onClick={handleCancel}
                        >
                            취소
                        </button>

                        <button
                            type="submit"
                            className="notice-editor-submit"
                        >
                            {isEdit ? '수정하기' : '등록하기'}
                        </button>
                    </div>
                </form>
            </main>
        </>
    );
}

function NoticeWrite() {
    const { user, status } = useAuth();
    const { id } = useParams();

    if (status === 'loading') {
        return (
            <main className="notice">
                사용자 정보를 확인하고 있습니다.
            </main>
        );
    }

    if (status === 'guest') {
        return <Navigate to="/login" replace />;
    }

    // 관리자 이외의 사용자가 URL로 직접 접근하는 경우
    if (
        status !== 'authenticated' ||
        user?.role !== 'ADMIN'
    ) {
        return <Navigate to="/notice" replace />;
    }

    const existingNotice = id ? getNotice(id) : null;

    if (id && !existingNotice) {
        return <Navigate to="/notice" replace />;
    }

    return (
        <NoticeWriteForm
            key={id ?? 'write'}
            id={id}
            existingNotice={existingNotice}
        />
    );
}

export default NoticeWrite;