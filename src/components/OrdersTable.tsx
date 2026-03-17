import { useMemo } from 'react'
import { AgGridReact } from 'ag-grid-react'
import type { ColDef, RowClickedEvent } from 'ag-grid-community'
import type { Order } from '../types/orderTypes'

type Props = {
  rowData: Order[]
  selectedOrderId: number | null
  onSelectOrder: (order: Order) => void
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
 * Left panel blotter: CLIENT + ALGO orders.
 *
 * Why AG Grid:
 * - It virtualizes rows and columns, which keeps rendering fast for 1000s of rows.
 * - Built-in sorting/filtering/resizing reduces custom UI code (and demo complexity).
 */
export function OrdersTable({ rowData, selectedOrderId, onSelectOrder }: Props) {
  const autoGroupColumnDef = useMemo<ColDef<Order>>(
    () => ({
      headerName: 'Hierarchy',
      minWidth: 220,
      pinned: 'left',
      // Render a compact hierarchy label while still keeping the full row data in separate columns.
      valueGetter: (p) => {
        const o = p.data
        if (!o) return ''
        const prefix = o.level === 'CLIENT' ? 'CLIENT' : '  ALGO'
        return `${prefix}  •  ${o.clientCode}  •  ${o.symbol}  •  ${o.side}`
      }
    }),
    []
  )

  const columnDefs = useMemo<ColDef<Order>[]>(
    () => [
      // Sample blotter columns (typical interview expectation):
      { headerName: 'Order ID', field: 'orderId', width: 105, filter: 'agNumberColumnFilter' },
      {
        headerName: 'Client Order ID',
        field: 'clientOrderId',
        width: 125,
        filter: 'agNumberColumnFilter'
      },
      { headerName: 'Parent ID', field: 'parentId', width: 110, filter: 'agNumberColumnFilter' },
      { headerName: 'Reject Reason', field: 'rejectReason', width: 140, filter: true },
      { headerName: 'Symbol', field: 'symbol', width: 95, filter: true },
      { headerName: 'RIC', field: 'ric', width: 95, filter: true },
      { headerName: 'Exchange', field: 'exchange', width: 110, filter: true },
      { headerName: 'Product', field: 'product', width: 105, filter: true },
      { headerName: 'Trader', field: 'trader', width: 105, filter: true },
      { headerName: 'Client Name', field: 'clientName', minWidth: 160, filter: true },
      { headerName: 'Client Code', field: 'clientCode', width: 110, filter: true },
      { headerName: 'Account', field: 'account', width: 115, filter: true },
      { headerName: 'Side', field: 'side', width: 95, filter: true },
      { headerName: 'Type', field: 'type', width: 110, filter: true },
      { headerName: 'TIF', field: 'tif', width: 90, filter: true },
      { headerName: 'State', field: 'state', width: 150, filter: true },
      {
        headerName: 'Quantity',
        field: 'quantity',
        width: 120,
        filter: 'agNumberColumnFilter',
        valueFormatter: (p) => formatNumber(p.value ?? 0)
      },
      {
        headerName: 'Done Quantity',
        field: 'doneQuantity',
        width: 120,
        filter: 'agNumberColumnFilter',
        valueFormatter: (p) => formatNumber(p.value ?? 0)
      },
      {
        headerName: 'Available Quantity',
        field: 'availableQuantity',
        width: 145,
        filter: 'agNumberColumnFilter',
        valueFormatter: (p) => formatNumber(p.value ?? 0)
      },
      {
        headerName: 'Done Percent',
        width: 120,
        filter: 'agNumberColumnFilter',
        valueGetter: (p) => {
          const q = p.data?.quantity ?? 0
          const d = p.data?.doneQuantity ?? 0
          return q > 0 ? (d / q) * 100 : 0
        },
        valueFormatter: (p) =>
          new Intl.NumberFormat(undefined, { maximumFractionDigits: 1 }).format(p.value ?? 0) +
          '%'
      },
      {
        headerName: 'Order Value',
        field: 'orderValue',
        width: 130,
        filter: 'agNumberColumnFilter',
        valueFormatter: (p) => formatPrice(p.value ?? 0)
      },
      {
        headerName: 'Done Value',
        field: 'doneValue',
        width: 120,
        filter: 'agNumberColumnFilter',
        valueFormatter: (p) => formatPrice(p.value ?? 0)
      },
      {
        headerName: 'Price',
        field: 'price',
        width: 110,
        filter: 'agNumberColumnFilter',
        valueFormatter: (p) => formatPrice(p.value ?? 0)
      },
      {
        headerName: 'Average Price',
        field: 'avgPrice',
        width: 120,
        filter: 'agNumberColumnFilter',
        valueFormatter: (p) => formatPrice(p.value ?? 0)
      },
      { headerName: 'Currency', field: 'currency', width: 95, filter: true },
      { headerName: 'Created', field: 'created', minWidth: 190, filter: true },
      { headerName: 'Updated', field: 'updated', minWidth: 190, filter: true },
      { headerName: 'Sent Time', field: 'sentTime', minWidth: 190, filter: true }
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

  const onRowClicked = (e: RowClickedEvent<Order>) => {
    if (e.data) onSelectOrder(e.data)
  }

  return (
    <div className="panel">
      <div className="panelHeader">
        <div className="panelTitle">Orders</div>
        <div className="panelSubtitle">Client + Algo (select a row)</div>
      </div>

      <div className="ag-theme-alpine blotterGrid" style={{ height: 500 }}>
        <AgGridReact<Order>
          rowData={rowData}
          columnDefs={columnDefs}
          // Ensures Algo orders always appear under their Client order.
          // This also scales well: tree rendering is virtualized like normal rows.
          treeData
          getDataPath={(d) => (d.level === 'CLIENT' ? [String(d.orderId)] : [String(d.parentId), String(d.orderId)])}
          groupDefaultExpanded={1}
          autoGroupColumnDef={autoGroupColumnDef}
          defaultColDef={defaultColDef}
          getRowId={(p) => String(p.data.orderId)}
          rowSelection="single"
          suppressRowClickSelection={false}
          onRowClicked={onRowClicked}
          animateRows={false}
          rowBuffer={20}
          getRowClass={(p) => {
            if (!p.data) return ''
            const selected = p.data.orderId === selectedOrderId ? 'is-selected' : ''
            const lvl = p.data.level === 'CLIENT' ? 'row-client' : 'row-algo'
            return `${lvl} ${selected}`.trim()
          }}
        />
      </div>
    </div>
  )
}

