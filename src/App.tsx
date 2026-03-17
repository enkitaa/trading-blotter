import './App.css'
import { OrdersTable } from './components/OrdersTable'
import { MarketOrdersTable } from './components/MarketOrdersTable'
import { useOrders } from './hooks/useOrders'

function App() {
  const { orders, selectedOrder, selectOrder, selectedMarketOrders } = useOrders()

  const marketTitle =
    selectedOrder == null
      ? 'Select a Client or Algo order to view its market orders'
      : selectedOrder.level === 'CLIENT'
        ? `Showing MARKET orders for CLIENT ${selectedOrder.orderId} (${selectedMarketOrders.length})`
        : `Showing MARKET orders for ALGO ${selectedOrder.orderId} (${selectedMarketOrders.length})`

  return (
    <div className="appShell">
      <header className="topBar">
        <div className="topBarTitle">Trading Blotter (Demo)</div>
        <div className="topBarMeta">
          Rows: <strong>{orders.length}</strong> (CLIENT+ALGO) /{' '}
          <strong>{selectedMarketOrders.length}</strong> (selected MARKET)
        </div>
      </header>

      <main className="twoPanel">
        <OrdersTable
          rowData={orders}
          selectedOrderId={selectedOrder?.orderId ?? null}
          onSelectOrder={selectOrder}
        />
        <MarketOrdersTable rowData={selectedMarketOrders} title={marketTitle} />
      </main>
    </div>
  )
}

export default App
