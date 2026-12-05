'use client'

import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import {
  Check,
  Cpu,
  LogOut,
  Menu,
  MessageSquare,
  MoreHorizontal,
  PanelLeftClose,
  PanelLeftOpen,
  Pencil,
  Plus,
  Settings,
  Trash2,
  X,
} from 'lucide-react'
import { useAuth } from '@/context/auth-context'
import { useChat } from '@/context/chat-context'
import type { Conversation } from '@/types'
import { Brand } from './shared'
import { useToast } from './toast'

function formatRelativeTime(iso: string): string {
  const date = new Date(iso)
  const diffMs = Date.now() - date.getTime()
  const diffMins = Math.floor(diffMs / 60000)
  if (diffMins < 1) return 'Just now'
  if (diffMins < 60) return `${diffMins}m ago`
  const diffHours = Math.floor(diffMins / 60)
  if (diffHours < 24) return `${diffHours}h ago`
  return date.toLocaleDateString([], { month: 'short', day: 'numeric' })
}

function groupConversations(conversations: Conversation[]) {
  const startOfToday = new Date()
  startOfToday.setHours(0, 0, 0, 0)
  const startOfYesterday = new Date(startOfToday)
  startOfYesterday.setDate(startOfYesterday.getDate() - 1)

  const today: Conversation[] = []
  const yesterday: Conversation[] = []
  const previous: Conversation[] = []

  for (const conv of conversations) {
    const updated = new Date(conv.updatedAt)
    if (updated >= startOfToday) {
      today.push(conv)
    } else if (updated >= startOfYesterday) {
      yesterday.push(conv)
    } else {
      previous.push(conv)
    }
  }

  return [
    { label: 'Today', items: today },
    { label: 'Yesterday', items: yesterday },
    { label: 'Previous', items: previous },
  ].filter((g) => g.items.length > 0)
}

