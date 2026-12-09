import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import DashboardLayout from "../layouts/DashboardLayout";
import Dashboard from "../pages/Dashboard";
import Orders from "@/pages/Orders";
import MenuManagement from "@/pages/MenuManagement";
import { MenuProvider } from "@/context/MenuProvider";
import { OrderProvider } from "@/context/OrderProvider";
import PosBilling from "@/pages/PosBilling";
import Checkout from "@/pages/Checkout";
import Inventory from "@/pages/Inventory";
import { InventoryProvider } from "@/context/InventoryProvider";
import GlobalToastContainer from "@/components/ui/GlobalToastContainer";
import Expenses from "@/pages/Expense";
import DailyClosing from "@/pages/DailyClosing";
import Reports from "@/pages/Reports";
import SalesProfit from "@/pages/SalesProfit";
import BillHistory from "@/pages/BillingHistory";
import Settings from "@/pages/Settings";

function ComingSoon({ title }) {
  return (
    <div className="flex h-full items-center justify-center rounded-2xl border border-white/5 bg-[#161210] p-8">
      <h1 className="text-xl font-semibold text-stone-300">{title} — Coming Soon</h1>
    </div>
  );
}

export default function AppRoutes() {
  return (
    <MenuProvider>
    <InventoryProvider>
    <OrderProvider>
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<DashboardLayout />}>
          <Route index element={<Navigate to="/dashboard" replace />} />
          <Route path="dashboard" element={<Dashboard />} />
          <Route path="pos" element={<PosBilling/>} />
          <Route path="checkout" element={<Checkout/>}/>
          <Route path="orders" element={<Orders/>} />
          <Route path="menu" element={<MenuManagement/>} />
          <Route path="inventory" element={<Inventory/>} />
          <Route path="expenses" element={<Expenses/>} />
          <Route path="reports" element={<Reports/>} />
          <Route path="sales-profit" element={<SalesProfit/>}/>
          <Route path="bill-history" element={<BillHistory/>} />
          <Route path="daily-closing" element={<DailyClosing/>} />
          <Route path="settings" element={<Settings/>} />
        </Route>
      </Routes>
    </BrowserRouter>
    <GlobalToastContainer/>
    </OrderProvider>
    </InventoryProvider>
    </MenuProvider>
  );
}