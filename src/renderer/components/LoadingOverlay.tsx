interface LoadingOverlayProps {
  horizontalOffset: number;
  verticalOffset: number;
}

import { useEffect, useState } from 'react';

export function LoadingOverlay({
  horizontalOffset,
  verticalOffset,
}: LoadingOverlayProps) {
  const [scale, setScale] = useState(1);
  
  // Animation for zoom effect
  useEffect(() => {
    let direction = 1; // 1 for growing, -1 for shrinking
    const interval = setInterval(() => {
      setScale((prevScale) => {
        // Change direction when reaching limits
        if (prevScale >= 1.05) direction = -1;
        if (prevScale <= 1) direction = 1;
        
        // Apply subtle zoom effect
        return prevScale + 0.005 * direction;
      });
    }, 50);
    
    return () => clearInterval(interval);
  }, []);

  return (
    <div
      className="fixed top-24 left-1/2 -translate-x-1/2 w-[600px] pointer-events-none transition-transform duration-200 ease-out"
      style={{
        transform: `translate(calc(-50% + ${horizontalOffset}px), ${verticalOffset}px)`,
      }}
    >
      <div className="bg-gray-900/70 backdrop-blur-sm rounded-lg shadow-2xl p-8 flex flex-col items-center border border-gray-800">
        <div className="relative" style={{overflow: 'hidden', padding: '0.5rem 1rem'}}>
          {/* Text with shine effect contained within the text characters */}
          <h1 
            className="text-5xl font-bold relative z-10"
            style={{
              transform: `scale(${scale})`,
              transition: 'transform 0.05s ease-in-out'
            }}
          >
            {/* Using a mask for the shine effect */}
            <span className="shine-text">
              Overley
            </span>
          </h1>
        </div>
        <p className="mt-4 text-gray-300 text-sm">Thinking...</p>
      </div>
      
      {/* Keyframes for animations */}
      <style>
        {`
          .shine-text {
            position: relative;
            background: linear-gradient(to right, #3b82f6, #8b5cf6, #6366f1);
            background-size: 200% auto;
            background-clip: text;
            -webkit-background-clip: text;
            color: transparent;
            -webkit-text-fill-color: transparent;
            animation: textShine 3s linear infinite;
          }
          
          .shine-text::before {
            content: 'Overley';
            position: absolute;
            top: 0;
            left: 0;
            width: 100%;
            height: 100%;
            background: linear-gradient(
              to right,
              transparent 0%,
              rgba(255, 255, 255, 0.4) 25%,
              rgba(255, 255, 255, 0.4) 30%,
              transparent 50%
            );
            background-size: 200% auto;
            -webkit-background-clip: text;
            background-clip: text;
            color: transparent;
            -webkit-text-fill-color: transparent;
            animation: shineMove 2s linear infinite;
          }
          
          @keyframes shineMove {
            0% { background-position: -100% 0; }
            100% { background-position: 200% 0; }
          }
          
          @keyframes textShine {
            to { background-position: 200% center; }
          }
        `}
      </style>
    </div>
  );
}
