import React, { useState, useEffect, useRef } from 'react';
import { SEED_BUYERS, SEED_ITEMS, SELLER_PROFILE } from './data/seedData';
import { getTodayIST, normalizeWhatsAppPhone } from './utils/voiceParser';
import {
  enqueueOfflineItem,
  getQueuedItems,
  markQueueItemProcessed,
} from './utils/offlineQueue';
import { TopSummaryBar, BottomNav } from './components/HeaderAndNav';
import { CaptureTab } from './components/CaptureTab';
import { ConfirmCard, UndoToast } from './components/ConfirmCard';
import { LedgersTab } from './components/LedgersTab';
import { InvoicesTab } from './components/InvoicesTab';

const STORAGE_KEY = 'vyaparvoice_state_v2';

export default function App() {
  const [activeTab, setActiveTab] = useState('capture');
  const [buyers, setBuyers] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
      return saved?.buyers || SEED_BUYERS;
    } catch (_) {
      return SEED_BUYERS;
    }
  });

  const [invoices, setInvoices] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
      return saved?.invoices || [];
    } catch (_) {
      return [];
    }
  });

  const [isGstMode, setIsGstMode] = useState(true);
  const [activeDraft, setActiveDraft] = useState(null);
  const [undoState, setUndoState] = useState(null);
  const [activeNudgeBuyer, setActiveNudgeBuyer] = useState(null);
  const [isOnline, setIsOnline] = useState(navigator.onLine);
  const [queuedCount, setQueuedCount] = useState(0);

  const undoTimerRef = useRef(null);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ buyers, invoices }));
    } catch (_) {}
  }, [buyers, invoices]);

  const refreshQueueCount = async () => {
    try {
      const items = await getQueuedItems();
      setQueuedCount(items.length);
    } catch (_) {}
  };

  useEffect(() => {
    refreshQueueCount();
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  useEffect(() => {
    if (!isOnline) return;
    let cancelled = false;
    (async () => {
      const queued = await getQueuedItems();
      if (cancelled || queued.length === 0) return;
      for (const item of queued) {
        await markQueueItemProcessed(item.id);
      }
      await refreshQueueCount();
    })();
    return () => { cancelled = true; };
  }, [isOnline]);

  const triggerUndoToast = (label, amount, restoreFn) => {
    if (undoTimerRef.current) clearTimeout(undoTimerRef.current);
    setUndoState({
      label,
      amount,
      restore: () => { restoreFn(); setUndoState(null); },
    });
    undoTimerRef.current = setTimeout(() => setUndoState(null), 10000);
  };

  const handleCreateNewBuyer = ({ name, city, state, phone }) => {
    const idx = buyers.length + 1;
    const newBuyer = {
      id: `buyer-${Date.now()}`,
      name,
      city: city || SELLER_PROFILE.city,
      state: state || SELLER_PROFILE.state,
      gstin: `33DEMO00${String(idx).padStart(2, '0')}NEW1Z`,
      phone: normalizeWhatsAppPhone(phone),
      balance: 0,
      lastRates: {
        'Leather Belts': 180, Wallets: 320, 'Leather Shoes': 650, 'Duffel Bags': 950,
      },
      history: [],
    };
    setBuyers((prev) => [newBuyer, ...prev]);
    return newBuyer;
  };

  const handleRecordPayment = (buyerId, paidAmount) => {
    const todayIST = getTodayIST();
    const prevBuyersSnapshot = buyers;
    const target = buyers.find((b) => b.id === buyerId);
    const applied = target ? Math.min(target.balance, Number(paidAmount) || 0) : Number(paidAmount) || 0;

    setBuyers((prev) =>
      prev.map((b) => {
        if (b.id !== buyerId) return b;
        const actualPaid = Math.min(b.balance, Number(paidAmount) || 0);
        return {
          ...b,
          balance: Math.max(0, b.balance - actualPaid),
          history: [
            {
              id: `pay-${Date.now()}`,
              date: todayIST,
              desc: 'Payment Received',
              amount: -actualPaid,
              type: 'payment',
              dueDate: '-',
              status: 'Paid',
            },
            ...(b.history || []),
          ],
        };
      })
    );

    triggerUndoToast(`${target?.name || 'Buyer'} Payment`, applied, () => {
      setBuyers(prevBuyersSnapshot);
    });
  };

  const handleQueueOfflineAudio = async (payload) => {
    await enqueueOfflineItem(payload);
    await refreshQueueCount();
  };

  const handleConfirmEntry = (confirmed) => {
    const todayIST = getTodayIST();
    const amount = Number(confirmed.finalAmount) || 0;
    const isCredit = confirmed.paymentType === 'Credit';

    const matchedItemObj =
      SEED_ITEMS.find(
        (i) => i.name.toLowerCase() === String(confirmed.itemName || '').toLowerCase()
      ) || SEED_ITEMS[0];

    const previousBuyersSnapshot = buyers;
    const previousInvoicesSnapshot = invoices;

    const newHistoryRow = {
      id: `tx-${Date.now()}`,
      date: todayIST,
      desc: `${confirmed.qty} ${confirmed.itemName} @ ₹${confirmed.rate}`,
      amount: isCredit ? amount : 0,
      type: isCredit ? 'credit' : 'cash',
      dueDate: isCredit ? confirmed.dueDate || todayIST : '-',
      status: isCredit ? 'Pending' : 'Paid',
    };

    const buyerObj = buyers.find((b) => b.id === confirmed.selectedPartyId);

    setBuyers((prev) =>
      prev.map((b) => {
        if (b.id !== confirmed.selectedPartyId) return b;
        const delta = isCredit ? amount : 0;
        return {
          ...b,
          balance: b.balance + delta,
          lastRates: { ...b.lastRates, [confirmed.itemName]: confirmed.rate },
          history: [newHistoryRow, ...(b.history || [])],
        };
      })
    );

    const newInvoice = {
      id: `INV-${Date.now().toString().slice(-5)}`,
      date: todayIST,
      dueDate: isCredit ? confirmed.dueDate || todayIST : todayIST,
      paymentType: confirmed.paymentType,
      buyerName: buyerObj?.name || 'Buyer',
      buyerCity: buyerObj?.city || SELLER_PROFILE.city,
      buyerState: buyerObj?.state || SELLER_PROFILE.state,
      buyerGstin: buyerObj?.gstin || '',
      itemName: confirmed.itemName,
      hsn: confirmed.hsn || matchedItemObj.hsn,
      gstRate: confirmed.gstRate ?? matchedItemObj.gstRate,
      qty: confirmed.qty,
      rate: confirmed.rate,
      amount,
    };

    setInvoices((prev) => [newInvoice, ...prev]);
    setActiveDraft(null);

    triggerUndoToast(
      `${buyerObj?.name || 'Entry'} (${confirmed.qty} ${confirmed.itemName})`,
      amount,
      () => {
        setBuyers(previousBuyersSnapshot);
        setInvoices(previousInvoicesSnapshot);
      }
    );
  };

  const handleResetDemo = () => {
    localStorage.removeItem(STORAGE_KEY);
    setBuyers(SEED_BUYERS);
    setInvoices([]);
    setActiveDraft(null);
    setUndoState(null);
  };

  const handleOpenNudge = (buyer) => {
    setActiveNudgeBuyer(buyer);
    setActiveTab('invoices');
  };

  const todayIST = getTodayIST();
  const totalPendingCredit = buyers.reduce((sum, b) => sum + (b.balance || 0), 0);
  const dueTodayAmount = buyers.reduce((sum, b) => {
    const dueRows = (b.history || []).filter(
      (h) => h.type === 'credit' && h.dueDate === todayIST && h.status !== 'Paid'
    );
    return sum + dueRows.reduce((s, r) => s + (r.amount || 0), 0);
  }, 0);
  const entriesTodayCount = buyers.reduce((sum, b) => {
    const todayRows = (b.history || []).filter((h) => h.date === todayIST);
    return sum + todayRows.length;
  }, 0);

  return (
    <div className="min-h-screen pb-24 text-slate-900">
      <TopSummaryBar
        totalPendingCredit={totalPendingCredit}
        dueTodayAmount={dueTodayAmount}
        entriesTodayCount={entriesTodayCount}
        isGstMode={isGstMode}
        onToggleGst={() => setIsGstMode((v) => !v)}
        isOnline={isOnline}
        queuedCount={queuedCount}
        onResetDemo={handleResetDemo}
      />

      <main className="max-w-2xl mx-auto px-4 py-4 space-y-4">
        {activeTab === 'capture' && (
          <>
            <CaptureTab
              buyers={buyers}
              itemsCatalog={SEED_ITEMS}
              isOnline={isOnline}
              onParsedDraft={(parsed) => setActiveDraft(parsed)}
              onQueueOfflineAudio={handleQueueOfflineAudio}
            />
            {activeDraft && (
              <ConfirmCard
                draft={activeDraft}
                buyers={buyers}
                onUpdateDraft={(updated) => setActiveDraft(updated)}
                onCreateNewBuyer={handleCreateNewBuyer}
                onConfirmEntry={handleConfirmEntry}
                onCancelDraft={() => setActiveDraft(null)}
              />
            )}
          </>
        )}

        {activeTab === 'ledgers' && (
          <LedgersTab
            buyers={buyers}
            onOpenNudge={handleOpenNudge}
            onRecordPayment={handleRecordPayment}
            onCreateNewBuyer={handleCreateNewBuyer}
          />
        )}

        {activeTab === 'invoices' && (
          <InvoicesTab
            invoices={invoices}
            buyers={buyers}
            isGstMode={isGstMode}
            activeNudgeBuyer={activeNudgeBuyer}
            onClearNudgeBuyer={() => setActiveNudgeBuyer(null)}
          />
        )}
      </main>

      <UndoToast undoState={undoState} onUndo={() => undoState?.restore?.()} />
      <BottomNav activeTab={activeTab} onChangeTab={setActiveTab} />
    </div>
  );
}