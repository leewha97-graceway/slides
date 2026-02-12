
import React, { useState, useCallback, useEffect, useRef } from 'react';
import { GoogleGenAI, Type } from "@google/genai";
import { AppStep, AppState, AudienceType, PresentationStyle, ImagePolicy, SlideContent } from './types';
import Sidebar from './components/Sidebar';
import ChatBubble from './components/ChatBubble';
import { generatePresentationHTML } from './services/htmlGenerator';

const App: React.FC = () => {
  const [state, setState] = useState<AppState>({
    step: AppStep.INITIAL,
    sourceText: '',
    slideCount: 10,
    slides: [],
    loading: false,
    progressMessage: ''
  });
  
  const [messages, setMessages] = useState<{ role: 'ai' | 'user'; content: string; options?: string[] }[]>([]);
  const scrollRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const addMessage = (role: 'ai' | 'user', content: string, options?: string[]) => {
    setMessages(prev => [...prev, { role, content, options }]);
  };

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  const fileToBase64 = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = () => {
        const base64String = (reader.result as string).split(',')[1];
        resolve(base64String);
      };
      reader.onerror = error => reject(error);
    });
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || state.loading) return;

    setState(prev => ({ ...prev, loading: true, progressMessage: '파일 분석 중...' }));
    addMessage('user', `파일을 업로드했습니다: ${file.name}`);

    try {
      const base64Data = await fileToBase64(file);
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
      
      const response = await ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: [
          {
            inlineData: {
              data: base64Data,
              mimeType: file.type
            }
          },
          { text: "이 파일(이미지 혹은 PDF)에서 설교나 강의의 핵심 텍스트를 모두 추출하고, 전체 내용을 상세히 요약해줘. 슬라이드 제작을 위한 원본 자료로 사용할 거야." }
        ]
      });

      const extractedText = response.text || '';
      if (extractedText.length < 20) {
        addMessage('ai', '파일에서 충분한 내용을 추출하지 못했습니다. 더 명확한 파일이나 텍스트를 입력해주세요.');
        setState(prev => ({ ...prev, loading: false }));
        return;
      }

      setState(prev => ({ 
        ...prev, 
        sourceText: extractedText, 
        step: AppStep.AUDIENCE, 
        loading: false 
      }));
      addMessage('ai', '파일 내용을 분석했습니다. 이 메시지를 들으실 주요 청중은 누구인가요?', Object.values(AudienceType));
    } catch (error) {
      console.error("File processing error:", error);
      addMessage('ai', '파일 분석 중 오류가 발생했습니다. 텍스트로 직접 입력하시거나 다른 파일을 시도해주세요.');
      setState(prev => ({ ...prev, loading: false }));
    }
  };

  const handleUserInput = async (text: string) => {
    if (state.loading || !text.trim()) return;

    switch (state.step) {
      case AppStep.INITIAL:
        if (text.trim().length < 20) {
          addMessage('ai', '슬라이드 제작을 위해 원고를 조금 더 자세히 입력해주세요.');
          return;
        }
        setState(prev => ({ ...prev, sourceText: text, step: AppStep.AUDIENCE }));
        addMessage('user', '원고를 입력했습니다.');
        addMessage('ai', '이 메시지를 들으실 주요 청중은 누구인가요?', Object.values(AudienceType));
        break;

      case AppStep.AUDIENCE:
        const audience = text as AudienceType;
        setState(prev => ({ ...prev, audience, step: AppStep.STRUCTURE }));
        addMessage('user', `${audience} 대상입니다.`);
        addMessage('ai', '슬라이드 장수를 선택해주세요.', ["8장", "10장", "12장"]);
        break;

      case AppStep.STRUCTURE:
        let count = parseInt(text) || 10;
        setState(prev => ({ ...prev, slideCount: count, step: AppStep.STYLE }));
        addMessage('user', `${count}장으로 구성합니다.`);
        addMessage('ai', '표현 스타일을 선택해주세요.', Object.values(PresentationStyle));
        break;

      case AppStep.STYLE:
        const style = text as PresentationStyle;
        setState(prev => ({ ...prev, style, step: AppStep.IMAGE_POLICY }));
        addMessage('user', `${style} 스타일을 선택했습니다.`);
        addMessage('ai', '이미지 구성을 어떻게 할까요?', Object.values(ImagePolicy));
        break;

      case AppStep.IMAGE_POLICY:
        const policy = text as ImagePolicy;
        setState(prev => ({ ...prev, imagePolicy: policy, loading: true, step: AppStep.CONTENT_PREVIEW, progressMessage: '슬라이드 개요 생성 중...' }));
        addMessage('user', `${policy} 방식을 선택했습니다.`);
        
        const slideData = await generateSlideContent(state.sourceText, state.slideCount, state.style!, state.audience!);
        if (slideData) {
          setState(prev => ({ ...prev, slides: slideData, loading: false }));
          addMessage('ai', `요청하신 ${state.slideCount}장에 맞춰 슬라이드 개요를 생성했습니다. 아래 내용을 확인하신 후, '그림 생성 시작'을 누르거나 수정 사항을 알려주세요.`, ["그림 생성 시작", "수정 요청"]);
        } else {
          setState(prev => ({ ...prev, loading: false }));
          addMessage('ai', '오류가 발생했습니다. 다시 시도해주세요.');
        }
        break;

      case AppStep.CONTENT_PREVIEW:
        if (text === '그림 생성 시작') {
          addMessage('user', '네, 그림 생성을 시작해주세요.');
          setState(prev => ({ ...prev, step: AppStep.GENERATING_IMAGES, loading: true }));
          await performImageGeneration();
        } else if (text === '수정 요청') {
          addMessage('user', '수정하고 싶습니다.');
          addMessage('ai', '어떤 부분을 수정해 드릴까요? 구체적으로 말씀해 주시면 다시 구성해 드릴게요.');
        } else {
          // Free text input as revision feedback
          addMessage('user', text);
          setState(prev => ({ ...prev, loading: true, progressMessage: '피드백 반영하여 재구성 중...' }));
          const revisedSlides = await generateSlideContent(state.sourceText, state.slideCount, state.style!, state.audience!, text);
          if (revisedSlides) {
            setState(prev => ({ ...prev, slides: revisedSlides, loading: false }));
            addMessage('ai', '수정 사항을 반영하여 슬라이드 개요를 다시 작성했습니다. 확인해 보세요.', ["그림 생성 시작", "수정 요청"]);
          } else {
            setState(prev => ({ ...prev, loading: false }));
            addMessage('ai', '수정 중 오류가 발생했습니다. 다시 말씀해 주시겠어요?');
          }
        }
        break;
    }
  };

  const generateSlideContent = async (source: string, count: number, style: PresentationStyle, audience: AudienceType, feedback?: string): Promise<SlideContent[] | null> => {
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
    const schema = {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          id: { type: Type.INTEGER },
          type: { type: Type.INTEGER },
          title: { type: Type.STRING },
          description: { type: Type.STRING },
          subtitles: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                subtitle: { type: Type.STRING },
                desc: { type: Type.STRING }
              }
            }
          },
          imagePrompt: { type: Type.STRING, description: "A detailed descriptive prompt for an image generator that fits the style and content of this slide." }
        },
        required: ["id", "type", "title", "imagePrompt"]
      }
    };

    const prompt = feedback 
      ? `이전 슬라이드 구성안에 대해 다음과 같은 수정 요청이 있습니다: "${feedback}". 요청을 반영하여 ${count}장의 슬라이드 개요를 다시 작성하세요. 원고: ${source}`
      : `Create ${count} slides for ${audience} using ${style} style based on: ${source}`;

    try {
      const response = await ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: prompt,
        config: { 
          responseMimeType: "application/json", 
          responseSchema: schema,
          systemInstruction: `당신은 설교/강의 슬라이드 전문가입니다. 반드시 사용자가 요청한 개수(${count}개)의 슬라이드 아이템을 JSON 배열 형태로 생성하세요.`
        }
      });
      return JSON.parse(response.text || '[]');
    } catch {
      return null;
    }
  };

  const performImageGeneration = async () => {
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
    const updatedSlides = [...state.slides];
    
    for (let i = 0; i < updatedSlides.length; i++) {
      setState(prev => ({ ...prev, progressMessage: `그림 그리는 중... (${i+1}/${updatedSlides.length})` }));
      try {
        const response = await ai.models.generateContent({
          model: 'gemini-2.5-flash-image',
          contents: [{ text: `Create a professional presentation graphic for: ${updatedSlides[i].imagePrompt}. Style: ${state.style}. Audience: ${state.audience}. High quality, clean, symbolic.` }],
          config: { imageConfig: { aspectRatio: "16:9" } }
        });

        for (const part of response.candidates[0].content.parts) {
          if (part.inlineData) {
            updatedSlides[i].imageUrl = `data:image/png;base64,${part.inlineData.data}`;
            break;
          }
        }
      } catch (err) {
        console.error("Image generation failed for slide", i, err);
      }
    }

    setState(prev => ({ ...prev, slides: updatedSlides, loading: false, step: AppStep.FINAL }));
    addMessage('ai', '모든 슬라이드와 그림 생성이 완료되었습니다! PDF 스타일의 슬라이드 파일을 확인하세요.');
  };

  const downloadFinalFile = () => {
    const html = generatePresentationHTML(state);
    const blob = new Blob([html], { type: 'text/html' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Sermon_Presentation_${new Date().getTime()}.html`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="flex h-screen">
      <Sidebar step={state.step} state={state} />
      <main className="flex-1 flex flex-col bg-white overflow-hidden">
        <header className="p-4 border-b flex justify-between items-center glass z-10">
          <h1 className="text-xl font-bold text-slate-800 flex items-center gap-2">
            <span className="bg-indigo-600 text-white p-1.5 rounded-lg">AI</span> Slide Artistry
          </h1>
        </header>

        <div ref={scrollRef} className="flex-1 overflow-y-auto p-6 space-y-6">
          {messages.map((m, idx) => (
            <ChatBubble key={idx} role={m.role} content={m.content} options={m.options} onOptionClick={handleUserInput} />
          ))}

          {/* Explicit Slide Preview Grid when in CONTENT_PREVIEW step */}
          {state.step === AppStep.CONTENT_PREVIEW && state.slides.length > 0 && (
            <div className="bg-slate-50 p-6 rounded-2xl border border-slate-200 mt-4 space-y-4">
              <h3 className="text-lg font-bold text-slate-800 flex items-center gap-2">
                📋 슬라이드 개요 (총 {state.slides.length}장)
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {state.slides.map((s, idx) => (
                  <div key={idx} className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm text-sm">
                    <div className="text-indigo-600 font-bold mb-1">Slide {idx + 1}</div>
                    <div className="font-semibold text-slate-800 mb-2 truncate">{s.title}</div>
                    <div className="text-slate-500 line-clamp-2 italic mb-2 text-xs">
                      Visual: {s.imagePrompt}
                    </div>
                    {s.type === 1 ? (
                      <p className="text-slate-600 leading-tight text-xs">{s.description}</p>
                    ) : (
                      <ul className="text-slate-600 text-xs space-y-1">
                        {s.subtitles?.slice(0, 2).map((sub, i) => (
                          <li key={i}>• {sub.subtitle}</li>
                        ))}
                        {(s.subtitles?.length || 0) > 2 && <li className="opacity-50">...</li>}
                      </ul>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {state.loading && (
            <div className="flex flex-col items-center gap-4 py-10">
              <div className="w-12 h-12 border-4 border-indigo-200 border-t-indigo-600 rounded-full animate-spin"></div>
              <p className="text-indigo-600 font-bold animate-pulse">{state.progressMessage}</p>
            </div>
          )}
        </div>

        <footer className="p-4 border-t bg-slate-50">
          {state.step === AppStep.FINAL ? (
            <button onClick={downloadFinalFile} className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-4 rounded-xl transition shadow-lg flex items-center justify-center gap-2">
              최종 슬라이드(PDF 스타일 HTML) 저장
            </button>
          ) : (
            <div className="max-w-4xl mx-auto flex gap-2">
              {state.step === AppStep.INITIAL && (
                <>
                  <input 
                    type="file" 
                    ref={fileInputRef} 
                    onChange={handleFileUpload} 
                    accept="image/*,application/pdf" 
                    className="hidden" 
                  />
                  <button 
                    onClick={() => fileInputRef.current?.click()}
                    className="bg-slate-200 text-slate-700 p-3 rounded-xl hover:bg-slate-300 transition flex items-center justify-center"
                    title="이미지 또는 PDF 업로드"
                  >
                    <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path><polyline points="17 8 12 3 7 8"></polyline><line x1="12" y1="3" x2="12" y2="15"></line></svg>
                  </button>
                </>
              )}
              <textarea 
                className="flex-1 p-3 rounded-xl border focus:ring-2 focus:ring-indigo-500 focus:outline-none resize-none h-14"
                placeholder={state.step === AppStep.INITIAL ? "원고 입력 혹은 파일 업로드..." : "메시지를 입력하세요..."}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    handleUserInput((e.target as HTMLTextAreaElement).value);
                    (e.target as HTMLTextAreaElement).value = '';
                  }
                }}
              />
              <button 
                onClick={(e) => {
                  const area = (e.currentTarget.previousSibling as HTMLTextAreaElement);
                  handleUserInput(area.value);
                  area.value = '';
                }}
                className="bg-indigo-600 text-white px-6 rounded-xl font-bold hover:bg-indigo-700 transition"
              >
                전송
              </button>
            </div>
          )}
        </footer>
      </main>
    </div>
  );
};

export default App;
