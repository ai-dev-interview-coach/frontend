import { useCallback, useEffect, useRef, useState } from 'react';

// 화면 테스트용 브라우저 음성 인식.
// 실제 서버 STT API 연동 시 이 Hook에서 교체한다.
export function useRecorder() {
    const recognitionRef = useRef(null);
    const [recording, setRecording] = useState(false);
    const [interimText, setInterimText] = useState('');
    const [voiceError, setVoiceError] = useState('');

    const cancelRecording = useCallback(() => {
        const recognition = recognitionRef.current;
        recognitionRef.current = null;

        if (recognition) {
            recognition.onresult = null;
            recognition.onend = null;
            recognition.onerror = null;

            try {
                recognition.abort();
            } catch {
                /* 이미 종료됨 */
            }
        }

        setRecording(false);
        setInterimText('');
    }, []);

    const stopRecording = useCallback(() => {
        try {
            recognitionRef.current?.stop();
        } catch {
            cancelRecording();
        }
    }, [cancelRecording]);

    const startRecording = useCallback(onText => {
        if (recognitionRef.current) return;

        const SpeechRecognition =
            window.SpeechRecognition ||
            window.webkitSpeechRecognition;

        if (!SpeechRecognition) {
            setVoiceError(
                '이 브라우저는 음성 인식을 지원하지 않습니다. 텍스트 답변을 이용해주세요.'
            );
            return;
        }

        setVoiceError('');
        setInterimText('');

        const recognition = new SpeechRecognition();

        recognition.lang = 'ko-KR';
        recognition.continuous = true;
        recognition.interimResults = true;
        recognitionRef.current = recognition;

        recognition.onresult = event => {
            if (recognitionRef.current !== recognition) return;

            let interim = '';

            for (let i = event.resultIndex; i < event.results.length; i++) {
                const result = event.results[i];
                const text = result[0].transcript;

                if (result.isFinal) {
                    onText(text);
                } else {
                    interim += text;
                }
            }

            setInterimText(interim);
        };

        recognition.onerror = event => {
            if (recognitionRef.current !== recognition) return;

            setVoiceError(
                event.error === 'not-allowed'
                    ? '마이크 권한을 허용해주세요.'
                    : '음성 인식에 실패했습니다. 다시 시도해주세요.'
            );

            cancelRecording();
        };

        recognition.onend = () => {
            if (recognitionRef.current !== recognition) return;

            recognitionRef.current = null;
            setRecording(false);
            setInterimText('');
        };

        try {
            recognition.start();
            setRecording(true);
        } catch {
            cancelRecording();
            setVoiceError('음성 인식을 시작할 수 없습니다.');
        }
    }, [cancelRecording]);

    // 페이지가 닫히면 마이크 및 이벤트 정리
    useEffect(() => () => {
        const recognition = recognitionRef.current;
        recognitionRef.current = null;

        if (recognition) {
            recognition.onresult = null;
            recognition.onend = null;
            recognition.onerror = null;

            try {
                recognition.abort();
            } catch {
                /* 이미 종료됨 */
            }
        }
    }, []);

    return {
        recording,
        interimText,
        voiceError,
        startRecording,
        stopRecording,
        cancelRecording,
    };
}