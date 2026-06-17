'use client'

import dynamic from 'next/dynamic'

const QuizApp = dynamic(() => import('@/components/quiz/QuizApp'), {
  ssr: false,
  loading: () => (
    <div className="min-h-screen flex items-center justify-center bg-[#0a0a1a]">
      <div className="w-16 h-16 border-4 border-[#e94560] border-t-transparent rounded-full animate-spin" />
    </div>
  ),
})

export default function Home() {
  return <QuizApp />
}