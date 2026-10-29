import { createContext, useCallback, useContext, useMemo, useRef, useState, type ReactNode } from 'react';

import {
  currentProviderId,
  getService,
  initialConversations,
  initialQuotes,
  initialRequests,
  providers,
} from '../data/mock';
import type { Conversation, Quote, Role, ServiceRequest } from '../data/types';
import { formatDate } from '../theme';

type NewRequest = Pick<ServiceRequest, 'serviceId' | 'answers' | 'note' | 'city' | 'district' | 'date'>;

type AppState = {
  role: Role;
  setRole: (role: Role) => void;
  userName: string;
  requests: ServiceRequest[];
  quotes: Quote[];
  conversations: Conversation[];
  myRequests: ServiceRequest[];
  /** Open jobs from other customers that match the signed-in provider's services. */
  jobFeed: ServiceRequest[];
  createRequest: (input: NewRequest) => string;
  cancelRequest: (requestId: string) => void;
  completeRequest: (requestId: string) => void;
  acceptQuote: (quoteId: string) => void;
  sendQuote: (requestId: string, price: number, message: string) => void;
  quotesFor: (requestId: string) => Quote[];
  openConversation: (providerId: string, requestId: string) => string;
  sendMessage: (conversationId: string, text: string) => void;
};

const AppContext = createContext<AppState | null>(null);

const MY_NAME = 'Sen';

const autoReplies = [
  'Tabii, memnuniyetle yardımcı olurum.',
  'Uygun olduğunuz saati yazarsanız planlayalım.',
  'Teşekkürler, detayları not aldım.',
  'Fiyata malzeme dahildir, ekstra ücret çıkmaz.',
];

let idCounter = 100;
const nextId = (prefix: string) => `${prefix}${++idCounter}`;

export function AppProvider({ children }: { children: ReactNode }) {
  const [role, setRole] = useState<Role>('customer');
  const [requests, setRequests] = useState(initialRequests);
  const [quotes, setQuotes] = useState(initialQuotes);
  const [conversations, setConversations] = useState(initialConversations);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);

  const later = (ms: number, fn: () => void) => {
    timers.current.push(setTimeout(fn, ms));
  };

  const createRequest = useCallback((input: NewRequest) => {
    const id = nextId('req');
    setRequests((prev) => [
      { ...input, id, customerName: MY_NAME, createdAt: new Date().toISOString(), status: 'open' },
      ...prev,
    ]);

    // Simulate providers responding with quotes over the next few seconds.
    const service = getService(input.serviceId);
    const matching = providers.filter((p) => p.serviceIds.includes(input.serviceId)).slice(0, 3);
    matching.forEach((provider, i) => {
      later(2500 + i * 2500, () => {
        const [min, max] = service?.avgPrice ?? [1000, 2000];
        const price = Math.round((min + Math.random() * (max - min)) / 50) * 50;
        setQuotes((prev) => [
          ...prev,
          {
            id: nextId('q'),
            requestId: id,
            providerId: provider.id,
            price,
            message: `Merhaba, ${service?.name.toLocaleLowerCase('tr-TR')} talebiniz için ${formatDate(input.date)} tarihinde müsaitim.`,
            createdAt: new Date().toISOString(),
          },
        ]);
      });
    });
    return id;
  }, []);

  const updateRequest = (requestId: string, patch: Partial<ServiceRequest>) =>
    setRequests((prev) => prev.map((r) => (r.id === requestId ? { ...r, ...patch } : r)));

  const cancelRequest = useCallback((requestId: string) => updateRequest(requestId, { status: 'cancelled' }), []);
  const completeRequest = useCallback((requestId: string) => updateRequest(requestId, { status: 'completed' }), []);

  const acceptQuote = useCallback(
    (quoteId: string) => {
      const quote = quotes.find((q) => q.id === quoteId);
      if (quote) updateRequest(quote.requestId, { status: 'hired', hiredQuoteId: quoteId });
    },
    [quotes],
  );

  const sendQuote = useCallback((requestId: string, price: number, message: string) => {
    setQuotes((prev) => [
      ...prev.filter((q) => !(q.requestId === requestId && q.providerId === currentProviderId)),
      { id: nextId('q'), requestId, providerId: currentProviderId, price, message, createdAt: new Date().toISOString() },
    ]);
  }, []);

  const quotesFor = useCallback(
    (requestId: string) => quotes.filter((q) => q.requestId === requestId).sort((a, b) => a.price - b.price),
    [quotes],
  );

  const openConversation = useCallback(
    (providerId: string, requestId: string) => {
      const existing = conversations.find((c) => c.providerId === providerId && c.requestId === requestId);
      if (existing) return existing.id;
      const id = nextId('c');
      setConversations((prev) => [{ id, providerId, requestId, messages: [] }, ...prev]);
      return id;
    },
    [conversations],
  );

  const sendMessage = useCallback((conversationId: string, text: string) => {
    const append = (fromMe: boolean, body: string) =>
      setConversations((prev) =>
        prev.map((c) =>
          c.id === conversationId
            ? { ...c, messages: [...c.messages, { id: nextId('m'), fromMe, text: body, createdAt: new Date().toISOString() }] }
            : c,
        ),
      );
    append(true, text);
    later(1500, () => append(false, autoReplies[Math.floor(Math.random() * autoReplies.length)]));
  }, []);

  const value = useMemo<AppState>(() => {
    const provider = providers.find((p) => p.id === currentProviderId)!;
    return {
      role,
      setRole,
      userName: MY_NAME,
      requests,
      quotes,
      conversations,
      myRequests: requests.filter((r) => r.customerName === MY_NAME),
      jobFeed: requests.filter(
        (r) => r.customerName !== MY_NAME && r.status === 'open' && provider.serviceIds.includes(r.serviceId),
      ),
      createRequest,
      cancelRequest,
      completeRequest,
      acceptQuote,
      sendQuote,
      quotesFor,
      openConversation,
      sendMessage,
    };
  }, [role, requests, quotes, conversations, createRequest, cancelRequest, completeRequest, acceptQuote, sendQuote, quotesFor, openConversation, sendMessage]);

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
