import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './styles/global.css';
import App from './App.jsx';
import { ThemeProvider } from './contexts/ThemeProvider';

// documnet :  현재 HTML 문서
// getElementById('root') :  id 가 root 인 요소 찾기
// createRoot() :  해당 요소에서 리액트 렌더링 환경 생성(root 요소 안에서)
// .render() :  화면에 컴포넌트 출력
// <App /> :   출력할 App 컴포넌트(App.jsx 를 출력하겠다)
createRoot(document.getElementById('root')).render(
    <StrictMode>
        <ThemeProvider>
            <App />
        </ThemeProvider>
    </StrictMode>
);