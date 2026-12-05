import { BrowserRouter, Routes, Route } from 'react-router-dom';

import Login from './pages/Login';
import MyPage from './pages/MyPage';
import Home from './pages/Home';

// 추가: 게시판 컴포넌트
import Board from './pages/Board';

function App() {
    return (
        <BrowserRouter>
            <Routes>

                {/* 메인 화면 */}
                <Route path="/" element={<Home />} />

                {/* 로그인 화면 */}
                <Route path="/login" element={<Login />} />

                {/* 마이페이지 */}
                <Route path="/mypage" element={<MyPage />} />

                {/* 추가: 게시판 */}
                <Route path="/board" element={<Board />} />

            </Routes>
        </BrowserRouter>
    );
}

export default App;