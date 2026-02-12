
import React from 'react';
import { AppStep, AppState } from '../types';

interface SidebarProps {
  step: AppStep;
  state: AppState;
}

const Sidebar: React.FC<SidebarProps> = ({ step, state }) => {
  const steps = [
    { id: AppStep.INITIAL, label: '원고 입력' },
    { id: AppStep.AUDIENCE, label: '청중 선택' },
    { id: AppStep.STRUCTURE, label: '구성 설계' },
    { id: AppStep.STYLE, label: '스타일 선택' },
    { id: AppStep.IMAGE_POLICY, label: '이미지 방식' },
    { id: AppStep.CONTENT_PREVIEW, label: '내용 확정' },
    { id: AppStep.FINAL, label: '제작 완료' },
  ];

  const getStepIndex = (s: AppStep) => steps.findIndex(x => x.id === s);
  const currentIdx = getStepIndex(step);

  return (
    <aside className="w-72 bg-slate-900 text-white p-6 hidden lg:flex flex-col border-r border-slate-800">
      <div className="mb-10">
        <h2 className="text-xs font-bold text-slate-500 uppercase tracking-widest mb-4">제작 프로세스</h2>
        <div className="space-y-6">
          {steps.map((s, idx) => {
            const isCompleted = idx < currentIdx;
            const isActive = idx === currentIdx;
            return (
              <div key={s.id} className="flex items-center gap-4 group">
                <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold border transition
                  ${isCompleted ? 'bg-indigo-600 border-indigo-600 text-white' : 
                    isActive ? 'bg-white border-white text-slate-900 ring-4 ring-white/10' : 
                    'bg-transparent border-slate-700 text-slate-500'}`}
                >
                  {isCompleted ? '✓' : idx + 1}
                </div>
                <div className={`text-sm font-medium ${isActive ? 'text-white' : isCompleted ? 'text-slate-300' : 'text-slate-500'}`}>
                  {s.label}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div className="mt-auto bg-slate-800/50 p-4 rounded-2xl border border-slate-700/50">
        <h3 className="text-xs font-bold text-slate-400 mb-3 uppercase tracking-wider">선택된 정보</h3>
        <div className="space-y-3 text-xs">
          <div className="flex justify-between">
            <span className="text-slate-500">청중</span>
            <span className="text-indigo-300 font-bold">{state.audience || '-'}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-500">장수</span>
            <span className="text-indigo-300 font-bold">{state.slideCount}장</span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-500">스타일</span>
            <span className="text-indigo-300 font-bold truncate max-w-[120px]">{state.style?.split(' ')[0] || '-'}</span>
          </div>
        </div>
      </div>
    </aside>
  );
};

export default Sidebar;
