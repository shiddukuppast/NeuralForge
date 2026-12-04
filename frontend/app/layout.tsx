import type { Metadata, Viewport } from 'next'
import { Inter, Geist_Mono } from 'next/font/google'
import './globals.css'

const inter = Inter({ subsets: ['latin'], variable: '--font-inter' })
const mono = Geist_Mono({ subsets: ['latin'], variable: '--font-geist-mono' })
export const metadata: Metadata = { title: 'NeuralForge — AI Engineering Workspace', description: 'Explore transformer fine-tuning, retrieval-augmented generation, and model evaluation in one AI engineering workspace.' }
export const viewport: Viewport = { themeColor: '#090d18', colorScheme: 'dark' }
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) { return <html lang="en" className="bg-background"><body className={`${inter.variable} ${mono.variable} font-sans antialiased`}>{children}</body></html> }
