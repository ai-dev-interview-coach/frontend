import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { socialLoginUrl } from '../services/authApi';
import Header from '../components/Header';
import '../styles/Login.css';
import logo from '../assets/icons/logo.png';

// 추가: 소셜 로그인 로고
import kakao from '../assets/icons/kakao.svg';
import naver from '../assets/icons/naver.png';
import google from '../assets/icons/google.png';

// 추가: 입력창 아이콘
import mail from '../assets/icons/mail.svg';
import lock from '../assets/icons/lock.svg';
import eye from '../assets/icons/eye.svg';
import eyeOff from '../assets/icons/eye-off.svg';

// 소셜 로그인 실패 시 백엔드가 /login?error=코드 로 보낸다
const SOCIAL_ERROR_MESSAGES = {
    access_denied: '소셜 로그인이 취소되었습니다.',
    suspended_member: '이용이 정지된 계정입니다.',
    withdrawn_member: '탈퇴한 계정입니다.',
};

function Login() {
    const { login, isAuthenticated } = useAuth();
    const navigate = useNavigate();
    const location = useLocation();
    const [searchParams] = useSearchParams();

    // 로그인 후 돌아갈 경로 (보호 페이지에서 넘어온 경우)
    const redirectTo = location.state?.from?.pathname ?? '/';
    const notice = location.state?.notice ?? '';

    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState(() => {
        const code = searchParams.get('error');
        if (!code) return '';
        return SOCIAL_ERROR_MESSAGES[code] ?? '소셜 로그인에 실패했습니다. 다시 시도해주세요.';
    });

    // 비밀번호 표시 여부
    const [showPassword, setShowPassword] = useState(false);

    async function handleSubmit(e) {
        e.preventDefault();
        if (submitting) return;

        setError('');
        setSubmitting(true);
        try {
            await login(email.trim(), password);
            navigate(redirectTo, { replace: true });
        } catch (err) {
            setError(err.message);
            setSubmitting(false);
        }
    }

    function handleSocialLogin(provider) {
        window.location.href = socialLoginUrl(provider);
    }

    // 이미 로그인된 상태로 들어오면 돌려보낸다
    if (isAuthenticated && !submitting) {
        return <Navigate to={redirectTo} replace />;
    }

    return (
        <>
            <Header />

            <main className="login-page">

                <div className="login-card">

                    {/* 로고 영역 */}
                    <div className="login-logo">
                        <img src={logo} alt="InterMate 로고" />

                        <div className="login-logo-text">
                            <h1>InterMate</h1>
                            <span>인터메이트</span>
                        </div>
                    </div>

                    <h2 className="login-title">
                        IT 기술면접 연습 서비스
                    </h2>

                    {/* 자체 로그인 영역 */}
                    <form className="login-form" onSubmit={handleSubmit}>

                        <div className="login-input-box">

                            {/* 변경: 이메일 아이콘 */}
                            <img src={mail} alt="" />

                            <input
                                type="email"
                                placeholder="이메일"
                                aria-label="이메일"
                                autoComplete="email"
                                value={email}
                                onChange={e => setEmail(e.target.value)}
                                required
                            />
                        </div>

                        <div className="login-input-box">

                            {/* 변경: 자물쇠 아이콘 */}
                            <img src={lock} alt="" />

                            <input
                                type={showPassword ? 'text' : 'password'}
                                placeholder="비밀번호"
                                aria-label="비밀번호"
                                autoComplete="current-password"
                                value={password}
                                onChange={e => setPassword(e.target.value)}
                                required
                            />

                            <button
                                className="login-password-toggle"
                                type="button"
                                aria-label={showPassword ? '비밀번호 숨기기' : '비밀번호 표시'}
                                onClick={() => setShowPassword(!showPassword)}
                            >
                                {/* 변경: 상태에 따라 눈 모양 아이콘 전환 */}
                                <img
                                    src={showPassword ? eyeOff : eye}
                                    alt=""
                                />
                            </button>
                        </div>

                        {/* 비밀번호 재설정 후 넘어오면 안내 */}
                        {notice && !error && (
                            <p className="login-notice" role="status">
                                {notice}
                            </p>
                        )}

                        {error && (
                            <p className="login-error" role="alert">
                                {error}
                            </p>
                        )}

                        <button className="login-submit-btn" type="submit" disabled={submitting}>
                            {submitting ? '로그인 중...' : '로그인'}
                        </button>

                    </form>

                    <div className="login-find-password">
                        <Link to="/password-reset">비밀번호를 잊으셨나요?</Link>
                    </div>

                    {/* 회원가입 영역 */}
                    <div className="login-signup">
                        계정이 없으신가요?
                        <Link to="/signup">회원가입</Link>
                    </div>

                    {/* 소셜 로그인 구분선 */}
                    <div className="login-divider">
                        <span>소셜 로그인으로 시작하기</span>
                    </div>

                    {/* 소셜 로그인 영역 */}
                    <div className="login-social">

                        <button className="login-kakao-btn" type="button" onClick={() => handleSocialLogin('kakao')}>
                            {/* 추가: 카카오 로고 */}
                            <img src={kakao} alt="" />
                            카카오로 로그인
                        </button>

                        <button className="login-naver-btn" type="button" onClick={() => handleSocialLogin('naver')}>
                            {/* 추가: 네이버 로고 */}
                            <img src={naver} alt="" />
                            네이버로 로그인
                        </button>

                        <button className="login-google-btn" type="button" onClick={() => handleSocialLogin('google')}>
                            {/* 추가: 구글 로고 */}
                            <img src={google} alt="" />
                            Google로 로그인
                        </button>

                    </div>

                </div>

            </main>
        </>
    );
}

export default Login;