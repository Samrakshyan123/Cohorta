'use client';

import { ToastProvider } from './ToastContext';

export default function Providers({ children }) {
  return <ToastProvider>{children}</ToastProvider>;
}
