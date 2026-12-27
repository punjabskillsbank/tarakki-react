import { RouterProvider } from 'react-router-dom';
import { Router } from './routes/Routes';
import { Toaster } from 'react-hot-toast';
import { AuthProvider } from './context/AuthContext';

export default function App() {
  return (
    <AuthProvider>
      <Toaster position="top-right" />
      <RouterProvider router={Router} />
    </AuthProvider>
  );
}