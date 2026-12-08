'use client'

import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import {
  Check,
  Cpu,
  LayoutDashboard,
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

const PRIMARY_NAV = [
  { href: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/dashboard/chat', label: 'Chat', icon: MessageSquare },
  { href: '/dashboard/model', label: 'Model Information', icon: Cpu },
  { href: '/dashboard/settings', label: 'Settings', icon: Settings },
] as const

export function DashboardShell({ children }: { children: ReactNode }) {
  const pathname = usePathname()
  const router = useRouter()
  const { user, session, isLoading, isAuthenticated, signOut } = useAuth()
  const {
    conversations,
    activeChatId,
    isLoadingHistory,
    deletingChatId,
    modelStatus,
    selectChat,
    createNewChat,
    renameChat,
    deleteChat,
  } = useChat()
  const { showToast } = useToast()

  const [isCollapsed, setIsCollapsed] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)
  const [menuOpenId, setMenuOpenId] = useState<string | null>(null)
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null)
  const [renamingId, setRenamingId] = useState<string | null>(null)
  const [renameValue, setRenameValue] = useState('')

  const toggleSidebar = () => {
    setMenuOpenId(null)
    setConfirmDeleteId(null)
    setRenamingId(null)
    setIsCollapsed((previous) => !previous)
  }

  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      router.replace('/signin')
    }
  }, [isLoading, isAuthenticated, router])

  // Prevent background scrolling when mobile drawer is open
  useEffect(() => {
    if (!mobileOpen) return
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = previousOverflow
    }
  }, [mobileOpen])

  const grouped = useMemo(
    () => groupConversations(conversations),
    [conversations],
  )

  const isRailCollapsed = isCollapsed && !mobileOpen

  const handleNewChat = () => {
    createNewChat()
    setMobileOpen(false)
    if (pathname !== '/dashboard/chat') {
      router.push('/dashboard/chat')
    }
  }

  const handleSelectConversation = (id: string) => {
    selectChat(id)
    setMobileOpen(false)
    setMenuOpenId(null)
    setConfirmDeleteId(null)
    if (pathname !== '/dashboard/chat') {
      router.push('/dashboard/chat')
    }
  }

  const startRename = (conv: Conversation) => {
    setRenamingId(conv.id)
    setRenameValue(conv.title)
    setMenuOpenId(null)
    setConfirmDeleteId(null)
  }

  const commitRename = (id: string) => {
    if (renameValue.trim()) {
      renameChat(id, renameValue)
      showToast('Conversation renamed', 'success')
    }
    setRenamingId(null)
  }

  const handleSignOut = async () => {
    await signOut()
    router.push('/signin')
  }

  if (isLoading || !isAuthenticated) {
    return (
      <div className="flex h-dvh items-center justify-center bg-[#080B12]">
        <div className="flex items-center gap-2.5 text-xs text-[#94A3B8]">
          <span className="h-2 w-2 animate-pulse rounded-full bg-[#7965F5]" />
          Loading NeuralForge workspace...
        </div>
      </div>
    )
  }

  const pageTitle =
    pathname === '/dashboard/chat'
      ? 'Chat'
      : pathname === '/dashboard/model'
        ? 'Model Information'
        : pathname === '/dashboard/settings'
          ? 'Settings'
          : 'Dashboard'

  return (
    <div className="flex h-dvh w-full overflow-hidden bg-[#080B12] text-[#F1F5F9]">
      {/* Mobile backdrop */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 z-30 bg-black/60 backdrop-blur-xs md:hidden"
            onClick={() => setMobileOpen(false)}
            aria-hidden="true"
          />
        )}
      </AnimatePresence>

      {/* Left Sidebar */}
      <aside
        aria-label="Primary navigation sidebar"
        className={`fixed inset-y-0 left-0 z-40 flex h-dvh shrink-0 flex-col overflow-x-hidden border-r border-[#222C3D]/80 bg-[#0B0F18] transition-[width,transform] duration-300 ease-in-out md:static ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'
        } ${isRailCollapsed ? 'w-[260px] md:w-[72px]' : 'w-[260px]'}`}
      >
        {/* A. HEADER + PRIMARY NAVIGATION */}
        <div className="shrink-0 border-b border-[#222C3D]/60 px-3 pt-3 pb-3">
          <div
            className={`flex transition-all duration-300 ease-in-out ${
              isRailCollapsed
                ? 'flex-col items-center gap-2'
                : 'flex-row items-center justify-between px-1'
            }`}
          >
            <Brand compact={isRailCollapsed} />

            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={toggleSidebar}
                aria-label={isRailCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
                title={isRailCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
                className="hidden h-8 w-8 items-center justify-center rounded-lg text-[#64748B] hover:bg-[#111827] hover:text-[#F1F5F9] transition-colors md:inline-flex"
              >
                {isRailCollapsed ? (
                  <PanelLeftOpen size={15} />
                ) : (
                  <PanelLeftClose size={15} />
                )}
              </button>

              {!isRailCollapsed && (
                <button
                  type="button"
                  onClick={() => setMobileOpen(false)}
                  aria-label="Close sidebar"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[#64748B] hover:bg-[#111827] hover:text-[#F1F5F9] md:hidden"
                >
                  <X size={15} />
                </button>
              )}
            </div>
          </div>

          <nav className="mt-3 space-y-1" aria-label="Workspace pages">
            {PRIMARY_NAV.map(({ href, label, icon: Icon }) => {
              const isActive =
                href === '/dashboard'
                  ? pathname === '/dashboard'
                  : pathname.startsWith(href)

              return (
                <Link
                  key={href}
                  href={href}
                  onClick={() => setMobileOpen(false)}
                  title={label}
                  aria-current={isActive ? 'page' : undefined}
                  className={`flex items-center rounded-lg py-2 text-xs font-medium transition-colors ${
                    isRailCollapsed ? 'justify-center px-0' : 'gap-2.5 px-2.5'
                  } ${
                    isActive
                      ? 'border border-[#7965F5]/35 bg-[#161E2D] text-[#F1F5F9]'
                      : 'border border-transparent text-[#94A3B8] hover:bg-[#111827] hover:text-[#F1F5F9]'
                  }`}
                >
                  <Icon
                    size={15}
                    className={`shrink-0 ${
                      isActive ? 'text-[#9e8cfc]' : 'text-[#64748B]'
                    }`}
                  />
                  <span
                    className={`overflow-hidden whitespace-nowrap transition-all duration-200 ${
                      isRailCollapsed
                        ? 'max-w-0 opacity-0'
                        : 'max-w-[160px] opacity-100'
                    }`}
                  >
                    {label}
                  </span>
                </Link>
              )
            })}
          </nav>

          <div className="mt-3 flex justify-center">
            <button
              type="button"
              onClick={handleNewChat}
              title="New conversation"
              aria-label="New conversation"
              className={`flex items-center justify-center rounded-lg border border-[#222C3D] bg-[#111827] text-xs font-medium text-[#F1F5F9] hover:border-[#7965F5]/50 hover:bg-[#161E2D] transition-all duration-200 ${
                isRailCollapsed ? 'h-9 w-9 p-0' : 'w-full gap-2 px-3 py-2'
              }`}
            >
              <Plus size={15} className="shrink-0 text-[#9e8cfc]" />
              <span
                className={`overflow-hidden whitespace-nowrap transition-all duration-200 ${
                  isRailCollapsed
                    ? 'max-w-0 opacity-0'
                    : 'max-w-[140px] opacity-100'
                }`}
              >
                New conversation
              </span>
            </button>
          </div>
        </div>

        {/* B. CONVERSATION HISTORY (Scrollable) */}
        <div className="min-h-0 flex-1 overflow-y-auto px-2.5 py-2">
          {isLoadingHistory && grouped.length === 0 ? (
            <div
              className={`px-2 py-8 text-center text-xs text-[#64748B] transition-opacity duration-200 ${
                isRailCollapsed ? 'opacity-0' : 'opacity-100'
              }`}
            >
              Loading conversations...
            </div>
          ) : grouped.length === 0 ? (
            <div
              className={`px-2 py-8 text-center text-xs text-[#64748B] transition-opacity duration-200 ${
                isRailCollapsed ? 'opacity-0' : 'opacity-100'
              }`}
            >
              No conversations yet.
            </div>
          ) : (
            grouped.map((group) => (
              <div key={group.label} className="mt-3 first:mt-1">
                <div
                  className={`overflow-hidden px-2.5 text-[10px] font-semibold uppercase tracking-wider text-[#64748B] transition-all duration-200 ${
                    isRailCollapsed
                      ? 'max-h-0 pb-0 opacity-0'
                      : 'max-h-6 pb-1.5 opacity-100'
                  }`}
                >
                  {group.label}
                </div>
                <div className="space-y-0.5">
                  {group.items.map((conv) => {
                    const isActive =
                      pathname === '/dashboard/chat' && activeChatId === conv.id
                    const isMenuOpen = menuOpenId === conv.id
                    const isRenaming = renamingId === conv.id

                    return (
                      <div key={conv.id} className="relative">
                        {isRenaming && !isRailCollapsed ? (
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
                            className={`group flex items-center rounded-lg text-xs transition-colors ${
                              isRailCollapsed
                                ? 'justify-center px-1 py-2'
                                : 'gap-2 px-2.5 py-2'
                            } ${
                              isActive
                                ? 'bg-[#161E2D] text-[#F1F5F9]'
                                : 'text-[#94A3B8] hover:bg-[#111827] hover:text-[#F1F5F9]'
                            }`}
                          >
                            <button
                              type="button"
                              onClick={() => handleSelectConversation(conv.id)}
                              title={conv.title}
                              aria-label={conv.title}
                              className={`flex min-w-0 items-center text-left ${
                                isRailCollapsed
                                  ? 'justify-center'
                                  : 'flex-1 gap-2'
                              }`}
                            >
                              <MessageSquare
                                size={14}
                                className={`shrink-0 ${
                                  isActive ? 'text-[#7965F5]' : 'text-[#64748B]'
                                }`}
                              />
                              <div
                                className={`min-w-0 overflow-hidden transition-all duration-200 ${
                                  isRailCollapsed
                                    ? 'max-w-0 opacity-0'
                                    : 'flex-1 opacity-100'
                                }`}
                              >
                                <div className="truncate font-medium">
                                  {conv.title}
                                </div>
                                <div className="text-[10px] text-[#64748B]">
                                  {formatRelativeTime(conv.updatedAt)}
                                </div>
                              </div>
                            </button>

                            {!isRailCollapsed && (
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation()
                                  setConfirmDeleteId(null)
                                  setMenuOpenId(isMenuOpen ? null : conv.id)
                                }}
                                aria-label={`Actions for ${conv.title}`}
                                className="rounded p-1 text-[#64748B] opacity-0 group-hover:opacity-100 hover:bg-[#161E2D] hover:text-[#F1F5F9] transition-opacity"
                              >
                                <MoreHorizontal size={13} />
                              </button>
                            )}
                          </div>
                        )}

                        <AnimatePresence>
                          {isMenuOpen && !isRailCollapsed && (
                            <motion.div
                              initial={{ opacity: 0, scale: 0.96, y: -4 }}
                              animate={{ opacity: 1, scale: 1, y: 0 }}
                              exit={{ opacity: 0, scale: 0.96, y: -4 }}
                              transition={{ duration: 0.12 }}
                              className="absolute right-2 top-9 z-50 w-40 rounded-lg border border-[#222C3D] bg-[#161E2D] p-1 shadow-xl"
                            >
                              {confirmDeleteId === conv.id ? (
                                <div className="space-y-1 p-1">
                                  <div className="px-1.5 text-[10.5px] font-medium text-[#CBD5E1]">
                                    Delete conversation?
                                  </div>
                                  <div className="flex items-center gap-1">
                                    <button
                                      type="button"
                                      disabled={deletingChatId === conv.id}
                                      onClick={async () => {
                                        const res = await deleteChat(conv.id)
                                        setConfirmDeleteId(null)
                                        setMenuOpenId(null)
                                        if (res.ok) {
                                          showToast('Conversation deleted', 'info')
                                        } else {
                                          showToast(
                                            res.error || 'Failed to delete conversation',
                                            'error',
                                          )
                                        }
                                      }}
                                      className="flex-1 rounded-md bg-red-600 px-2 py-1 text-[11px] font-medium text-white hover:bg-red-500 transition-colors"
                                    >
                                      {deletingChatId === conv.id ? 'Deleting...' : 'Confirm'}
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setConfirmDeleteId(null)
                                        setMenuOpenId(null)
                                      }}
                                      className="rounded-md border border-[#222C3D] bg-[#111827] px-2 py-1 text-[11px] text-[#94A3B8] hover:text-[#F1F5F9]"
                                    >
                                      Cancel
                                    </button>
                                  </div>
                                </div>
                              ) : (
                                <>
                                  <button
                                    type="button"
                                    onClick={() => startRename(conv)}
                                    className="flex w-full items-center gap-2 rounded-md px-2.5 py-1.5 text-left text-xs text-[#F1F5F9] hover:bg-[#111827]"
                                  >
                                    <Pencil size={12} /> Rename
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setConfirmDeleteId(conv.id)}
                                    className="flex w-full items-center gap-2 rounded-md px-2.5 py-1.5 text-left text-xs text-red-400 hover:bg-red-500/10"
                                  >
                                    <Trash2 size={12} /> Delete
                                  </button>
                                </>
                              )}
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

        {/* C. FOOTER SECTION (User session) */}
        <div className="shrink-0 border-t border-[#222C3D]/80 p-2.5">
          {isRailCollapsed ? (
            <div className="flex flex-col items-center gap-1.5">
              <button
                type="button"
                onClick={handleSignOut}
                title="Sign Out"
                aria-label="Sign Out"
                className="flex h-8 w-8 items-center justify-center rounded-lg text-[#64748B] hover:bg-[#111827] hover:text-red-400 transition-colors"
              >
                <LogOut size={14} />
              </button>
              <Link
                href="/dashboard/settings"
                title={user?.fullName || 'User profile'}
                aria-label="User profile"
                className="flex h-8 w-8 items-center justify-center rounded-full bg-[#7965F5]/20 text-[10.5px] font-semibold text-[#9e8cfc] ring-1 ring-[#7965F5]/30 hover:bg-[#7965F5]/30 transition-colors"
              >
                {user?.avatarInitials || 'NF'}
              </Link>
            </div>
          ) : (
            <div className="flex items-center gap-2.5 rounded-lg px-2 py-1.5 hover:bg-[#111827] transition-colors">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#7965F5]/20 text-[10.5px] font-semibold text-[#9e8cfc]">
                {user?.avatarInitials || 'NF'}
              </span>
              <div className="min-w-0 flex-1">
                <div className="truncate text-xs font-medium text-[#F1F5F9]">
                  {user?.fullName || 'NeuralForge User'}
                </div>
                <div className="truncate text-[10px] text-[#64748B]">
                  {user?.email || 'Authenticated'}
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
          )}
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex h-dvh min-h-0 min-w-0 flex-1 flex-col overflow-hidden">
        <header className="flex h-11 shrink-0 items-center justify-between border-b border-[#222C3D]/60 bg-[#080B12] px-4 sm:px-6">
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation"
              className="rounded-md p-1.5 text-[#94A3B8] hover:bg-[#111827] hover:text-[#F1F5F9] md:hidden"
            >
              <Menu size={16} />
            </button>

            {isCollapsed && (
              <button
                type="button"
                onClick={toggleSidebar}
                aria-label="Expand sidebar"
                title="Expand sidebar"
                className="hidden rounded-md p-1.5 text-[#94A3B8] hover:bg-[#111827] hover:text-[#F1F5F9] transition-colors md:inline-flex"
              >
                <PanelLeftOpen size={15} />
              </button>
            )}

            <div className="flex items-center gap-1.5 text-[12px] text-[#64748B]">
              <span>NeuralForge</span>
              <span className="rounded border border-[#222C3D] bg-[#0D111B] px-1.5 py-0.5 font-mono text-[10px] text-[#9e8cfc]">
                V1
              </span>
              <span className="text-[#334155]">/</span>
              <strong className="font-medium text-[#F1F5F9]">{pageTitle}</strong>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span
              className={`hidden h-7 items-center gap-1.5 rounded-md border px-2 text-[11px] font-medium sm:inline-flex ${
                modelStatus === 'Loaded'
                  ? 'border-[#22C55E]/30 bg-[#22C55E]/10 text-[#22C55E]'
                  : 'border-[#222C3D] bg-[#0D111B] text-[#94A3B8]'
              }`}
            >
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  modelStatus === 'Loaded' ? 'bg-[#22C55E]' : 'bg-[#64748B]'
                }`}
              />
              {modelStatus}
            </span>

            <Link
              href="/dashboard/model"
              className="hidden h-7 items-center gap-1.5 rounded-md border border-[#222C3D] bg-[#0D111B] px-2 text-[11px] font-medium text-[#CBD5E1] hover:border-[#7965F5]/40 hover:bg-[#111827] transition-colors sm:inline-flex"
            >
              <Cpu size={12} className="text-[#7965F5]" />
              <span>DistilGPT2</span>
            </Link>
          </div>
        </header>

        <main className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden">
          {children}
        </main>
      </div>
    </div>
  )
}
