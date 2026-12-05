import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Mail, Lock, Eye, EyeOff, ShieldCheck } from 'lucide-react';

import logo from '../assets/icons/logo.png';
import '../styles/Signup.css';

function Signup() {

    // 입력값 상태 관리
    const [email, setEmail] = useState('');
    const [verificationCode, setVerificationCode] = useState('');
    const [password, setPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');

    // 비밀번호 표시 및 숨김
    const [showPassword, setShowPassword] = useState(false);
    const [showConfirmPassword, setShowConfirmPassword] = useState(false);

    // 이메일 인증 요청
    function handleSendCode() {
        if (!email.trim()) {
            alert('이메일을 입력해주세요.');
            return;
        }

        // TODO: 이메일 인증번호 발송 API 연결
        alert('이메일 인증 API 연결 예정입니다.');
    }

    // 인증번호 확인
    function handleVerifyCode() {
        if (!verificationCode.trim()) {
            alert('인증번호를 입력해주세요.');
            return;
        }

        // TODO: 인증번호 확인 API 연결
        alert('인증번호 확인 API 연결 예정입니다.');
    }

    // 회원가입 처리
    function handleSignup(e) {
        e.preventDefault();

        if (password !== confirmPassword) {
            alert('비밀번호가 일치하지 않습니다.');
            return;
        }

        // TODO: 이메일 인증 여부 확인 및 회원가입 API 연결
        alert('회원가입 API 연결 예정입니다.');
    }

    // 소셜 로그인
    function handleSocialLogin(provider) {
        // TODO: 소셜 로그인 API 연결
        alert(`${provider} 로그인 연동 예정입니다.`);
    }

    return (
        <main className="signup-page">

            <div className="signup-card">

                {/* 로고 및 서비스명 */}
                <Link to="/" className="signup-logo">
                    <img src={logo} alt="InterMate 로고" />

                    <div>
                        <h1>InterMate</h1>
                        <p>인터메이트</p>
                    </div>
                </Link>

                {/* 회원가입 제목 */}
                <div className="signup-title">
                    <span></span>
                    <h2>회원가입</h2>
                    <span></span>
                </div>

                <form
                    className="signup-form"
                    onSubmit={handleSignup}
                >

                    {/* 이메일 입력 */}
                    <div className="signup-input-row">

                        <div className="signup-input">
                            <Mail size={22} />

                            <input
                                type="email"
                                placeholder="이메일"
                                aria-label="이메일"
                                value={email}
                                onChange={e => setEmail(e.target.value)}
                                required
                            />
                        </div>

                        <button
                            type="button"
                            className="signup-verify-btn"
                            onClick={handleSendCode}
                        >
                            이메일 인증
                        </button>

                    </div>

                    {/* 인증번호 입력 */}
                    <div className="signup-input-row">

                        <div className="signup-input">
                            <ShieldCheck size={22} />

                            <input
                                type="text"
                                placeholder="인증번호"
                                aria-label="인증번호"
                                value={verificationCode}
                                onChange={e =>
                                    setVerificationCode(e.target.value)
                                }
                                required
                            />
                        </div>

                        <button
                            type="button"
                            className="signup-verify-btn"
                            onClick={handleVerifyCode}
                        >
                            확인
                        </button>

                    </div>

                    {/* 비밀번호 입력 */}
                    <div className="signup-input">
                        <Lock size={22} />

                        <input
                            type={showPassword ? 'text' : 'password'}
                            placeholder="비밀번호"
                            aria-label="비밀번호"
                            value={password}
                            onChange={e => setPassword(e.target.value)}
                            autoComplete="new-password"
                            required
                        />

                        <button
                            type="button"
                            className="signup-eye-btn"
                            aria-label="비밀번호 표시 전환"
                            onClick={() => setShowPassword(!showPassword)}
                        >
                            {showPassword
                                ? <EyeOff size={22} />
                                : <Eye size={22} />
                            }
                        </button>
                    </div>

                    {/* 비밀번호 확인 */}
                    <div className="signup-input">
                        <Lock size={22} />

                        <input
                            type={showConfirmPassword ? 'text' : 'password'}
                            placeholder="비밀번호 확인"
                            aria-label="비밀번호 확인"
                            value={confirmPassword}
                            onChange={e =>
                                setConfirmPassword(e.target.value)
                            }
                            autoComplete="new-password"
                            required
                        />

                        <button
                            type="button"
                            className="signup-eye-btn"
                            aria-label="비밀번호 확인 표시 전환"
                            onClick={() =>
                                setShowConfirmPassword(!showConfirmPassword)
                            }
                        >
                            {showConfirmPassword
                                ? <EyeOff size={22} />
                                : <Eye size={22} />
                            }
                        </button>
                    </div>

                    {/* 비밀번호 일치 여부 */}
                    {confirmPassword !== '' &&
                        password !== confirmPassword && (
                            <p className="signup-error">
                                비밀번호가 일치하지 않습니다.
                            </p>
                        )
                    }

                    {/* 회원가입 버튼 */}
                    <button
                        type="submit"
                        className="signup-submit-btn"
                    >
                        회원가입
                    </button>

                </form>

                {/* 로그인 화면 이동 */}
                <div className="signup-login">
                    이미 계정이 있으신가요?
                    <Link to="/login">로그인</Link>
                </div>

                {/* 소셜 로그인 구분선 */}
                <div className="signup-divider">
                    <span></span>
                    <p>소셜 로그인으로 시작하기</p>
                    <span></span>
                </div>

                {/* 소셜 로그인 버튼 */}
                <div className="signup-social">

                    <button
                        type="button"
                        className="signup-social-btn signup-kakao"
                        onClick={() => handleSocialLogin('카카오')}
                    >
                        <span className="signup-kakao-icon">●</span>
                        카카오로 가입하기
                    </button>

                    <button
                        type="button"
                        className="signup-social-btn signup-naver"
                        onClick={() => handleSocialLogin('네이버')}
                    >
                        <span className="signup-naver-icon">N</span>
                        네이버로 가입하기
                    </button>

                    <button
                        type="button"
                        className="signup-social-btn signup-google"
                        onClick={() => handleSocialLogin('Google')}
                    >
                        <span className="signup-google-icon">G</span>
                        Google로 가입하기
                    </button>

                </div>

            </div>

        </main>
    );
}

export default Signup;