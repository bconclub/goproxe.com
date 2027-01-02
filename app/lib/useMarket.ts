'use client'

import { useEffect, useLayoutEffect, useState } from 'react'
import { detectMarket, type Market } from './market'

const useIsoLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect

/**
 * Rupees in India, dollars everywhere else; the page itself is the same. The
 * server cannot know, so prices stay hidden (but in the HTML) until `ready`:
 * nobody sees rupees turn into dollars.
 */
export function useMarket(): { market: Market; india: boolean; ready: boolean } {
  const [market, setMarket] = useState<Market>('inr')
  const [ready, setReady] = useState(false)
  useIsoLayoutEffect(() => {
    setMarket(detectMarket())
    setReady(true)
  }, [])
  return { market, india: market === 'inr', ready }
}
