import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './contexts/AuthProvider';
import Layout from './components/Layout';



import Login from './pages/Login';
import MyPage from './pages/MyPage';
import Home from './pages/Home';
import Board from './pages/Board';
import BoardWrite from './pages/BoardWrite';
import BoardDetail from './pages/BoardDetail';
import Signup from './pages/Signup';
import PasswordReset from './pages/PasswordReset';
import PasswordChange from './pages/PasswordChange';
import Notice from './pages/Notice';
import InterviewSetup from './pages/InterviewSetup';
import Interview from './pages/Interview';
import InterviewResult from './pages/InterviewResult';
import InterviewAnalysis from './pages/InterviewAnalysis';
import NoticeWrite from './pages/NoticeWrite';
import NoticeDetail from './pages/NoticeDetail';
import QuestionSubmissions from './pages/QuestionSubmissions';
import AdminLayout from './components/AdminLayout';
import AdminMembers from './pages/admin/AdminMembers';
import AdminMemberDetail from './pages/admin/AdminMemberDetail';
import AdminSubmissions from './pages/admin/AdminSubmissions';
import AdminSubmissionReview from './pages/admin/AdminSubmissionReview';

function App() {
    return (
        <AuthProvider>
            <BrowserRouter>
                <Routes>
                    {/* 모든 페이지에 공통 푸터 적용 */}
                    <Route element={<Layout />}>

                        {/* 메인 화면 */}
                        <Route path="/" element={<Home />} />

                        {/* 로그인 화면 */}
                        <Route path="/login" element={<Login />} />

                        {/* 마이페이지 */}
                        <Route path="/mypage" element={<MyPage />} />

                        {/* 비밀번호 변경 (로그인 필요) */}
                        <Route path="/mypage/password" element={<PasswordChange />} />

                        {/* 게시판 */}
                        <Route path="/board" element={<Board />} />

                        {/* 게시판 글쓰기 */}
                        <Route path="/board/write" element={<BoardWrite />} />

                        <Route path="/board/:id" element={<BoardDetail />} />

                        {/* 회원가입 화면 */}
                        <Route path="/signup" element={<Signup />} />

                        {/* 비밀번호 찾기 */}
                        <Route path="/password-reset" element={<PasswordReset />} />

                        {/* 공지사항 화면 */}
                        <Route path="/notice" element={<Notice />} />

                        {/* 공지사항 작성 */}
                        <Route path="/notice/write" element={<NoticeWrite />} />

                        {/* 공지사항 상세 */}
                        <Route path="/notice/:id" element={<NoticeDetail />} />

                        {/* 공지사항 수정 */}
                        <Route path="/notice/:id/edit" element={<NoticeWrite />} />

                        {/* 면접 설정 화면 */}
                        <Route path="/interview" element={<InterviewSetup />} />

                        {/* 면접 진행 화면 */}
                        <Route path="/interview/progress" element={<Interview />} />

                        {/* 면접 결과화면 */}
                        <Route path="/interview/result" element={<InterviewResult />} />

                        {/* AI 분석 대기화면 */}
                        <Route path="/interview/analysis" element={<InterviewAnalysis />} />

                        {/* 면접 질문 건의 (로그인 필요) */}
                        <Route path="/question-submissions" element={<QuestionSubmissions />} />

                        {/* 관리자 (ADMIN 만) */}
                        <Route path="/admin" element={<AdminLayout />}>
                            <Route index element={<Navigate to="submissions" replace />} />
                            <Route path="submissions" element={<AdminSubmissions />} />
                            <Route path="submissions/:submissionId" element={<AdminSubmissionReview />} />
                            <Route path="members" element={<AdminMembers />} />
                            <Route path="members/:memberId" element={<AdminMemberDetail />} />
                        </Route>
                    </Route>
                </Routes>
            </BrowserRouter>
        </AuthProvider>
    );
}

export default App;