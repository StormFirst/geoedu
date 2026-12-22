import { useEffect, useRef, useState } from 'react'
import { Download, RefreshCw } from 'lucide-react'

// Google Docs Viewer refuses files above 25 MB.
const MAX_PREVIEW_BYTES = 25 * 1024 * 1024
// The viewer often answers "204 No Content": the frame stays blank and never fires `load`.
// Requesting it again usually works, so retry until a load event arrives.
const RETRY_AFTER_MS = 8000
const MAX_ATTEMPTS = 6

// The browser shows PDF files itself, so they need neither the Google viewer nor its size limit.
export const isPdf = (presentation) => presentation.type === 'pdf'

const TEXT = {
  uz: {
    loading: 'Slayd yuklanmoqda...',
    tooLarge: "Bu fayl hajmi katta (25 MB dan ortiq), shuning uchun uni sahifada ko'rsatib bo'lmaydi. Yuklab olib oching.",
    failed: "Slaydni ko'rsatib bo'lmadi. Qayta urinib ko'ring yoki faylni yuklab oling.",
    retry: 'Qayta urinish',
    download: 'Yuklab olish',
  },
  ru: {
    loading: 'Слайды загружаются...',
    tooLarge: 'Файл слишком большой (более 25 МБ) для просмотра на странице. Скачайте его.',
    failed: 'Не удалось показать слайды. Попробуйте ещё раз или скачайте файл.',
    retry: 'Повторить',
    download: 'Скачать',
  },
  en: {
    loading: 'Loading slides...',
    tooLarge: 'This file is too large (over 25 MB) to preview here. Please download it.',
    failed: 'The slides could not be shown. Try again or download the file.',
    retry: 'Try again',
    download: 'Download',
  },
}

export default function PresentationViewer({ presentation, lang, onViewed }) {
  const text = TEXT[lang] || TEXT.uz
  const pdf = isPdf(presentation)
  const tooLarge = !pdf && presentation.sizeBytes > MAX_PREVIEW_BYTES
  const [attempt, setAttempt] = useState(1)
  const [status, setStatus] = useState('loading') // 'loading' | 'ready' | 'failed'
  const onViewedRef = useRef(onViewed)
  onViewedRef.current = onViewed

  useEffect(() => {
    if (pdf || tooLarge || status !== 'loading') return
    const timer = setTimeout(() => {
      if (attempt < MAX_ATTEMPTS) setAttempt(attempt + 1)
      else setStatus('failed')
    }, RETRY_AFTER_MS)
    return () => clearTimeout(timer)
  }, [attempt, status, pdf, tooLarge])

  const handleLoad = () => {
    setStatus('ready')
    onViewedRef.current?.()
  }

  const retry = () => {
    setAttempt(1)
    setStatus('loading')
  }

  const showMessage = tooLarge || status === 'failed'

  return (
    <div className="relative w-full aspect-video rounded-xl overflow-hidden border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900">
      {!showMessage && (
        <iframe
          key={attempt}
          src={pdf ? presentation.url : `https://docs.google.com/viewer?url=${encodeURIComponent(presentation.url)}&embedded=true`}
          title={presentation.title}
          className="w-full h-full border-0"
          onLoad={handleLoad}
          allowFullScreen
          allow="fullscreen"
        />
      )}

      {!showMessage && status === 'loading' && (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-gray-50 dark:bg-gray-900 text-sm text-gray-500 dark:text-gray-400">
          <RefreshCw size={24} className="animate-spin text-orange-500" />
          {text.loading}
        </div>
      )}

      {showMessage && (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 p-6 text-center">
          <p className="max-w-md text-sm text-gray-600 dark:text-gray-300">
            {tooLarge ? text.tooLarge : text.failed}
          </p>
          <div className="flex gap-2">
            {!tooLarge && (
              <button
                onClick={retry}
                className="flex items-center gap-1.5 py-2 px-4 rounded-lg text-xs font-semibold bg-gray-100 hover:bg-gray-200 text-gray-700 dark:bg-gray-700 dark:hover:bg-gray-600 dark:text-gray-200 transition-colors"
              >
                <RefreshCw size={14} /> {text.retry}
              </button>
            )}
            <a
              href={presentation.url}
              target="_blank"
              rel="noreferrer"
              onClick={() => onViewedRef.current?.()}
              className="flex items-center gap-1.5 py-2 px-4 rounded-lg text-xs font-semibold bg-orange-500 hover:bg-orange-600 text-white transition-colors"
            >
              <Download size={14} /> {text.download}
            </a>
          </div>
        </div>
      )}
    </div>
  )
}
