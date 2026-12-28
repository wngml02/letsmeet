import { createBrowserRouter, RouterProvider } from "react-router";
import { CreatedPage } from "./pages/CreatedPage";
import { CreatePage } from "./pages/CreatePage";
import { HomePage } from "./pages/HomePage";
import { NotFoundPage } from "./pages/NotFoundPage";

const router = createBrowserRouter([
  { path: "/", element: <HomePage /> },
  { path: "/new", element: <CreatePage /> },
  { path: "/new/done", element: <CreatedPage /> },
  { path: "*", element: <NotFoundPage /> },
]);

export function App() {
  return <RouterProvider router={router} />;
}