export function DashboardShell({ children }: { children: ReactNode }) {
  const pathname = usePathname()
  const router = useRouter()
  const { user, session, isLoading, isAuthenticated, signOut } = useAuth()
  const {
    conversations,
    activeChatId,
    selectChat,
    createNewChat,
    renameChat,
    deleteChat,
  } = useChat()
  const { showToast } = useToast()

  const [collapsed, setCollapsed] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)
  const [menuOpenId, setMenuOpenId] = useState<string | null>(null)
  const [renamingId, setRenamingId] = useState<string | null>(null)
  const [renameValue, setRenameValue] = useState('')

  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      router.replace('/signin')
    }
  }, [isLoading, isAuthenticated, router])

  const grouped = useMemo(
    () => groupConversations(conversations),
    [conversations],
  )

  const handleNewChat = () => {
    createNewChat()
    setMobileOpen(false)
    if (pathname !== '/dashboard') {
      router.push('/dashboard')
    }
  }

  const handleSelectConversation = (id: string) => {
    selectChat(id)
    setMobileOpen(false)
    setMenuOpenId(null)
    if (pathname !== '/dashboard') {
      router.push('/dashboard')
    }
  }

  const startRename = (conv: Conversation) => {
    setRenamingId(conv.id)
    setRenameValue(conv.title)
    setMenuOpenId(null)
  }

  const commitRename = (id: string) => {
    if (renameValue.trim()) {
      renameChat(id, renameValue)
      showToast('Conversation renamed', 'success')
    }
    setRenamingId(null)
  }

  const handleSignOut = () => {
    signOut()
    router.push('/signin')
  }

  if (isLoading || !isAuthenticated) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#080B12]">
        <div className="flex items-center gap-2.5 text-xs text-[#94A3B8]">
          <span className="h-2 w-2 animate-pulse rounded-full bg-[#7965F5]" />
          Loading NeuralForge workspace...
        </div>
      </div>
    )
  }

  const pageTitle =
    pathname === '/dashboard/model'
      ? 'Model Information'
      : pathname === '/dashboard/settings'
        ? 'Settings'
        : 'Chat Workspace'

  return (
    <div className="flex min-h-screen bg-[#080B12] text-[#F1F5F9]">
      {/* Mobile backdrop */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            className="fixed inset-0 z-30 bg-black/60 backdrop-blur-xs md:hidden"
            onClick={() => setMobileOpen(false)}
            aria-hidden="true"
          />
        )}
      </AnimatePresence>

      {/* Left Sidebar */}
      <aside
        aria-label="Chat navigation sidebar"
        className={`fixed inset-y-0 left-0 z-40 flex flex-col border-r border-[#222C3D]/80 bg-[#0B0F18] transition-all duration-200 md:static ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'
        } ${collapsed ? 'md:w-0 md:overflow-hidden md:border-r-0' : 'w-64'}`}
      >
        {/* Top: Logo + Collapse */}
        <div className="flex h-[52px] items-center justify-between px-4">
          <Brand />
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => setCollapsed(true)}
              aria-label="Collapse sidebar"
              className="hidden rounded-md p-1.5 text-[#64748B] hover:bg-[#111827] hover:text-[#F1F5F9] transition-colors md:inline-flex"
            >
              <PanelLeftClose size={15} />
            </button>
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              aria-label="Close sidebar"
              className="rounded-md p-1.5 text-[#64748B] hover:bg-[#111827] hover:text-[#F1F5F9] md:hidden"
            >
              <X size={15} />
            </button>
          </div>
        </div>

        {/* Compact New Chat button */}
        <div className="px-3 pb-2 pt-1">
          <button
            type="button"
            onClick={handleNewChat}
            className="flex w-full items-center justify-center gap-2 rounded-lg border border-[#222C3D] bg-[#111827] px-3 py-2 text-xs font-medium text-[#F1F5F9] hover:border-[#7965F5]/50 hover:bg-[#161E2D] transition-colors"
          >
            <Plus size={14} className="text-[#9e8cfc]" />
            New Chat
          </button>
        </div>

        {/* Conversation History */}
        <div className="flex-1 overflow-y-auto px-2.5 py-2">
          {grouped.length === 0 ? (
            <div className="px-3 py-8 text-center text-xs text-[#64748B]">
              No conversations yet.
            </div>
          ) : (
            grouped.map((group) => (
              <div key={group.label} className="mt-3 first:mt-1">
                <div className="px-2.5 pb-1.5 text-[10px] font-semibold uppercase tracking-wider text-[#64748B]">
                  {group.label}
                </div>
                <div className="space-y-0.5">
                  {group.items.map((conv) => {
                    const isActive =
                      pathname === '/dashboard' && activeChatId === conv.id
                    const isMenuOpen = menuOpenId === conv.id
                    const isRenaming = renamingId === conv.id

                    return (
                      <div key={conv.id} className="relative">
                        {isRenaming ? (
                          <div className="flex items-center gap-1 rounded-lg border border-[#7965F5] bg-[#111827] px-2 py-1.5">
                            <input
                              type="text"
                              value={renameValue}
                              onChange={(e) => setRenameValue(e.target.value)}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') commitRename(conv.id)
                                if (e.key === 'Escape') setRenamingId(null)
                              }}
                              autoFocus
                              className="w-full border-0 bg-transparent px-1 py-0.5 text-xs text-[#F1F5F9] focus:outline-none"
                            />
                            <button
                              type="button"
                              onClick={() => commitRename(conv.id)}
                              aria-label="Save title"
                              className="rounded p-1 text-[#22C55E] hover:bg-[#161E2D]"
                            >
                              <Check size={12} />
                            </button>
                          </div>
                        ) : (
                          <div
                            className={`group flex items-center gap-2 rounded-lg px-2.5 py-2 text-xs transition-colors ${
                              isActive
                                ? 'bg-[#161E2D] text-[#F1F5F9]'
                                : 'text-[#94A3B8] hover:bg-[#111827] hover:text-[#F1F5F9]'
                            }`}
                          >
                            <button
                              type="button"
                              onClick={() => handleSelectConversation(conv.id)}
                              className="flex min-w-0 flex-1 items-center gap-2 text-left"
                            >
                              <MessageSquare
                                size={13}
                                className={`shrink-0 ${
                                  isActive ? 'text-[#7965F5]' : 'text-[#64748B]'
                                }`}
                              />
                              <div className="min-w-0 flex-1">
                                <div className="truncate font-medium">
                                  {conv.title}
                                </div>
                                <div className="text-[10px] text-[#64748B]">
                                  {formatRelativeTime(conv.updatedAt)}
                                </div>
                              </div>
                            </button>

                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation()
                                setMenuOpenId(isMenuOpen ? null : conv.id)
                              }}
                              aria-label={`Actions for ${conv.title}`}
                              className="rounded p-1 text-[#64748B] opacity-0 group-hover:opacity-100 hover:bg-[#161E2D] hover:text-[#F1F5F9] transition-opacity"
                            >
                              <MoreHorizontal size={13} />
                            </button>
                          </div>
                        )}

                        <AnimatePresence>
                          {isMenuOpen && (
                            <motion.div
                              initial={{ opacity: 0, scale: 0.96, y: -4 }}
                              animate={{ opacity: 1, scale: 1, y: 0 }}
                              exit={{ opacity: 0, scale: 0.96, y: -4 }}
                              transition={{ duration: 0.12 }}
                              className="absolute right-2 top-9 z-50 w-32 rounded-lg border border-[#222C3D] bg-[#161E2D] p-1 shadow-xl"
                            >
                              <button
                                type="button"
                                onClick={() => startRename(conv)}
                                className="flex w-full items-center gap-2 rounded-md px-2.5 py-1.5 text-left text-xs text-[#F1F5F9] hover:bg-[#111827]"
                              >
                                <Pencil size={12} /> Rename
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setMenuOpenId(null)
                                  void deleteChat(conv.id)
                                  showToast('Conversation deleted', 'info')
                                }}
                                className="flex w-full items-center gap-2 rounded-md px-2.5 py-1.5 text-left text-xs text-red-400 hover:bg-red-500/10"
                              >
                                <Trash2 size={12} /> Delete
                              </button>
                            </motion.div>
                          )}
                        </AnimatePresence>
                      </div>
                    )
                  })}
                </div>
              </div>
            ))
          )}
        </div>

        {/* Bottom: Clean separators + Model Info, Settings, User Profile */}
        <div className="border-t border-[#222C3D]/80 p-2.5 space-y-0.5">
          <Link
            href="/dashboard/model"
            onClick={() => setMobileOpen(false)}
            className={`flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs font-medium transition-colors ${
              pathname === '/dashboard/model'
                ? 'bg-[#161E2D] text-[#F1F5F9]'
                : 'text-[#94A3B8] hover:bg-[#111827] hover:text-[#F1F5F9]'
            }`}
          >
            <Cpu size={14} />
            Model Information
          </Link>

          <Link
            href="/dashboard/settings"
            onClick={() => setMobileOpen(false)}
            className={`flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs font-medium transition-colors ${
              pathname === '/dashboard/settings'
                ? 'bg-[#161E2D] text-[#F1F5F9]'
                : 'text-[#94A3B8] hover:bg-[#111827] hover:text-[#F1F5F9]'
            }`}
          >
            <Settings size={14} />
            Settings
          </Link>

          <div className="mt-2 flex items-center gap-2.5 rounded-lg px-2 py-2 hover:bg-[#111827] transition-colors">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#7965F5]/20 text-[10.5px] font-semibold text-[#9e8cfc]">
              {user?.avatarInitials || 'NF'}
            </span>
            <div className="min-w-0 flex-1">
              <div className="truncate text-xs font-medium text-[#F1F5F9]">
                {user?.fullName || 'NeuralForge User'}
              </div>
              <div className="truncate text-[10px] text-[#64748B]">
                {session?.isDemo ? 'Demo session' : user?.email}
              </div>
            </div>
            <button
              type="button"
              onClick={handleSignOut}
              title="Sign Out"
              aria-label="Sign Out"
              className="rounded-md p-1.5 text-[#64748B] hover:bg-[#161E2D] hover:text-red-400 transition-colors"
            >
              <LogOut size={13} />
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-[52px] items-center justify-between border-b border-[#222C3D]/80 bg-[#080B12] px-4 sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation"
              className="rounded-md p-1.5 text-[#94A3B8] hover:bg-[#111827] hover:text-[#F1F5F9] md:hidden"
            >
              <Menu size={17} />
            </button>

            {collapsed && (
              <button
                type="button"
                onClick={() => setCollapsed(false)}
                aria-label="Expand sidebar"
                className="hidden rounded-md p-1.5 text-[#94A3B8] hover:bg-[#111827] hover:text-[#F1F5F9] md:inline-flex"
              >
                <PanelLeftOpen size={16} />
              </button>
            )}

            <div className="flex items-center gap-2 text-xs text-[#64748B]">
              <span>NeuralForge</span>
              <span>/</span>
              <strong className="font-medium text-[#F1F5F9]">{pageTitle}</strong>
            </div>
          </div>

          <Link
            href="/dashboard/model"
            className="hidden items-center gap-1.5 rounded-md border border-[#222C3D] bg-[#111827] px-2.5 py-1 text-[11px] font-medium text-[#94A3B8] hover:border-[#334155] hover:text-[#F1F5F9] transition-colors sm:inline-flex"
          >
            <Cpu size={12} className="text-[#7965F5]" />
            Qwen2.5-0.5B · LoRA
          </Link>
        </header>

        <main className="flex min-h-0 flex-1 flex-col">{children}</main>
      </div>
    </div>
  )
}
