'use client';

import { useEffect } from 'react';
import { trackSale } from '@/lib/tracking';

/** Reports a paid sale to the marketing tags when the success page opens. */
export default function TrackSale({ id, value, kind }) {
  useEffect(() => { trackSale({ id, value, kind }); }, [id, value, kind]);
  return null;
}
