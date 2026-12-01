'use client';

import { useState, useRef, useEffect } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { motion, AnimatePresence } from 'framer-motion';
import { FiX, FiSend, FiArrowUpRight } from 'react-icons/fi';
import { LuBotMessageSquare } from 'react-icons/lu';
import { useLanguage } from '../../hooks/useLanguage';
import { t } from '../../locales/translations';
import { HandNote } from '../ui/HandNote';

const getSuggestedQuestions = (language) => {
  const isEnglish = language === 'en-US';
  return isEnglish ? [
    "What are your main technical skills?",
    "Tell me about your professional experience",
    "What projects have you developed?",
    "How did you start programming?",
    "What are your career goals?"
  ] : [
    "Quais são suas principais habilidades técnicas?",
    "Conte-me sobre sua experiência profissional",
    "Quais projetos você já desenvolveu?",
    "Como você começou na programação?",
    "Quais são seus objetivos de carreira?"
  ];
};

export default function EnzoIAChat() {
  const { language } = useLanguage();
  const [isOpen, setIsOpen] = useState(false);
  const [hasOpened, setHasOpened] = useState(false);
  const [messages, setMessages] = useState([]);
  const [inputValue, setInputValue] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [threadId, setThreadId] = useState(null);
  const [streamingText, setStreamingText] = useState('');
  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);

  const SUGGESTED_QUESTIONS = getSuggestedQuestions(language);
  const isEnglish = language === 'en-US';

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, streamingText]);

  useEffect(() => {
    if (!isOpen) return undefined;
    const timer = setTimeout(() => inputRef.current?.focus(), 300);
    const onKey = (event) => {
      if (event.key === 'Escape') setIsOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => {
      clearTimeout(timer);
      window.removeEventListener('keydown', onKey);
    };
  }, [isOpen]);

  const createThread = async () => {
    try {
      const response = await fetch('/api/threads', { method: 'POST' });
      if (response.ok) {
        const data = await response.json();
        const newThreadId = data.thread?.thread_id;
        if (newThreadId) {
          setThreadId(newThreadId);
          return newThreadId;
        }
      }
    } catch (error) {
      console.error('Failed to create thread:', error);
    }
    return null;
  };

  const handleButtonClick = async () => {
    if (isOpen) {
      setIsOpen(false);
      return;
    }
    setIsOpen(true);
    setHasOpened(true);
    if (!threadId) await createThread();
  };

  const showError = (text, retry) => setMessages((prev) => [...prev, { type: 'error', text, retry }]);

  // `isRetry` resends a question whose answer failed, without asking it twice on screen.
  const handleSendMessage = async (text = inputValue, isRetry = false) => {
    if (!text.trim() || isLoading) return;
    const question = text.trim();

    let currentThreadId = threadId;
    if (!currentThreadId) {
      currentThreadId = await createThread();
      if (!currentThreadId) {
        showError(t('chat.startFailed', language), question);
        return;
      }
    }

    if (isRetry) {
      setMessages((prev) => prev.filter((message) => message.type !== 'error'));
    } else {
      setMessages((prev) => [...prev, { type: 'user', text: question }]);
      setInputValue('');
    }
    setIsLoading(true);
    setStreamingText('');

    try {
      const response = await fetch(`/api/threads/${currentThreadId}/stream`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content: question, language }),
      });

      if (response.status === 429) {
        showError(t('chat.rate', language), null);
        setIsLoading(false);
        return;
      }

      if (!response.ok || !response.body) {
        throw new Error('Stream failed');
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';
      let accumulatedText = '';

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const chunks = buffer.split('\n\n');
        buffer = chunks.pop() || '';

        for (const rawChunk of chunks) {
          const line = rawChunk.trim();
          if (!line.startsWith('data:')) continue;

          const jsonText = line.slice(5).trim();
          if (!jsonText) continue;

          try {
            const payload = JSON.parse(jsonText);

            if (payload.event === 'chunk') {
              const delta = payload.text || '';
              if (delta) {
                accumulatedText += delta;
                setStreamingText(accumulatedText);
              }
            } else if (payload.event === 'final') {
              setStreamingText('');
              setMessages((prev) => [...prev, {
                type: 'bot',
                text: accumulatedText || t('chat.noAnswer', language),
              }]);
            } else if (payload.event === 'error') {
              throw new Error(payload.detail || 'Stream error');
            }
          } catch (parseError) {
            continue;
          }
        }
      }

      if (accumulatedText) {
        setStreamingText('');
        setMessages((prev) => {
          const lastBot = prev[prev.length - 1];
          if (lastBot?.type === 'bot' && lastBot?.text === accumulatedText) return prev;
          return [...prev, { type: 'bot', text: accumulatedText }];
        });
      }
    } catch (error) {
      console.error('Error sending message:', error);
      setStreamingText('');
      showError(t('chat.error', language), question);
    } finally {
      setIsLoading(false);
      setStreamingText('');
    }
  };

  const handleKeyDown = (event) => {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      handleSendMessage();
    }
  };

  const hasAnswer = messages.some((message) => message.type === 'bot');

  return (
    <>
      <motion.button
        onClick={handleButtonClick}
        aria-label={t('chat.launcher', language)}
        aria-expanded={isOpen}
        className="cta group fixed bottom-[calc(4.5rem_+_env(safe-area-inset-bottom))] tablet:bottom-6 left-4 tablet:left-auto tablet:right-6 z-50 flex h-14 w-14 items-center justify-center rounded-full text-ink"
        whileTap={{ scale: 0.95 }}
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 1 }}
      >
        <LuBotMessageSquare className="h-6 w-6" />
        {!hasOpened ? (
          <HandNote
            arrow={null}
            rotate={-4}
            delay={1.6}
            className="absolute right-full top-1/2 mr-4 hidden -translate-y-1/2 whitespace-nowrap tablet:block"
          >
            {t('chat.launcher', language)}
          </HandNote>
        ) : null}
      </motion.button>

      <AnimatePresence>
        {isOpen && (
          <motion.div
            role="dialog"
            aria-label={t('chat.title', language)}
            initial={{ x: 400, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: 400, opacity: 0 }}
            transition={{ type: 'spring', damping: 30, stiffness: 300 }}
            className="surface fixed inset-0 z-50 flex flex-col rounded-none tablet:inset-y-3 tablet:left-auto tablet:right-3 tablet:w-[26rem] tablet:rounded-[2rem]"
          >
            <div className="flex items-center justify-between border-b border-bone/[0.08] p-4">
              <div className="flex items-center gap-3">
                <span className="surface surface-bubble relative block h-11 w-11 overflow-hidden [--surface-radius:0.9rem]">
                  <Image
                    src="/fixer/l1-thumbs.webp"
                    alt=""
                    width={896}
                    height={1200}
                    unoptimized
                    className="absolute left-1/2 top-[-72%] h-auto w-[300%] max-w-none -translate-x-1/2"
                    style={{ transformOrigin: '50% 0%' }}
                  />
                </span>
                <div>
                  <h3 className="font-display text-lg font-semibold leading-tight text-bone">{t('chat.title', language)}</h3>
                  <p className="text-xs text-ash">{t('chat.subtitle', language)}</p>
                </div>
              </div>
              <button
                onClick={() => setIsOpen(false)}
                aria-label={t('chat.close', language)}
                className="cta-ghost flex h-10 w-10 items-center justify-center rounded-full text-bone/70 hover:text-ember"
              >
                <FiX className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 space-y-4 overflow-y-auto p-4" aria-live="polite">
              {messages.length === 0 && !streamingText && (
                <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="mb-4">
                  <p className="mb-3 font-hand text-2xl leading-none text-bone/90">{t('chat.suggested', language)}</p>
                  <ul>
                    {SUGGESTED_QUESTIONS.map((question) => (
                      <li key={question} className="border-t border-bone/[0.07] last:border-b">
                        <button
                          onClick={() => handleSendMessage(question)}
                          className="group flex w-full items-start gap-3 py-3 text-left text-sm text-bone/70 transition-colors duration-200 hover:text-bone"
                        >
                          <span aria-hidden="true" className="text-ember">/</span>
                          <span>{question}</span>
                        </button>
                      </li>
                    ))}
                  </ul>
                </motion.div>
              )}

              {messages.map((message, index) => {
                if (message.type === 'error') {
                  return (
                    <div key={index} className="surface surface-bubble p-3 text-sm text-bone">
                      <p>{message.text}</p>
                      {message.retry ? (
                        <button
                          onClick={() => handleSendMessage(message.retry, true)}
                          disabled={isLoading}
                          className="mt-2 font-semibold text-ember underline underline-offset-4 hover:text-ember-bright disabled:opacity-50"
                        >
                          {t('chat.retry', language)}
                        </button>
                      ) : null}
                    </div>
                  );
                }
                const isUser = message.type === 'user';
                return (
                  <motion.div
                    key={index}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className={`flex ${isUser ? 'justify-end' : 'justify-start'}`}
                  >
                    <div
                      className={`max-w-[85%] p-3 ${
                        isUser
                          ? 'cta rounded-2xl rounded-br-md text-ink'
                          : 'surface surface-bubble text-bone'
                      }`}
                    >
                      <p className="whitespace-pre-wrap text-sm leading-relaxed">{message.text}</p>
                    </div>
                  </motion.div>
                );
              })}

              {streamingText && (
                <div className="flex justify-start">
                  <div className="surface surface-bubble max-w-[85%] p-3 text-bone">
                    <p className="whitespace-pre-wrap text-sm leading-relaxed">{streamingText}</p>
                  </div>
                </div>
              )}

              {isLoading && !streamingText && (
                <p className="font-hand text-2xl leading-none text-ember motion-safe:animate-pulse">{t('chat.thinking', language)}</p>
              )}

              {hasAnswer && !isLoading ? (
                <Link
                  href="/contact"
                  className="inline-flex items-center gap-1.5 text-sm font-semibold text-bone/70 underline decoration-bone/30 underline-offset-4 transition-colors hover:text-ember hover:decoration-ember"
                >
                  {t('chat.handoff', language)}
                  <FiArrowUpRight className="h-4 w-4" />
                </Link>
              ) : null}
              <div ref={messagesEndRef} />
            </div>

            <div className="border-t border-bone/[0.08] p-4">
              <div className="flex items-center gap-2">
                <input
                  ref={inputRef}
                  type="text"
                  value={inputValue}
                  onChange={(event) => setInputValue(event.target.value)}
                  onKeyDown={handleKeyDown}
                  placeholder={t('chat.placeholder', language)}
                  className="field flex-1 px-4 py-2.5 text-sm text-bone placeholder:text-ash focus:outline-none focus:border-ember"
                />
                <button
                  onClick={() => handleSendMessage()}
                  disabled={!inputValue.trim() || isLoading}
                  aria-label={t('chat.send', language)}
                  className="cta flex h-11 w-11 items-center justify-center rounded-full text-ink disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {isLoading ? (
                    <span className="h-5 w-5 animate-spin rounded-full border-2 border-ink border-t-transparent" />
                  ) : (
                    <FiSend className="h-5 w-5" />
                  )}
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
