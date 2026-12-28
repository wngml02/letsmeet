import { createBrowserRouter, RouterProvider } from "react-router";
import { CreatedPage } from "./pages/CreatedPage";
import { CreatePage } from "./pages/CreatePage";
import { HomePage } from "./pages/HomePage";
import { MeetingPage } from "./pages/MeetingPage";
import { NotFoundPage } from "./pages/NotFoundPage";

const router = createBrowserRouter([
  { path: "/", element: <HomePage /> },
  { path: "/new", element: <CreatePage /> },
  { path: "/new/done", element: <CreatedPage /> },
  { path: "/m/:id", element: <MeetingPage /> },
  { path: "*", element: <NotFoundPage /> },
]);

export function App() {
  return <RouterProvider router={router} />;
}
