import { useMemo, useState } from 'react'
import { generateOrders } from '../data/generateOrders'
import type { Order } from '../types/orderTypes'

type UseOrdersResult = {
  // Left grid data (CLIENT + ALGO)
  orders: Order[]
  // Full market order universe (right grid is filtered from this)
  marketOrders: Order[]
  selectedOrder: Order | null
  selectedMarketOrders: Order[]
  selectOrder: (order: Order | null) => void
}

/**
 * Centralized "blotter state":
 * - Generates stable mock data once
 * - Precomputes parent->children relationships for fast filtering
 * - Exposes a small API (selectOrder) so the UI stays simple
 *
 * Performance notes:
 * - AG Grid is already virtualized; the main win here is avoiding O(N) scans
 *   on every selection by building lookup maps once.
 */
export function useOrders(): UseOrdersResult {
  const { clientAlgoOrders, marketOrders } = useMemo(() => generateOrders(), [])
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null)

  const algoIdsByClientId = useMemo(() => {
    const map = new Map<number, number[]>()
    for (const o of clientAlgoOrders) {
      if (o.level !== 'ALGO' || o.parentId == null) continue
      const list = map.get(o.parentId) ?? []
      list.push(o.orderId)
      map.set(o.parentId, list)
    }
    return map
  }, [clientAlgoOrders])

  const marketOrdersByAlgoId = useMemo(() => {
    const map = new Map<number, Order[]>()
    for (const o of marketOrders) {
      if (o.parentId == null) continue
      const list = map.get(o.parentId) ?? []
      list.push(o)
      map.set(o.parentId, list)
    }
    return map
  }, [marketOrders])

  const selectedMarketOrders = useMemo(() => {
    if (!selectedOrder) return []

    // Filtering rules:
    // - CLIENT: all markets for all algos under that client
    // - ALGO: all markets directly under that algo
    if (selectedOrder.level === 'ALGO') {
      return marketOrdersByAlgoId.get(selectedOrder.orderId) ?? []
    }

    if (selectedOrder.level === 'CLIENT') {
      const algoIds = algoIdsByClientId.get(selectedOrder.orderId) ?? []
      if (algoIds.length === 0) return []

      const out: Order[] = []
      for (const algoId of algoIds) {
        const markets = marketOrdersByAlgoId.get(algoId)
        if (markets?.length) out.push(...markets)
      }
      return out
    }

    return []
  }, [algoIdsByClientId, marketOrdersByAlgoId, selectedOrder])

  return {
    orders: clientAlgoOrders,
    marketOrders,
    selectedOrder,
    selectedMarketOrders,
    selectOrder: setSelectedOrder
  }
}

