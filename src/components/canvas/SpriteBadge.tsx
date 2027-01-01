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
  shape?: 'pill' | 'shield';
  unitSlots?: { used: number; capacity: number };
  isConnected?: boolean;
}

const NOOP_RAYCAST = () => {};

function drawShieldPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
) {
  const cx = x + w / 2;
  const shoulderY = y + h * 0.12;
  const midY = y + h * 0.54;
  ctx.beginPath();
  ctx.moveTo(cx, y);
  ctx.quadraticCurveTo(x + w * 0.78, y + h * 0.02, x + w, shoulderY);
  ctx.lineTo(x + w, midY);
  ctx.quadraticCurveTo(x + w * 0.95, y + h * 0.84, cx, y + h);
  ctx.quadraticCurveTo(x + w * 0.05, y + h * 0.84, x, midY);
  ctx.lineTo(x, shoulderY);
  ctx.quadraticCurveTo(x + w * 0.22, y + h * 0.02, cx, y);
  ctx.closePath();
}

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
  shape = 'pill',
  unitSlots,
  isConnected = false,
}: SpriteBadgeProps) {
  const usedSlots = unitSlots?.used;
  const totalSlots = unitSlots?.capacity;

  const { texture, aspect, hasSlotRow } = useMemo(() => {
    const canvas = document.createElement('canvas');
    const isShield = shape === 'shield';
    const showSlots = !isShield && typeof totalSlots === 'number' && totalSlots > 0;
    const height = isShield ? 116 : showSlots ? 124 : 96;
    const ctx = canvas.getContext('2d')!;

    if (isShield) {
      const fontMain = '800 44px system-ui, -apple-system, sans-serif';
      ctx.font = fontMain;
      const textWidth = ctx.measureText(text).width;
      const width = Math.max(104, Math.ceil(textWidth + 52));
      canvas.width = width;
      canvas.height = height;
      ctx.clearRect(0, 0, width, height);

      // Outer heraldic shield silhouette
      drawShieldPath(ctx, 7, 6, width - 14, height - 12);
      ctx.fillStyle = bgColor;
      ctx.fill();

      // Bold defensive shield rim
      ctx.lineWidth = 6;
      ctx.strokeStyle = borderColor;
      ctx.stroke();

      // Subtle inner highlight rim for shield depth
      drawShieldPath(ctx, 14, 13, width - 28, height - 26);
      ctx.lineWidth = 2;
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.28)';
      ctx.stroke();

      ctx.textBaseline = 'middle';
      ctx.textAlign = 'center';
      ctx.font = fontMain;
      ctx.fillStyle = textColor;
      ctx.fillText(text, width / 2, height * 0.46);

      const tex = new THREE.CanvasTexture(canvas);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.minFilter = THREE.LinearFilter;
      tex.magFilter = THREE.LinearFilter;
      tex.needsUpdate = true;

      return { texture: tex, aspect: width / height, hasSlotRow: false };
    }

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
    const linkSpace = isConnected ? 38 : 0;
    const contentWidth = dotSpace + linkSpace + textWidth + subWidth;
    const slotsWidth = showSlots ? totalSlots * 26 + 20 : 0;
    const width = Math.max(
      compact ? 92 : 160,
      Math.ceil(Math.max(contentWidth, slotsWidth) + padX * 2),
    );

    canvas.width = width;
    canvas.height = height;

    const r = compact ? 22 : showSlots ? 30 : height / 2 - 6;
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
    const textRowY = showSlots ? 46 : height / 2 + 2;

    if (dotColor) {
      ctx.beginPath();
      ctx.arc(cursorX + 10, textRowY - 2, 10, 0, Math.PI * 2);
      ctx.fillStyle = dotColor;
      ctx.fill();
      cursorX += dotSpace;
    }

    // Crisp interlocking trade-network link icon when connected to Capital
    if (isConnected) {
      ctx.save();
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 4.5;
      ctx.lineCap = 'round';
      // Left ring
      ctx.beginPath();
      ctx.roundRect(cursorX + 2, textRowY - 10, 16, 14, 7);
      ctx.stroke();
      // Right interlocked ring
      ctx.beginPath();
      ctx.roundRect(cursorX + 12, textRowY - 4, 16, 14, 7);
      ctx.stroke();
      ctx.restore();
      cursorX += linkSpace;
    }

    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';
    ctx.font = fontMain;
    ctx.fillStyle = textColor;
    ctx.fillText(text, cursorX, textRowY);
    cursorX += textWidth;

    if (subText) {
      ctx.font = fontSub;
      ctx.fillStyle = subTextColor;
      ctx.fillText(subText, cursorX + 16, textRowY);
    }

    // Polytopia-style unit capacity dots row (filled = active unit, hollow = free slot)
    if (showSlots) {
      const filled = Math.min(usedSlots ?? 0, totalSlots);
      const spacing = 24;
      const startX = width / 2 - ((totalSlots - 1) * spacing) / 2;
      const dotY = 92;

      for (let i = 0; i < totalSlots; i++) {
        ctx.beginPath();
        ctx.arc(startX + i * spacing, dotY, 7, 0, Math.PI * 2);
        if (i < filled) {
          ctx.fillStyle = '#f8fafc';
          ctx.fill();
        } else {
          ctx.lineWidth = 3;
          ctx.strokeStyle = 'rgba(203, 213, 225, 0.7)';
          ctx.stroke();
        }
      }
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.minFilter = THREE.LinearFilter;
    tex.magFilter = THREE.LinearFilter;
    tex.needsUpdate = true;

    return { texture: tex, aspect: width / height, hasSlotRow: showSlots };
  }, [
    text,
    subText,
    dotColor,
    bgColor,
    borderColor,
    textColor,
    subTextColor,
    compact,
    shape,
    usedSlots,
    totalSlots,
    isConnected,
  ]);

  useEffect(() => {
    return () => {
      texture.dispose();
    };
  }, [texture]);

  const spriteHeight =
    (shape === 'shield' ? 0.42 : compact ? 0.34 : hasSlotRow ? 0.48 : 0.38) * scale;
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
