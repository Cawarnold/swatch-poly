import { useEffect, useMemo } from 'react';
import * as THREE from 'three';

interface SpriteBadgeProps {
  position: [number, number, number];
  text: string;
  subText?: string;
  dotColor?: string;
  bgColor?: string;
  borderColor?: string;
  textColor?: string;
  subTextColor?: string;
  scale?: number;
  compact?: boolean;
}

const NOOP_RAYCAST = () => {};

export function SpriteBadge({
  position,
  text,
  subText,
  dotColor,
  bgColor = 'rgba(15, 23, 42, 0.9)',
  borderColor = 'rgba(255, 255, 255, 0.3)',
  textColor = '#ffffff',
  subTextColor = '#fcd34d',
  scale = 1,
  compact = false,
}: SpriteBadgeProps) {
  const { texture, aspect } = useMemo(() => {
    const canvas = document.createElement('canvas');
    const height = 96;
    const ctx = canvas.getContext('2d')!;

    const fontMain = compact
      ? '700 46px system-ui, -apple-system, sans-serif'
      : '700 38px system-ui, -apple-system, sans-serif';
    const fontSub = '600 34px system-ui, -apple-system, sans-serif';

    ctx.font = fontMain;
    const textWidth = ctx.measureText(text).width;
    let subWidth = 0;
    if (subText) {
      ctx.font = fontSub;
      subWidth = ctx.measureText(subText).width + 16;
    }

    const padX = compact ? 26 : 30;
    const dotSpace = dotColor ? 34 : 0;
    const contentWidth = dotSpace + textWidth + subWidth;
    const width = Math.max(compact ? 92 : 160, Math.ceil(contentWidth + padX * 2));

    canvas.width = width;
    canvas.height = height;

    const r = compact ? 22 : height / 2 - 6;
    ctx.clearRect(0, 0, width, height);

    // Pill background
    ctx.beginPath();
    ctx.roundRect(4, 6, width - 8, height - 12, r);
    ctx.fillStyle = bgColor;
    ctx.fill();

    // Subtle border
    ctx.lineWidth = 4;
    ctx.strokeStyle = borderColor;
    ctx.stroke();

    let cursorX = (width - contentWidth) / 2;
    const centerY = height / 2 + 2;

    if (dotColor) {
      ctx.beginPath();
      ctx.arc(cursorX + 10, height / 2, 10, 0, Math.PI * 2);
      ctx.fillStyle = dotColor;
      ctx.fill();
      cursorX += dotSpace;
    }

    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';
    ctx.font = fontMain;
    ctx.fillStyle = textColor;
    ctx.fillText(text, cursorX, centerY);
    cursorX += textWidth;

    if (subText) {
      ctx.font = fontSub;
      ctx.fillStyle = subTextColor;
      ctx.fillText(subText, cursorX + 16, centerY);
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.minFilter = THREE.LinearFilter;
    tex.magFilter = THREE.LinearFilter;
    tex.needsUpdate = true;

    return { texture: tex, aspect: width / height };
  }, [text, subText, dotColor, bgColor, borderColor, textColor, subTextColor, compact]);

  useEffect(() => {
    return () => {
      texture.dispose();
    };
  }, [texture]);

  const spriteHeight = (compact ? 0.34 : 0.38) * scale;
  const spriteWidth = spriteHeight * aspect;

  return (
    <sprite
      position={position}
      scale={[spriteWidth, spriteHeight, 1]}
      renderOrder={20}
      raycast={NOOP_RAYCAST}
    >
      <spriteMaterial
        map={texture}
        transparent
        depthTest={false}
        depthWrite={false}
      />
    </sprite>
  );
}
