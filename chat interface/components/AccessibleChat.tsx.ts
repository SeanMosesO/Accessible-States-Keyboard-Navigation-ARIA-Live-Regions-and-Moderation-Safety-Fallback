'use client';

import React, { useEffect, useRef, useState } from 'react';
import { useChat } from 'ai/react';

export default function AccessibleChat() {
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const wasLoadingRef = useRef<boolean>(false);

  const [liveAnnouncement, setLiveAnnouncement] = useState<string>('');
  const [moderationBlocked, setModerationBlocked] = useState<boolean>(false);

  const {
    messages,
    input,
    handleInputChange,
    handleSubmit,
    isLoading,
    stop,
    reload,
    setMessages,
    error,
  } = useChat({
    api: '/api/chat',
    onResponse() {
      setModerationBlocked(false);
      setLiveAnnouncement('Assistant is typing…');
    },
    onFinish(message, { finishReason }) {
      if (finishReason === 'content_filter') {
        // Strip empty assistant placeholder if created
        setMessages((prev) => prev.filter((m) => m.id !== message.id));
        setModerationBlocked(true);
        setLiveAnnouncement(
          'Response blocked: This response was blocked by the content policy.'
        );
      } else {
        setLiveAnnouncement('Response complete');
      }
    },
    onError() {
      setLiveAnnouncement('An error occurred while generating the response.');
    },
  });

  // (b) Focus management: move focus back to input when isLoading transitions true -> false
  useEffect(() => {
    if (wasLoadingRef.current && !isLoading) {
      inputRef.current?.focus();
    }
    wasLoadingRef.current = isLoading;
  }, [isLoading]);

  // (a) Global Escape key handler to stop active generation
  useEffect(() => {
    const handleGlobalKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isLoading) {
        e.preventDefault();
        stop();
        setLiveAnnouncement('Response stopped. Response complete');
      }
    };

    window.addEventListener('keydown', handleGlobalKeyDown);
    return () => window.removeEventListener('keydown', handleGlobalKeyDown);
  }, [isLoading, stop]);

  const handleTextareaKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      if (!input.trim() || isLoading) return;
      setModerationBlocked(false);
      handleSubmit(e as unknown as React.FormEvent<HTMLFormElement>);
    }
  };

  const handleRetry = () => {
    setModerationBlocked(false);
    setLiveAnnouncement('Assistant is typing…');
    reload();
  };

  const handleStop = () => {
    stop();
    setLiveAnnouncement('Response stopped. Response complete');
  };

  return (
    <main className="mx-auto flex h-screen max-w-2xl flex-col p-4">
      <header className="border-b pb-3">
        <h1 className="text-lg font-semibold">Accessible AI Assistant</h1>
        <p className="text-xs text-gray-600">
          Press <kbd className="rounded border px-1">Enter</kbd> to send,{' '}
          <kbd className="rounded border px-1">Esc</kbd> to stop streaming.
        </p>
      </header>

      {/* (c) Visually hidden ARIA live region for screen reader announcements */}
      <div
        role="status"
        aria-live="polite"
        aria-atomic="true"
        className="sr-only"
      >
        {liveAnnouncement}
      </div>

      {/* Message Transcript */}
      <section
        aria-label="Conversation history"
        className="flex-1 space-y-4 overflow-y-auto py-4"
      >
        {messages.map((m) => (
          <div
            key={m.id}
            className={`rounded-lg p-3 ${
              m.role === 'user'
                ? 'ml-auto max-w-[80%] bg-blue-600 text-white'
                : 'mr-auto max-w-[80%] bg-gray-100 text-gray-900'
            }`}
          >
            <span className="mb-1 block text-xs font-semibold uppercase opacity-75">
              {m.role === 'user' ? 'You' : 'Assistant'}
            </span>
            <p className="whitespace-pre-wrap text-sm">{m.content}</p>
          </div>
        ))}

        {/* (d) Moderation / Safety Fallback UI */}
        {moderationBlocked && (
          <div
            role="alert"
            className="mr-auto max-w-[85%] rounded-lg border border-amber-400 bg-amber-50 p-4 text-amber-950"
          >
            <p className="text-sm font-medium">
              This response was blocked by the content policy.
            </p>
            <p className="mt-1 text-xs text-amber-800">
              Please rephrase your prompt or retry with a different request.
            </p>
          </div>
        )}

        {error && !moderationBlocked && (
          <div
            role="alert"
            className="rounded-lg border border-red-300 bg-red-50 p-3 text-sm text-red-900"
          >
            Unable to complete request. Use the Retry button to try again.
          </div>
        )}
      </section>

      {/* Action Bar: Stop & Retry Controls */}
      <div className="flex items-center gap-2 pb-2">
        {isLoading && (
          <button
            type="button"
            onClick={handleStop}
            className="rounded-md border border-red-600 bg-red-50 px-3 py-1.5 text-xs font-medium text-red-700 hover:bg-red-100 focus:outline-none focus:ring-2 focus:ring-red-600"
          >
            Stop generating (Esc)
          </button>
        )}

        {!isLoading && messages.length > 0 && (
          <button
            type="button"
            onClick={handleRetry}
            className="rounded-md border border-gray-300 bg-white px-3 py-1.5 text-xs font-medium text-gray-800 hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-blue-600"
          >
            Retry last response
          </button>
        )}
      </div>

      {/* Input Composer */}
      <form
        onSubmit={(e) => {
          setModerationBlocked(false);
          handleSubmit(e);
        }}
        className="flex gap-2 border-t pt-3"
      >
        <label htmlFor="chat-input" className="sr-only">
          Message input
        </label>
        <textarea
          id="chat-input"
          ref={inputRef}
          rows={2}
          value={input}
          onChange={handleInputChange}
          onKeyDown={handleTextareaKeyDown}
          placeholder="Type a message… (Type TRIGGER_MODERATION_BLOCK to test safety fallback)"
          className="flex-1 resize-none rounded-md border border-gray-300 p-2 text-sm focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600"
        />
        <button
          type="submit"
          disabled={isLoading || !input.trim()}
          className="rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:ring-offset-2 disabled:opacity-50"
        >
          Send
        </button>
      </form>
    </main>
  );
}