import { lazy, Suspense } from "react";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { Toaster } from "react-hot-toast";
import { ReactQueryDevtools } from "@tanstack/react-query-devtools";

// import DashboardLayout from "./pages/Layout/DashboardLayout";
// import Inventory from "./pages/Inventory/Inventory";
// import AddSales from "./pages/sales/AddSales/AddSales";
// import Marketing from "./pages/Marketing/Marketing";
// import AddMarketing from "./pages/Marketing/AddMarketing";
// import Payments from "./pages/Payments/Payments";
// import AddPayments from "./pages/Payments/components/AddPayments";
// import Overview from "./pages/Overview/Overview";
// import FirestoreJsonUploader from "./pages/Uplaod/Upload";
// import ProtectedRoute from "./pages/Auth/ProtectedRoute";
// import LoginPage from "./pages/Auth/Login";
// import AdminRoute from "./pages/Auth/AdminRoute";
// import SubInventory from "./pages/Inventory/SubInventory";
// import Damag from "./pages/Damag/index";
// import SalesRepairPage from "./pages/Repair/Repair";
// import "react-datepicker/dist/react-datepicker.css";
// import Assests from "./pages/Inventory/Assests";
// import WebsiteOrder from "./pages/Website/WebsiteOrder";
// import PlayGround from "./pages/playground/PlayGround";
// import UnderGround from "./pages/underground/UnderGround";
// import Sales  from "./pages/sales/sales";


import "react-datepicker/dist/react-datepicker.css";
const DashboardLayout = lazy(() => import("./pages/Layout/DashboardLayout"));
const AddSales = lazy(() => import("./pages/sales/AddSales/AddSales"));
const Marketing = lazy(() => import("./pages/Marketing/Marketing"));
const AddMarketing = lazy(() => import("./pages/Marketing/AddMarketing"));
const Payments = lazy(() => import("./pages/Payments/Payments"));
const AddPayments = lazy(() => import("./pages/Payments/components/AddPayments"));
const Overview = lazy(() => import("./pages/Overview/Overview"));
const FirestoreJsonUploader = lazy(() => import("./pages/Uplaod/Upload"));
const ProtectedRoute = lazy(() => import("./pages/Auth/ProtectedRoute"));
const LoginPage = lazy(() => import("./pages/Auth/Login"));
const SignUp = lazy(() => import("./pages/Auth/SignUp"));
const ApproveUsers = lazy(() => import("./pages/Users/ApproveUsers"));
const MakeSuperAdmin = lazy(() => import("./pages/Users/MakeSuperAdmin"));
const TraceUser = lazy(() => import("./pages/Trace/TraceUser"));
const AdminRoute = lazy(() => import("./pages/Auth/AdminRoute"));
const SubInventory = lazy(() => import("./pages/Inventory/SubInventory"));
const Damag = lazy(() => import("./pages/Damag/index"));
const Cohort = lazy(() => import("./pages/Cohort/Cohort"));
const StockHistory = lazy(() => import("./pages/StockHistory/StockHistory"));
const SalesRepairPage = lazy(() => import("./pages/Repair/Repair"));
const DataFix = lazy(() => import("./pages/DataFix/DataFix")); // TEMPORARY (Step 12): delete after use
const Assests = lazy(() => import("./pages/Inventory/Assests"));
const WebsiteOrder = lazy(() => import("./pages/Website/WebsiteOrder"));
const PlayGround = lazy(() => import("./pages/playground/PlayGround"));
const UnderGround = lazy(() => import("./pages/underground/UnderGround"));


const Sales = lazy(() => import("./pages/sales/sales"));
const Inventory = lazy(() => import("./pages/Inventory/Inventory"));
function App() {
  return (
    <BrowserRouter>
      <ReactQueryDevtools initialIsOpen={false} />

      <Suspense fallback={<div className="p-4">Loading...</div>}>
        <Routes>
          <Route
            path="/"
            element={
              <ProtectedRoute>
                <AdminRoute>
                  <DashboardLayout />
                </AdminRoute>
              </ProtectedRoute>
            }
          >
            <Route index element={<Overview />} />
            <Route path="inventory" element={<Inventory />} />
            <Route path="inventory/sub" element={<SubInventory />} />
            <Route path="inventory/assests" element={<Assests />} />
            <Route path="sales" element={<Sales />} />
            <Route path="addSales" element={<AddSales />} />
            <Route path="marketing" element={<Marketing />} />
            <Route path="addMarketing" element={<AddMarketing />} />
            <Route path="payments" element={<Payments />} />
            <Route path="addPayments" element={<AddPayments />} />
            <Route path="upload" element={<FirestoreJsonUploader />} />
            <Route path="damag" element={<Damag />} />
            <Route path="stock-history" element={<StockHistory />} />
            <Route path="cohort" element={<Cohort />} />
            <Route path="repair" element={<SalesRepairPage />} />
            <Route path="data-fix" element={<DataFix />} />
            <Route path="websiteOrders" element={<WebsiteOrder />} />
            <Route path="playground" element={<PlayGround />} />
            <Route path="underground" element={<UnderGround />} />
            <Route path="approve-users" element={<ApproveUsers />} />
            <Route path="make-super-admin" element={<MakeSuperAdmin />} />
            <Route path="trace-user" element={<TraceUser />} />
          </Route>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/signup" element={<SignUp />} />
        </Routes>
      </Suspense>
      <Toaster />
    </BrowserRouter>
  );
}

export default App;
