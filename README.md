## Trading Blotter Demo (React + TypeScript + Vite + AG Grid)

### Overview

This project implements a **high‑performance trading blotter** suitable for a live demo and technical interview:

- **Tech stack**: React, TypeScript, Vite, AG Grid (Community)
- **Domain**: 3‑level order hierarchy  
  `Client Order → Algo Order → Market Order`
- **Scale**: ~5100 orders (50 client, 100 algo, 5000 market)
- **Goal**: Show how to design for **performance, clarity, and explainability** under trading‑style load.

### Running the app

- **Install dependencies**:

  ```bash
  npm install
  ```

- **Start dev server**:

  ```bash
  npm run dev
  ```

- **Build for production**:

  ```bash
  npm run build
  ```

> Note: Vite 8 recommends Node.js **20.19+ or 22.12+**. The app still works on slightly older 20.x, but upgrading is advised.

### Folder structure (blotter‑specific)

- `src/types/orderTypes.ts` – `Order` / enums, including sample blotter columns (client order id, parent id, RIC, TIF, etc.)
- `src/data/generateOrders.ts` – mock data generator (~5100 rows, realistic prices/qtys, hierarchy + quantity constraints).
- `src/hooks/useOrders.ts` – central state:
  - generates data once
  - precomputes lookup maps (client → algoIds, algoId → market orders)
  - exposes `orders`, `marketOrders`, `selectedOrder`, `selectedMarketOrders`, `selectOrder`.
- `src/components/OrdersTable.tsx` – left grid (Client + Algo):
  - AG Grid **Tree Data** so algo orders are always under the correct client, even when sorted/filtered.
  - Sample columns: Order ID, Client Order ID, Parent ID, Reject Reason, Symbol, RIC, Exchange, Product, Trader, Client Name/Code, Account, Side, Type, TIF, State, Quantity, Done Quantity, Available Quantity, Done Percent, Order Value, Done Value, Price, Average Price, Currency, Created/Updated/Sent Time.
- `src/components/MarketOrdersTable.tsx` – right grid (Market orders only, filtered by selection).
- `src/App.tsx` – two‑panel layout and wiring between tables.
- `src/main.tsx` – AG Grid module registration and global styles import.

### Data model & hierarchy

- **Order interface** (`src/types/orderTypes.ts`):
  - `level`: `"CLIENT" | "ALGO" | "MARKET"`
  - `orderId`, optional `parentId`, and denormalized `clientOrderId`.
  - Core trading fields: `clientName`, `clientCode`, `symbol`, `side`, `price`, `quantity`, `doneQuantity`, `availableQuantity`, `avgPrice`, `orderValue`, `doneValue`, `currency`, `trader`, `exchange`, `product`, `state`, `created`, `updated`, `sentTime`.
  - Extra sample fields: `rejectReason?`, `ric?`, `account?`, `type?`, `tif?`.

- **Generation rules** (`generateOrders`):
  - 50 client orders → each has **2 algo orders**.
  - Each algo order has **50 market orders**.
  - Child quantities are generated so that:
    - algo quantities partition the client quantity,
    - market quantities sum to the algo quantity,
    - each child’s quantity ≤ current parent remaining quantity.
  - Prices and averages are slightly randomized around a symbol‑specific baseline to look realistic.

### Interaction & filtering logic

- **Selection behavior** (implemented in `useOrders`):
  - When a **Client** row is selected in the left table:
    - collect all its child algo ids, then aggregate all of their market orders.
  - When an **Algo** row is selected:
    - show market orders whose `parentId` equals that algo’s `orderId`.
  - Right table is fed a pre‑filtered array (`selectedMarketOrders`) rather than using grid‑side row filters.

- **Performance considerations**:
  - `generateOrders()` runs **once** (memoized) – avoids regenerating thousands of rows on each render.
  - Maps (`clientId → algoIds`, `algoId → marketOrders`) are precomputed so selection is **O(children)**, not O(totalRows).
  - AG Grid gives **virtualized rendering**, column resizing, sorting, and text/number filtering out‑of‑the‑box.

### Layout & UX

- **Two‑panel layout** (`App.tsx`):

  - Left: **OrdersTable** – Client + Algo orders with tree hierarchy.
  - Right: **MarketOrdersTable** – Market orders filtered to the selected Client/Algo.

- **Styling highlights**:
  - `ag-theme-alpine` with a custom dark shell (`src/index.css`, `src/App.css`).
  - Fixed grid height (~500px) for a stable demo.
  - Subtle row classes to distinguish Client vs Algo rows and a visible selected row highlight.

