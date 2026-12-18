import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { AuthProvider } from './contexts/AuthProvider';
import Layout from './components/Layout';



import Login from './pages/Login';
import MyPage from './pages/MyPage';
import Home from './pages/Home';
import Board from './pages/Board';
import BoardWrite from './pages/BoardWrite';
import BoardDetail from './pages/BoardDetail';
import Signup from './pages/Signup';
import Notice from './pages/Notice';
import InterviewSetup from './pages/InterviewSetup';
import Interview from './pages/Interview';
import InterviewResult from './pages/InterviewResult';
import InterviewAnalysis from './pages/InterviewAnalysis';
import NoticeWrite from './pages/NoticeWrite';
import NoticeDetail from './pages/NoticeDetail';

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

                        {/* 게시판 */}
                        <Route path="/board" element={<Board />} />

                        {/* 게시판 글쓰기 */}
                        <Route path="/board/write" element={<BoardWrite />} />

                        <Route path="/board/:id" element={<BoardDetail />} />

                        {/* 회원가입 화면 */}
                        <Route path="/signup" element={<Signup />} />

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
                    </Route>
                </Routes>
            </BrowserRouter>
        </AuthProvider>
    );
}

export default App;