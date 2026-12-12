'use client';
// src/components/motion/MotionPrimitives.tsx
// Reusable, GPU-accelerated Framer Motion primitives (strict TS, reducedMotion="user")

import type { ReactNode } from 'react';
import {
  AnimatePresence,
  MotionConfig,
  motion,
  type Transition,
  type Variants,
} from 'framer-motion';

export const SMOOTH_EASE = [0.22, 1, 0.36, 1] as const;

export const POP_SPRING: Transition = {
  type: 'spring',
  stiffness: 320,
  damping: 24,
};

export const DEFAULT_VIEWPORT = {
  once: true,
  amount: 0.2,
} as const;

export type FadeDirection = 'up' | 'down' | 'left' | 'right' | 'none';

function getDirectionOffset(direction: FadeDirection, distance: number): { x: number; y: number } {
  switch (direction) {
    case 'up':
      return { x: 0, y: distance };
    case 'down':
      return { x: 0, y: -distance };
    case 'left':
      return { x: distance, y: 0 };
    case 'right':
      return { x: -distance, y: 0 };
    case 'none':
    default:
      return { x: 0, y: 0 };
  }
}

export interface MotionProviderProps {
  children: ReactNode;
}

export function MotionProvider({ children }: MotionProviderProps) {
  return <MotionConfig reducedMotion="user">{children}</MotionConfig>;
}

export interface FadeInProps {
  children: ReactNode;
  direction?: FadeDirection;
  delay?: number;
  duration?: number;
  distance?: number;
  immediate?: boolean;
  className?: string;
}

export function FadeIn({
  children,
  direction = 'up',
  delay = 0,
  duration = 0.5,
  distance = 20,
  immediate = false,
  className,
}: FadeInProps) {
  const { x, y } = getDirectionOffset(direction, distance);
  const initial = { opacity: 0, x, y };
  const target = { opacity: 1, x: 0, y: 0 };
  const transition: Transition = { duration, delay, ease: SMOOTH_EASE };

  if (immediate) {
    return (
      <motion.div
        initial={initial}
        animate={target}
        transition={transition}
        className={className}
      >
        {children}
      </motion.div>
    );
  }

  return (
    <motion.div
      initial={initial}
      whileInView={target}
      viewport={DEFAULT_VIEWPORT}
      transition={transition}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export interface PopInProps {
  children: ReactNode;
  delay?: number;
  initialScale?: number;
  immediate?: boolean;
  hoverLift?: boolean;
  className?: string;
}

export function PopIn({
  children,
  delay = 0,
  initialScale = 0.92,
  immediate = false,
  hoverLift = false,
  className,
}: PopInProps) {
  const initial = { opacity: 0, scale: initialScale };
  const target = { opacity: 1, scale: 1 };
  const transition: Transition = { ...POP_SPRING, delay };
  const whileHover = hoverLift ? { y: -4, scale: 1.02 } : undefined;

  if (immediate) {
    return (
      <motion.div
        initial={initial}
        animate={target}
        whileHover={whileHover}
        transition={transition}
        className={className}
      >
        {children}
      </motion.div>
    );
  }

  return (
    <motion.div
      initial={initial}
      whileInView={target}
      whileHover={whileHover}
      viewport={DEFAULT_VIEWPORT}
      transition={transition}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export interface StaggerContainerProps {
  children: ReactNode;
  staggerChildren?: number;
  delayChildren?: number;
  immediate?: boolean;
  className?: string;
}

export function StaggerContainer({
  children,
  staggerChildren = 0.08,
  delayChildren = 0,
  immediate = false,
  className,
}: StaggerContainerProps) {
  const variants: Variants = {
    hidden: {},
    visible: {
      transition: {
        staggerChildren,
        delayChildren,
      },
    },
  };

  if (immediate) {
    return (
      <motion.div
        variants={variants}
        initial="hidden"
        animate="visible"
        className={className}
      >
        {children}
      </motion.div>
    );
  }

  return (
    <motion.div
      variants={variants}
      initial="hidden"
      whileInView="visible"
      viewport={DEFAULT_VIEWPORT}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export interface StaggerItemProps {
  children: ReactNode;
  direction?: FadeDirection;
  distance?: number;
  duration?: number;
  pop?: boolean;
  initialScale?: number;
  hoverY?: number;
  className?: string;
}

export function StaggerItem({
  children,
  direction = 'up',
  distance = 18,
  duration = 0.45,
  pop = false,
  initialScale = 0.95,
  hoverY,
  className,
}: StaggerItemProps) {
  const { x, y } = getDirectionOffset(direction, distance);

  const variants: Variants = pop
    ? {
        hidden: { opacity: 0, scale: initialScale, y: 12 },
        visible: {
          opacity: 1,
          scale: 1,
          y: 0,
          transition: POP_SPRING,
        },
      }
    : {
        hidden: { opacity: 0, x, y },
        visible: {
          opacity: 1,
          x: 0,
          y: 0,
          transition: { duration, ease: SMOOTH_EASE },
        },
      };

  return (
    <motion.div
      variants={variants}
      whileHover={hoverY !== undefined ? { y: hoverY } : undefined}
      transition={{ duration: 0.2, ease: SMOOTH_EASE }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export interface FloatingElementProps {
  children: ReactNode;
  amplitude?: number;
  duration?: number;
  delay?: number;
  className?: string;
}

export function FloatingElement({
  children,
  amplitude = 8,
  duration = 5.5,
  delay = 0,
  className,
}: FloatingElementProps) {
  return (
    <motion.div
      animate={{ y: [0, -amplitude, 0] }}
      transition={{
        duration,
        delay,
        repeat: Infinity,
        ease: 'easeInOut',
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export interface FadePresenceProps {
  children: ReactNode;
  mode?: 'sync' | 'popLayout' | 'wait';
}

export function FadePresence({ children, mode = 'popLayout' }: FadePresenceProps) {
  return (
    <AnimatePresence mode={mode} initial={false}>
      {children}
    </AnimatePresence>
  );
}

export interface TapScaleProps {
  children: ReactNode;
  scale?: number;
  className?: string;
}

export function TapScale({ children, scale = 0.97, className }: TapScaleProps) {
  return (
    <motion.div
      whileTap={{ scale }}
      transition={{ duration: 0.12, ease: SMOOTH_EASE }}
      className={className}
    >
      {children}
    </motion.div>
  );
}
