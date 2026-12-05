'use client'

import type { ReactNode } from 'react'
import { AuthProvider } from '@/context/auth-context'
import { ChatProvider } from '@/context/chat-context'
import { ToastProvider } from './toast'

export function Providers({ children }: { children: ReactNode }) {
  return (
    <AuthProvider>
      <ChatProvider>
        <ToastProvider>{children}</ToastProvider>
      </ChatProvider>
    </AuthProvider>
  )
}
