import { createBrowserRouter, RouterProvider } from "react-router";
import { CreatedPage } from "./pages/CreatedPage";
import { CreatePage } from "./pages/CreatePage";
import { HomePage } from "./pages/HomePage";
import { HostPage } from "./pages/HostPage";
import { MeetingPage } from "./pages/MeetingPage";
import { NotFoundPage } from "./pages/NotFoundPage";
import { TogetherPage } from "./pages/TogetherPage";

const router = createBrowserRouter([
  { path: "/", element: <HomePage /> },
  { path: "/new", element: <CreatePage /> },
  { path: "/new/done", element: <CreatedPage /> },
  { path: "/m/:id", element: <MeetingPage /> },
  { path: "/m/:id/all", element: <TogetherPage /> },
  { path: "/m/:id/host", element: <HostPage /> },
  { path: "*", element: <NotFoundPage /> },
]);

export function App() {
  return <RouterProvider router={router} />;
}
