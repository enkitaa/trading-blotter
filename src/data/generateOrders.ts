import type { Order, OrderLevel, OrderSide } from '../types/orderTypes'

type GenerateOrdersResult = {
  orders: Order[]
  clientAlgoOrders: Order[]
  marketOrders: Order[]
}

function randInt(min: number, max: number) {
  return Math.floor(Math.random() * (max - min + 1)) + min
}

function pickOne<T>(arr: readonly T[]): T {
  return arr[randInt(0, arr.length - 1)]!
}

function roundTo(value: number, decimals: number) {
  const p = 10 ** decimals
  return Math.round(value * p) / p
}

function toIsoDateTime(d: Date) {
  return d.toISOString()
}

function makeOrderBase(params: {
  orderId: number
  parentId?: number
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
  currency: string
  trader: string
  exchange: string
  product: string
  state: string
  created: string
  updated: string
  sentTime: string
  quantity: number
  doneQuantity: number
  price: number
  avgPrice: number
}): Order {
  const availableQuantity = params.quantity - params.doneQuantity
  const orderValue = roundTo(params.price * params.quantity, 2)
  const doneValue = roundTo(params.avgPrice * params.doneQuantity, 2)

  return {
    orderId: params.orderId,
    parentId: params.parentId,
    clientOrderId: params.clientOrderId,
    level: params.level,
    rejectReason: params.rejectReason,
    ric: params.ric,
    account: params.account,
    type: params.type,
    tif: params.tif,
    clientName: params.clientName,
    clientCode: params.clientCode,
    symbol: params.symbol,
    side: params.side,
    price: params.price,
    quantity: params.quantity,
    doneQuantity: params.doneQuantity,
    availableQuantity,
    avgPrice: params.avgPrice,
    orderValue,
    doneValue,
    currency: params.currency,
    trader: params.trader,
    exchange: params.exchange,
    product: params.product,
    state: params.state,
    created: params.created,
    updated: params.updated,
    sentTime: params.sentTime
  }
}

/**
 * Generates a realistic-ish 3-level order hierarchy:
 * CLIENT (50) -> ALGO (2 per client) -> MARKET (50 per algo) => ~5100 rows.
 *
 * We precompute derived fields (available qty, values) so the grids can render
 * without expensive per-cell calculations.
 */
