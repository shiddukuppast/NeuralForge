import type { Metadata, Viewport } from 'next'
import { Inter, Geist_Mono } from 'next/font/google'
import { Providers } from '@/components/neuralforge/providers'
import './globals.css'

const inter = Inter({ subsets: ['latin'], variable: '--font-inter' })
const mono = Geist_Mono({ subsets: ['latin'], variable: '--font-geist-mono' })

export const metadata: Metadata = {
  title: 'NeuralForge — Local Fine-Tuned LLM & RAG Chatbot',
  description:
    'Intelligence, Built Around Your Knowledge. Conversational AI powered by locally hosted LoRA fine-tuned Transformer models and Retrieval-Augmented Generation.',
}

export const viewport: Viewport = {
  themeColor: '#080b12',
  colorScheme: 'dark',
}

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className="bg-background">
      <body className={`${inter.variable} ${mono.variable} font-sans antialiased`}>
        <Providers>{children}</Providers>
      </body>
    </html>
  )
}
