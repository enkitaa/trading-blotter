export type OrderLevel = 'CLIENT' | 'ALGO' | 'MARKET'

export type OrderSide = 'BUY' | 'SELL' | 'SHORT'

export interface Order {
  orderId: number
  parentId?: number
  /**
   * Convenience denormalization used by typical blotters:
   * - CLIENT: equals orderId
   * - ALGO: equals parent client orderId
   * - MARKET: equals the ancestor client orderId
   */
  clientOrderId: number
  level: OrderLevel

  rejectReason?: string
  ric?: string
  account?: string
  type?: string
  tif?: string

  clientName: string
  clientCode: string
  symbol: string
  side: OrderSide

  price: number
  quantity: number
  doneQuantity: number
  availableQuantity: number
  avgPrice: number
  orderValue: number
  doneValue: number
  currency: string
  trader: string
  exchange: string
  product: string
  state: string
  created: string
  updated: string
  sentTime: string
}