export function generateOrders(): GenerateOrdersResult {
  const symbols = ['AAPL', 'MSFT', 'TSLA', 'AMZN', 'GOOG'] as const
  const sides = ['BUY', 'SELL', 'SHORT'] as const
  const exchanges = ['NASDAQ', 'NYSE', 'ARCA', 'BATS'] as const
  const traders = ['ALICE', 'BOB', 'CAROL', 'DAVE', 'ERIN'] as const
  const products = ['EQUITY', 'ETF'] as const
  const currency = 'USD'
  const algoTypes = ['VWAP', 'ICEBERG', 'TWAP'] as const
  const tifs = ['DAY', 'IOC', 'GTC'] as const

  const orders: Order[] = []
  const clientAlgoOrders: Order[] = []
  const marketOrders: Order[] = []

  let id = 1
  const now = Date.now()

  for (let c = 0; c < 50; c++) {
    const clientId = id++
    const clientCode = `CL${String(c + 1).padStart(3, '0')}`
    const clientName = `Client ${c + 1}`
    const symbol = pickOne(symbols)
    const side = pickOne(sides)
    const exchange = pickOne(exchanges)
    const trader = pickOne(traders)
    const product = pickOne(products)
    const account = `ACCT-${randInt(1000, 9999)}`
    const ric = `${symbol}.O`
    const tif = pickOne(tifs)

    const created = new Date(now - randInt(5, 120) * 60_000)
    const updated = new Date(created.getTime() + randInt(1, 20) * 60_000)
    const sentTime = new Date(created.getTime() + randInt(0, 60) * 1000)

    const clientQty = randInt(5_000, 50_000)
    const mid = (() => {
      // Simple symbol-based baseline for "realistic" clustering.
      const baseBySym: Record<(typeof symbols)[number], number> = {
        AAPL: 185,
        MSFT: 412,
        TSLA: 215,
        AMZN: 165,
        GOOG: 155
      }
      return baseBySym[symbol] + (Math.random() - 0.5) * 2.5
    })()
    const clientPx = roundTo(mid + (side === 'BUY' ? -0.05 : 0.05), 2)
    const clientDone = randInt(0, Math.floor(clientQty * 0.8))
    const clientAvg = roundTo(clientPx + (Math.random() - 0.5) * 0.08, 2)

    const clientState =
      clientDone === 0 ? 'NEW' : clientDone === clientQty ? 'FILLED' : 'PARTIALLY_FILLED'

    const clientOrder = makeOrderBase({
      orderId: clientId,
      level: 'CLIENT',
      clientOrderId: clientId,
      account,
      ric,
      tif,
      clientName,
      clientCode,
      symbol,
      side,
      currency,
      trader,
      exchange,
      product,
      state: clientState,
      created: toIsoDateTime(created),
      updated: toIsoDateTime(updated),
      sentTime: toIsoDateTime(sentTime),
      quantity: clientQty,
      doneQuantity: clientDone,
      price: clientPx,
      avgPrice: clientAvg
    })

    orders.push(clientOrder)
    clientAlgoOrders.push(clientOrder)

    // Client -> exactly 2 algo orders (as requested)
    const algoQty1 = randInt(Math.floor(clientQty * 0.35), Math.floor(clientQty * 0.55))
    const algoQty2 = clientQty - algoQty1
    const algoQtys = [algoQty1, algoQty2]

    for (let a = 0; a < 2; a++) {
      const algoId = id++
      const algoQty = algoQtys[a]!
      const algoDone = randInt(0, Math.min(algoQty, Math.floor(clientDone * 0.9)))
      const algoType = pickOne(algoTypes)
      const algoTif = pickOne(tifs)

      const algoCreated = new Date(created.getTime() + randInt(0, 5) * 60_000)
      const algoUpdated = new Date(algoCreated.getTime() + randInt(1, 15) * 60_000)
      const algoSent = new Date(algoCreated.getTime() + randInt(0, 30) * 1000)
      const algoPx = roundTo(clientPx + (Math.random() - 0.5) * 0.15, 2)
      const algoAvg = roundTo(algoPx + (Math.random() - 0.5) * 0.12, 2)

      const algoState =
        algoDone === 0 ? 'WORKING' : algoDone === algoQty ? 'FILLED' : 'PARTIALLY_FILLED'

      const algoOrder = makeOrderBase({
        orderId: algoId,
        parentId: clientId,
        level: 'ALGO',
        clientOrderId: clientId,
        account,
        ric,
        type: algoType,
        tif: algoTif,
        clientName,
        clientCode,
        symbol,
        side,
        currency,
        trader,
        exchange,
        product,
        state: algoState,
        created: toIsoDateTime(algoCreated),
        updated: toIsoDateTime(algoUpdated),
        sentTime: toIsoDateTime(algoSent),
        quantity: algoQty,
        doneQuantity: algoDone,
        price: algoPx,
        avgPrice: algoAvg
      })

      orders.push(algoOrder)
      clientAlgoOrders.push(algoOrder)

      // Algo -> exactly 50 market orders (as requested).
      // Child quantity constraint: each market qty <= remaining algo qty.
      let remaining = algoQty

      for (let m = 0; m < 50; m++) {
        const marketId = id++
        const isLast = m === 49

        const maxChild = Math.max(1, Math.min(remaining, Math.max(25, Math.floor(algoQty * 0.08))))
        const marketQty = isLast ? remaining : randInt(1, maxChild)
        remaining = Math.max(0, remaining - marketQty)

        const marketDone = randInt(0, marketQty)
        const marketCreated = new Date(algoCreated.getTime() + randInt(0, 10) * 60_000)
        const marketUpdated = new Date(marketCreated.getTime() + randInt(0, 10) * 60_000)
        const marketSent = new Date(marketCreated.getTime() + randInt(0, 20) * 1000)

        const slip = (Math.random() - 0.5) * 0.18
        const marketPx = roundTo(algoPx + slip, 2)
        const marketAvg = roundTo(marketPx + (Math.random() - 0.5) * 0.1, 2)

        const marketState =
          marketDone === 0
            ? pickOne(['NEW', 'WORKING'] as const)
            : marketDone === marketQty
              ? 'FILLED'
              : 'PARTIALLY_FILLED'

        // Keep rejectReason rare and simple for the demo.
        // (We don't generate CANCELLED in this mock, so avoid dead comparisons.)
        const rejectReason = Math.random() < 0.01 ? 'RISK_LIMIT' : undefined

        const marketOrder = makeOrderBase({
          orderId: marketId,
          parentId: algoId,
          level: 'MARKET',
          clientOrderId: clientId,
          account,
          ric,
          tif: algoTif,
          rejectReason,
          clientName,
          clientCode,
          symbol,
          side,
          currency,
          trader,
          exchange: pickOne(exchanges),
          product,
          state: marketState,
          created: toIsoDateTime(marketCreated),
          updated: toIsoDateTime(marketUpdated),
          sentTime: toIsoDateTime(marketSent),
          quantity: marketQty,
          doneQuantity: marketDone,
          price: marketPx,
          avgPrice: marketAvg
        })

        orders.push(marketOrder)
        marketOrders.push(marketOrder)
      }
    }
  }

  return { orders, clientAlgoOrders, marketOrders }
}