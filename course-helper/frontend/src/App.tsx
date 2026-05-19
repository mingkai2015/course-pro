import { BrowserRouter, Routes, Route } from "react-router-dom";
import WidgetChat from "./pages/WidgetChat";

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/widget" element={<WidgetChat />} />
        <Route path="*" element={<WidgetChat />} />
      </Routes>
    </BrowserRouter>
  );
}
