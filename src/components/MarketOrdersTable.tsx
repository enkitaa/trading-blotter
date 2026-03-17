import { useMemo } from 'react'
import { AgGridReact } from 'ag-grid-react'
import type { ColDef } from 'ag-grid-community'
import type { Order } from '../types/orderTypes'

type Props = {
  rowData: Order[]
  title: string
}

function formatNumber(n: number) {
  return new Intl.NumberFormat(undefined, { maximumFractionDigits: 0 }).format(n)
}

function formatPrice(n: number) {
  return new Intl.NumberFormat(undefined, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  }).format(n)
}

/**
 * Right panel: MARKET orders filtered by the selected CLIENT/ALGO.
 *
 * Filtering is NOT done with AG Grid row filtering here; instead we pass a new
 * (already filtered) rowData array from the hook. This keeps grid work small and
 * makes the selection logic very explicit for demos.
 */
export function MarketOrdersTable({ rowData, title }: Props) {
  const columnDefs = useMemo<ColDef<Order>[]>(
    () => [
      { headerName: 'Order ID', field: 'orderId', width: 110, filter: 'agNumberColumnFilter' },
      { headerName: 'Symbol', field: 'symbol', width: 95, filter: true },
      { headerName: 'Side', field: 'side', width: 95, filter: true },
      {
        headerName: 'Price',
        field: 'price',
        width: 110,
        filter: 'agNumberColumnFilter',
        valueFormatter: (p) => formatPrice(p.value ?? 0)
      },
      {
        headerName: 'Quantity',
        field: 'quantity',
        width: 120,
        filter: 'agNumberColumnFilter',
        valueFormatter: (p) => formatNumber(p.value ?? 0)
      },
      {
        headerName: 'Avg Price',
        field: 'avgPrice',
        width: 120,
        filter: 'agNumberColumnFilter',
        valueFormatter: (p) => formatPrice(p.value ?? 0)
      },
      { headerName: 'Exchange', field: 'exchange', width: 110, filter: true },
      { headerName: 'State', field: 'state', width: 150, filter: true },
      { headerName: 'Created', field: 'created', minWidth: 190, filter: true }
    ],
    []
  )

  const defaultColDef = useMemo<ColDef<Order>>(
    () => ({
      sortable: true,
      resizable: true,
      filter: true
    }),
    []
  )

  return (
    <div className="panel">
      <div className="panelHeader">
        <div className="panelTitle">Market Orders</div>
        <div className="panelSubtitle">{title}</div>
      </div>

      <div className="ag-theme-alpine blotterGrid" style={{ height: 500 }}>
        <AgGridReact<Order>
          rowData={rowData}
          columnDefs={columnDefs}
          defaultColDef={defaultColDef}
          getRowId={(p) => String(p.data.orderId)}
          animateRows={false}
          rowBuffer={20}
        />
      </div>
    </div>
  )
}

