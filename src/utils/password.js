// 백엔드 PasswordPolicy 와 맞춘 규칙
export const PASSWORD_RULE_MESSAGE = '비밀번호는 영문·숫자·특수문자를 모두 포함한 8~20자여야 합니다.';

export function isValidPassword(password) {
    return password.length >= 8
        && password.length <= 20
        && !/\s/.test(password)
        && /[A-Za-z]/.test(password)
        && /[0-9]/.test(password)
        && /[!-/:-@[-`{-~]/.test(password);
}
