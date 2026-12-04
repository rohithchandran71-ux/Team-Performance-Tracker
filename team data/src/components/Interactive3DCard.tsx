import React, { useRef } from 'react';

interface Interactive3DCardProps {
  children: React.ReactNode;
  className?: string;
  id?: string;
  maxTilt?: number;
  depth?: number;
  enableGlare?: boolean;
  scrollTiltMultiplier?: number;
  onClick?: (e: React.MouseEvent<HTMLDivElement>) => void;
}

export const Interactive3DCard: React.FC<Interactive3DCardProps> = ({
  children,
  className = '',
  id,
  maxTilt = 6,
  enableGlare = true,
  onClick,
}) => {
  const cardRef = useRef<HTMLDivElement>(null);
  const glareRef = useRef<HTMLDivElement>(null);
  const isMouseDownRef = useRef(false);
  const rafIdRef = useRef<number | null>(null);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    // If mouse button is held down (clicking), don't shift the transform so click doesn't misfire
    if (isMouseDownRef.current) return;

    const card = cardRef.current;
    if (!card) return;

    if (rafIdRef.current) {
      cancelAnimationFrame(rafIdRef.current);
    }

    const rect = card.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    const centerX = rect.width / 2;
    const centerY = rect.height / 2;

    const tiltX = -((y - centerY) / centerY) * maxTilt;
    const tiltY = ((x - centerX) / centerX) * maxTilt;

    rafIdRef.current = requestAnimationFrame(() => {
      if (!cardRef.current || isMouseDownRef.current) return;
      cardRef.current.style.transform = `perspective(1000px) rotateX(${tiltX.toFixed(1)}deg) rotateY(${tiltY.toFixed(1)}deg)`;

      if (enableGlare && glareRef.current) {
        const glareX = (x / rect.width) * 100;
        const glareY = (y / rect.height) * 100;
        glareRef.current.style.opacity = '0.1';
        glareRef.current.style.background = `radial-gradient(circle at ${glareX}% ${glareY}%, rgba(255, 255, 255, 0.4) 0%, rgba(255, 255, 255, 0) 70%)`;
      }
    });
  };

  const handleMouseEnter = () => {
    if (cardRef.current) {
      cardRef.current.style.transition = 'transform 0.1s ease-out';
    }
  };

  const handleMouseLeave = () => {
    isMouseDownRef.current = false;
    if (rafIdRef.current) {
      cancelAnimationFrame(rafIdRef.current);
    }
    if (cardRef.current) {
      cardRef.current.style.transition = 'transform 0.25s ease-out';
      cardRef.current.style.transform = 'perspective(1000px) rotateX(0deg) rotateY(0deg)';
    }
    if (glareRef.current) {
      glareRef.current.style.opacity = '0';
    }
  };

  const handleMouseDown = () => {
    isMouseDownRef.current = true;
  };

  const handleMouseUp = () => {
    isMouseDownRef.current = false;
  };

  const handleClick = (e: React.MouseEvent<HTMLDivElement>) => {
    // If the click originated from an explicit button, link, or input inside the card, let the button handle it
    const target = e.target as HTMLElement;
    if (target && target.closest('button, a, input, select, textarea, [role="button"]')) {
      return;
    }
    if (onClick) {
      onClick(e);
    }
  };

  return (
    <div
      id={id}
      onClick={handleClick}
      onMouseMove={handleMouseMove}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      onMouseDown={handleMouseDown}
      onMouseUp={handleMouseUp}
      className={`relative ${className}`}
    >
      <div
        ref={cardRef}
        className="w-full h-full relative"
        style={{
          transform: 'perspective(1000px) rotateX(0deg) rotateY(0deg)',
          transition: 'transform 0.2s ease-out',
        }}
      >
        {children}

        {/* Dynamic Specular 3D Glare (purely decorative, pointer-events disabled) */}
        {enableGlare && (
          <div
            ref={glareRef}
            className="absolute inset-0 rounded-3xl pointer-events-none transition-opacity duration-200 overflow-hidden opacity-0 z-0"
          />
        )}
      </div>
    </div>
  );
};
