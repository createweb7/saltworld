'use client';

import { useRef } from 'react';
import { useRise } from '@/components/site/shell';

// Lets a server-rendered home section use the scroll-in animation: any child
// with the "rise" class fades up as it enters the viewport.
export default function Reveal({ as: Tag = 'section', children, ...props }) {
  const ref = useRef(null);
  useRise(ref);
  return <Tag ref={ref} {...props}>{children}</Tag>;
}
