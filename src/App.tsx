import { BrowserRouter } from "react-router-dom";
import AppRoutes from "./routes/AppRoutes";
import { Suspense } from "react";
import ToastRenderer from "./shared/ToastRenderer";

function App() {
  return (
    <BrowserRouter>
      <Suspense fallback={<div className="p-8">Loading…</div>}>
        <AppRoutes />
      </Suspense>
      <ToastRenderer />
    </BrowserRouter>
  );
}

export default App;
