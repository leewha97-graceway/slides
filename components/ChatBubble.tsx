
import React from 'react';

interface ChatBubbleProps {
  role: 'ai' | 'user';
  content: string;
  options?: string[];
  onOptionClick?: (opt: string) => void;
}

const ChatBubble: React.FC<ChatBubbleProps> = ({ role, content, options, onOptionClick }) => {
  const isAi = role === 'ai';

  return (
    <div className={`flex flex-col ${isAi ? 'items-start' : 'items-end'} max-w-2xl ${isAi ? 'mr-auto' : 'ml-auto'}`}>
      <div className={`p-4 rounded-2xl text-sm leading-relaxed shadow-sm
        ${isAi ? 'bg-slate-100 text-slate-800 rounded-tl-none' : 'bg-indigo-600 text-white rounded-tr-none'}`}
      >
        {content}
      </div>
      
      {isAi && options && options.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-2">
          {options.map((opt, i) => (
            <button
              key={i}
              onClick={() => onOptionClick?.(opt)}
              className="bg-white border border-slate-200 hover:border-indigo-500 hover:text-indigo-600 px-4 py-2 rounded-full text-xs font-bold transition shadow-sm"
            >
              {opt}
            </button>
          ))}
        </div>
      )}
    </div>
  );
};

export default ChatBubble;
