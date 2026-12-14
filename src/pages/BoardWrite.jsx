
import { useContext, useRef, useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';

import {
    ArrowLeft,
    MessageCircle,
    Pencil,
    ImagePlus,
    Save,
    Send,
    Bold,
    Italic,
    Strikethrough,
    List,
    Code,
    X
} from 'lucide-react';

import Header from '../components/Header';
import { AuthContext } from '../contexts/AuthContext';
import '../styles/Board.css';
import '../styles/BoardWrite.css';

// ========================================
// 1. 카테고리 데이터
// ========================================

const categories = [
    { name: '정보용' },
    { name: '소통용' },
    { name: '건의용' }
];

function BoardWrite() {

    // ========================================
    // 2. 로그인 정보 및 상태 관리
    // ========================================

    const navigate = useNavigate();
    const { user, status, isAuthenticated } = useContext(AuthContext);

    const [category, setCategory] = useState('정보용');
    const [title, setTitle] = useState('');
    const [content, setContent] = useState('');
    const [images, setImages] = useState([]);

    const editorRef = useRef(null);
    const fileInputRef = useRef(null);

    const draftKey = `intermate-draft-${user?.id}`;
    const postKey = 'intermate-demo-posts';

    // ========================================
    // 3. 본문 편집 기능 (Markdown)
    // ========================================

    function formatText(before, after = '') {

        const editor = editorRef.current;

        if (!editor) return;

        const start = editor.selectionStart;
        const end = editor.selectionEnd;

        const selectedText = content.slice(start, end);

        const newContent =
            content.slice(0, start) +
            before +
            selectedText +
            after +
            content.slice(end);

        setContent(newContent);

        requestAnimationFrame(() => {
            editor.focus();
            editor.setSelectionRange(
                start + before.length,
                end + before.length
            );
        });
    }

    // ========================================
    // 4. 이미지 첨부 및 삭제
    // ========================================

    async function handleImageUpload(event) {

        const files = Array.from(event.target.files || []);
        event.target.value = '';

        if (images.length + files.length > 5) {
            alert('이미지는 최대 5개까지 첨부할 수 있습니다.');
            return;
        }

        const allowedTypes = [
            'image/jpeg',
            'image/png',
            'image/gif'
        ];

        const invalidFile = files.some(file =>
            !allowedTypes.includes(file.type) ||
            file.size > 10 * 1024 * 1024
        );

        if (invalidFile) {
            alert('JPG, PNG, GIF 형식의 10MB 이하 이미지만 가능합니다.');
            return;
        }

        try {
            const newImages = await Promise.all(
                files.map(file => new Promise((resolve, reject) => {

                    const reader = new FileReader();

                    reader.onload = () => {
                        resolve({
                            id: crypto.randomUUID(),
                            name: file.name,
                            url: reader.result
                        });
                    };

                    reader.onerror = reject;
                    reader.readAsDataURL(file);
                }))
            );

            setImages(previous =>
                [...previous, ...newImages].slice(0, 5)
            );

        } catch {
            alert('이미지를 불러오지 못했습니다.');
        }
    }

    function removeImage(id) {
        setImages(previous =>
            previous.filter(image => image.id !== id)
        );
    }

    // ========================================
    // 5. 임시저장 및 불러오기
    // ========================================

    function saveDraft() {

        try {
            localStorage.setItem(
                draftKey,
                JSON.stringify({
                    category,
                    title,
                    content
                })
            );

            alert('텍스트가 임시저장되었습니다.');

        } catch {
            alert('임시저장에 실패했습니다.');
        }
    }

    function loadDraft() {

        try {
            const savedData = localStorage.getItem(draftKey);

            if (!savedData) {
                alert('임시저장된 글이 없습니다.');
                return;
            }

            const draft = JSON.parse(savedData);

            setCategory(draft.category);
            setTitle(draft.title);
            setContent(draft.content);

        } catch {
            alert('임시저장된 글을 불러오지 못했습니다.');
        }
    }

    // ========================================
    // 6. 게시글 등록 (프론트엔드 테스트)
    // 추후 백엔드 API로 교체할 영역
    // ========================================

    function handleSubmit(event) {

        event.preventDefault();

        if (!isAuthenticated) {
            navigate('/login');
            return;
        }

        if (!title.trim()) {
            alert('제목을 입력해주세요.');
            return;
        }

        if (!content.trim()) {
            alert('본문을 입력해주세요.');
            return;
        }

        const newPost = {
            id: crypto.randomUUID(),
            category,
            title: title.trim(),
            content: content.trim(),
            authorId: user.id,
            author: user.nickname || '사용자',
            date: new Date().toISOString(),
            tags: [],
            likes: 0,
            comments: 0
        };

        if (
            images.length > 0 &&
            !window.confirm(
                '현재 이미지 업로드 API가 연결되지 않았습니다. 텍스트만 등록하시겠습니까?'
            )
        ) {
            return;
        }

        try {

            const savedPosts = JSON.parse(
                localStorage.getItem(postKey) || '[]'
            );

            localStorage.setItem(
                postKey,
                JSON.stringify([newPost, ...savedPosts])
            );

        } catch {
            alert('게시글을 저장하지 못했습니다.');
            return;
        }

        localStorage.removeItem(draftKey);

        alert('테스트 게시글이 등록되었습니다.');
        navigate(`/board?category=${encodeURIComponent(category)}`);
    }

    // ========================================
    // 7. 로그인 여부 확인
    // ========================================

    if (status === 'loading') {
        return <p>로그인 정보를 확인하고 있습니다.</p>;
    }

    if (!isAuthenticated) {
        return <Navigate to="/login" replace />;
    }

    // ========================================
    // 8. 화면 구성
    // ========================================

    return (
        <>
            <Header />

            <main className="board-page bw-page">
                <div className="board-container">

                    {/* 커뮤니티 제목 */}
                    <section className="board-heading">

                        <div className="board-heading-icon">
                            <MessageCircle size={32} />
                        </div>

                        <div>
                            <h1>커뮤니티</h1>
                            <p>함께 성장하는 개발자들의 공간</p>
                        </div>

                    </section>


                    {/* 글 작성 제목 */}
                    <section className="bw-write-heading">

                        <Link to="/board" className="bw-back">
                            <ArrowLeft size={22} />
                        </Link>

                        <div className="bw-heading-icon">
                            <Pencil size={26} />
                        </div>

                        <div>
                            <h2>글 작성하기</h2>
                            <p>유익한 정보나 경험을 자유롭게 공유해보세요.</p>
                        </div>

                    </section>

                    {/* 게시글 작성 폼 */}
                    <form
                        className="bw-form"
                        onSubmit={handleSubmit}
                    >

                        {/* 카테고리 선택 */}
                        <div className="bw-field">

                            <label htmlFor="bw-category">
                                카테고리 <span>*</span>
                            </label>

                            <select
                                id="bw-category"
                                value={category}
                                onChange={e => setCategory(e.target.value)}
                            >
                                {categories.map(item => (
                                    <option
                                        key={item.name}
                                        value={item.name}
                                    >
                                        {item.name}
                                    </option>
                                ))}
                            </select>

                        </div>

                        {/* 제목 입력 */}
                        <div className="bw-field">

                            <label htmlFor="bw-title">
                                제목 <span>*</span>
                            </label>

                            <div className="bw-title-input">

                                <input
                                    id="bw-title"
                                    type="text"
                                    placeholder="제목을 입력해주세요. (최대 100자)"
                                    maxLength={100}
                                    value={title}
                                    onChange={e => setTitle(e.target.value)}
                                    required
                                />

                                <span>
                                    {title.length} / 100
                                </span>

                            </div>

                        </div>

                        {/* 본문 입력 */}
                        <div className="bw-field">

                            <label htmlFor="bw-content">
                                본문 <span>*</span>
                            </label>

                            <div className="bw-editor">

                                {/* 본문 편집 도구 */}
                                <div className="bw-editor-toolbar">

                                    <span>Markdown</span>

                                    <button
                                        type="button"
                                        title="굵게"
                                        onClick={() => formatText('**', '**')}
                                    >
                                        <Bold size={19} />
                                    </button>

                                    <button
                                        type="button"
                                        title="기울임"
                                        onClick={() => formatText('*', '*')}
                                    >
                                        <Italic size={19} />
                                    </button>

                                    <button
                                        type="button"
                                        title="취소선"
                                        onClick={() => formatText('~~', '~~')}
                                    >
                                        <Strikethrough size={19} />
                                    </button>

                                    <button
                                        type="button"
                                        title="목록"
                                        onClick={() => formatText('\n- ')}
                                    >
                                        <List size={19} />
                                    </button>

                                    <button
                                        type="button"
                                        title="코드"
                                        onClick={() => formatText('`', '`')}
                                    >
                                        <Code size={19} />
                                    </button>

                                    <button
                                        type="button"
                                        title="이미지 첨부"
                                        onClick={() => fileInputRef.current.click()}
                                    >
                                        <ImagePlus size={19} />
                                    </button>

                                </div>

                                <textarea
                                    id="bw-content"
                                    ref={editorRef}
                                    placeholder="내용을 자유롭게 작성해주세요."
                                    value={content}
                                    onChange={e => setContent(e.target.value)}
                                    required
                                />

                                <div className="bw-content-count">
                                    {content.length}자
                                </div>

                            </div>

                        </div>

                        {/* 이미지 첨부 */}
                        <div className="bw-field">

                            <label>이미지 첨부</label>

                            <div className="bw-upload-area">

                                <input
                                    ref={fileInputRef}
                                    type="file"
                                    accept="image/jpeg,image/png,image/gif"
                                    multiple
                                    hidden
                                    onChange={handleImageUpload}
                                />

                                <button
                                    type="button"
                                    className="bw-upload-button"
                                    onClick={() => fileInputRef.current.click()}
                                >

                                    <ImagePlus size={30} />

                                    <div>
                                        <strong>이미지를 첨부해주세요.</strong>
                                        <p>JPG, PNG, GIF (최대 10MB, 5개)</p>
                                    </div>

                                </button>

                                {/* 첨부 이미지 미리보기 */}
                                <div className="bw-image-list">

                                    {images.map(image => (

                                        <div
                                            key={image.id}
                                            className="bw-image-preview"
                                        >

                                            <img
                                                src={image.url}
                                                alt={image.name}
                                            />

                                            <button
                                                type="button"
                                                aria-label="이미지 삭제"
                                                onClick={() => removeImage(image.id)}
                                            >
                                                <X size={16} />
                                            </button>

                                        </div>

                                    ))}

                                </div>

                            </div>

                        </div>

                        {/* 하단 버튼 */}
                        <div className="bw-form-actions">

                            <Link
                                to="/board"
                                className="bw-secondary-button"
                            >
                                취소
                            </Link>

                            <button
                                type="button"
                                className="bw-secondary-button"
                                onClick={loadDraft}
                            >
                                불러오기
                            </button>

                            <button
                                type="button"
                                className="bw-secondary-button"
                                onClick={saveDraft}
                            >
                                <Save size={19} />
                                임시저장
                            </button>

                            <button
                                type="submit"
                                className="bw-submit-button"
                            >
                                <Send size={19} />
                                등록하기
                            </button>

                        </div>

                    </form>

                </div>
            </main>
        </>
    );
}

export default BoardWrite;
