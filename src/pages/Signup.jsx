import { useEffect, useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { Mail, Lock, Eye, EyeOff, ShieldCheck, User } from 'lucide-react';

import logo from '../assets/icons/logo.png';
import Header from '../components/Header';
import '../styles/Signup.css';
import { useAuth } from '../hooks/useAuth';
import * as authApi from '../services/authApi';

// 백엔드 정책과 맞춘 값 (PasswordPolicy, EmailVerificationProperties, SignupRequest)
const RESEND_COOLDOWN_SECONDS = 60;
const NICKNAME_MAX_LENGTH = 50;
const PASSWORD_RULE_MESSAGE = '비밀번호는 영문·숫자·특수문자를 모두 포함한 8~20자여야 합니다.';

function isValidPassword(password) {
    return password.length >= 8
        && password.length <= 20
        && !/\s/.test(password)
        && /[A-Za-z]/.test(password)
        && /[0-9]/.test(password)
        && /[!-/:-@[-`{-~]/.test(password);
}

function Signup() {
    const { login, isAuthenticated } = useAuth();
    const navigate = useNavigate();

    // 입력값 상태 관리
    const [email, setEmail] = useState('');
    const [verificationCode, setVerificationCode] = useState('');
    const [nickname, setNickname] = useState('');
    const [password, setPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');

    // 비밀번호 표시 및 숨김
    const [showPassword, setShowPassword] = useState(false);
    const [showConfirmPassword, setShowConfirmPassword] = useState(false);

    // 이메일 인증 진행 상태: idle → sent → verified
    const [emailStep, setEmailStep] = useState('idle');
    const [emailMessage, setEmailMessage] = useState(null);
    const [pending, setPending] = useState(null);
    const [cooldown, setCooldown] = useState(0);
    const [formError, setFormError] = useState('');

    // 재발송 쿨다운 카운트다운
    useEffect(() => {
        if (cooldown <= 0) return undefined;
        const timer = setTimeout(() => setCooldown(cooldown - 1), 1000);
        return () => clearTimeout(timer);
    }, [cooldown]);

    // 인증받은 뒤 이메일을 바꾸면 다시 인증해야 한다
    function handleEmailChange(value) {
        setEmail(value);
        if (emailStep !== 'idle') {
            setEmailStep('idle');
            setVerificationCode('');
            setEmailMessage(null);
        }
    }

    // 이메일 인증 요청
    async function handleSendCode() {
        if (!email.trim()) {
            setEmailMessage({
                type: 'error',
                text: '이메일을 입력해주세요.'
            });
            return;
        }

        setPending('send');
        setEmailMessage(null);

        try {
            await authApi.sendEmailCode(email.trim());
            setEmailStep('sent');
            setCooldown(RESEND_COOLDOWN_SECONDS);
            setEmailMessage({
                type: 'success',
                text: '인증번호를 보냈습니다. 메일함을 확인해주세요. (5분 안에 입력)'
            });
        } catch (err) {
            setEmailMessage({
                type: 'error',
                text: err.message
            });
        } finally {
            setPending(null);
        }
    }

    // 인증번호 확인
    async function handleVerifyCode() {
        if (!/^\d{6}$/.test(verificationCode.trim())) {
            setEmailMessage({
                type: 'error',
                text: '인증번호 6자리 숫자를 입력해주세요.'
            });
            return;
        }

        setPending('verify');
        setEmailMessage(null);

        try {
            await authApi.verifyEmailCode(
                email.trim(),
                verificationCode.trim()
            );
            setEmailStep('verified');
            setEmailMessage({
                type: 'success',
                text: '이메일 인증이 완료되었습니다.'
            });
        } catch (err) {
            setEmailMessage({
                type: 'error',
                text: err.message
            });
        } finally {
            setPending(null);
        }
    }

    // 회원가입 처리: 가입 후 같은 계정으로 바로 로그인한다
    async function handleSignup(e) {
        e.preventDefault();
        setFormError('');

        if (emailStep !== 'verified') {
            setFormError('이메일 인증을 먼저 완료해주세요.');
            return;
        }

        if (!nickname.trim()) {
            setFormError('닉네임을 입력해주세요.');
            return;
        }

        if (!isValidPassword(password)) {
            setFormError(PASSWORD_RULE_MESSAGE);
            return;
        }

        if (password !== confirmPassword) {
            setFormError('비밀번호가 일치하지 않습니다.');
            return;
        }

        setPending('signup');

        try {
            await authApi.signup({
                email: email.trim(),
                password,
                nickname: nickname.trim()
            });
        } catch (err) {
            setFormError(err.message);
            setPending(null);
            return;
        }

        try {
            await login(email.trim(), password);
            navigate('/', { replace: true });
        } catch {
            // 가입은 됐으니 로그인 화면에서 다시 시도하게 한다
            navigate('/login', { replace: true });
        }
    }

    // 소셜 로그인 (처음이면 백엔드가 자동으로 가입시킨다)
    function handleSocialLogin(provider) {
        window.location.href = authApi.socialLoginUrl(provider);
    }

    if (isAuthenticated && pending !== 'signup') {
        return <Navigate to="/" replace />;
    }

    const emailVerified = emailStep === 'verified';

    return (
        <>
            <Header />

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
                                    autoComplete="email"
                                    value={email}
                                    onChange={e => handleEmailChange(e.target.value)}
                                    required
                                />
                            </div>

                            {/* 수정: 재발송 쿨타임 및 인증 완료 표시 */}
                            <button
                                type="button"
                                className="signup-verify-btn"
                                onClick={handleSendCode}
                                disabled={pending !== null || cooldown > 0 || emailVerified}
                            >
                                {emailVerified
                                    ? '인증 완료'
                                    : pending === 'send'
                                        ? '발송 중...'
                                        : cooldown > 0
                                            ? `재발송 ${cooldown}초`
                                            : emailStep === 'idle'
                                                ? '이메일 인증'
                                                : '재발송'}
                            </button>

                        </div>

                        {/* 인증번호 입력 */}
                        <div className="signup-input-row">

                            <div className="signup-input">
                                <ShieldCheck size={22} />

                                <input
                                    type="text"
                                    inputMode="numeric"
                                    maxLength={6}
                                    placeholder="인증번호 6자리"
                                    aria-label="인증번호"
                                    autoComplete="one-time-code"
                                    value={verificationCode}
                                    onChange={e =>
                                        setVerificationCode(e.target.value.replace(/\D/g, ''))
                                    }
                                    disabled={emailStep !== 'sent'}
                                    required
                                />
                            </div>

                            <button
                                type="button"
                                className="signup-verify-btn"
                                onClick={handleVerifyCode}
                                disabled={emailStep !== 'sent' || pending !== null}
                            >
                                {emailVerified
                                    ? '인증 완료'
                                    : pending === 'verify'
                                        ? '확인 중...'
                                        : '확인'}
                            </button>

                        </div>

                        {emailMessage && (
                            <p
                                className={emailMessage.type === 'error'
                                    ? 'signup-error'
                                    : 'signup-success'}
                                role={emailMessage.type === 'error'
                                    ? 'alert'
                                    : 'status'}
                            >
                                {emailMessage.text}
                            </p>
                        )}

                        {/* 닉네임 입력 */}
                        <div className="signup-input">
                            <User size={22} />

                            <input
                                type="text"
                                placeholder="닉네임"
                                aria-label="닉네임"
                                autoComplete="nickname"
                                maxLength={NICKNAME_MAX_LENGTH}
                                value={nickname}
                                onChange={e => setNickname(e.target.value)}
                                required
                            />
                        </div>

                        {/* 비밀번호 입력 */}
                        <div className="signup-input">
                            <Lock size={22} />

                            <input
                                type={showPassword ? 'text' : 'password'}
                                placeholder="비밀번호 (영문·숫자·특수문자 8~20자)"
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

                        {password !== '' && !isValidPassword(password) && (
                            <p className="signup-error">
                                {PASSWORD_RULE_MESSAGE}
                            </p>
                        )}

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

                        {formError && (
                            <p className="signup-error" role="alert">
                                {formError}
                            </p>
                        )}

                        {/* 회원가입 버튼 */}
                        <button
                            type="submit"
                            className="signup-submit-btn"
                            disabled={pending !== null}
                        >
                            {pending === 'signup'
                                ? '가입 중...'
                                : '회원가입'}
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
                            onClick={() => handleSocialLogin('kakao')}
                        >
                            <span className="signup-kakao-icon">●</span>
                            카카오로 가입하기
                        </button>

                        <button
                            type="button"
                            className="signup-social-btn signup-naver"
                            onClick={() => handleSocialLogin('naver')}
                        >
                            <span className="signup-naver-icon">N</span>
                            네이버로 가입하기
                        </button>

                        <button
                            type="button"
                            className="signup-social-btn signup-google"
                            onClick={() => handleSocialLogin('google')}
                        >
                            <span className="signup-google-icon">G</span>
                            Google로 가입하기
                        </button>

                    </div>

                </div>

            </main>
        </>
    );
}

export default Signup;