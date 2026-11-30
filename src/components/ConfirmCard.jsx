import React, { useState, useEffect } from 'react';
import { CheckCircle2, AlertCircle, Volume2, RotateCcw, X, UserPlus, Calendar, ShieldCheck } from 'lucide-react';
import { validateEntry, formatINR, addDaysToTodayIST, getTodayIST } from '../utils/voiceParser';
import { INDIAN_STATES } from '../data/seedData';

export function ConfirmCard({
  draft,
  buyers,
  onUpdateDraft,
  onCreateNewBuyer,
  onConfirmEntry,
  onCancelDraft,
}) {
  const [localDraft, setLocalDraft] = useState(draft);
  const [showNewBuyerForm, setShowNewBuyerForm] = useState(false);
  const [newBuyerName, setNewBuyerName] = useState('');
  const [newBuyerCity, setNewBuyerCity] = useState('Hosur');
  const [newBuyerState, setNewBuyerState] = useState('Tamil Nadu');
  const [newBuyerPhone, setNewBuyerPhone] = useState('');
  const [highValueAck, setHighValueAck] = useState(false);

  // Sync local draft
  useEffect(() => {
    setLocalDraft(draft);
  }, [draft]);

  // Open + prefill new-buyer form only when rawParty changes (not on every keystroke)
  useEffect(() => {
    if (!draft?.rawParty) return;
    if (!draft?.selectedPartyId) {
      setShowNewBuyerForm(true);
      setNewBuyerName(draft.rawParty);
    }
  }, [draft?.rawParty, draft?.selectedPartyId]);

  const check = localDraft ? validateEntry(localDraft) : null;

  // Reset high-value acknowledgment when total changes
  useEffect(() => {
    setHighValueAck(false);
  }, [check?.expectedTotal]);

  if (!localDraft || !check) return null;

  const selectedBuyer = buyers.find((b) => b.id === localDraft.selectedPartyId);
  const paymentStatusLabel = localDraft.paymentType === 'Credit' ? 'PENDING DUE' : 'PAID';
  const canFinalConfirm = check.canConfirm && (!check.isHighValue || highValueAck);

  const speakRecap = () => {
    if (!('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    const partyLabel = selectedBuyer ? selectedBuyer.name : 'an unselected buyer';
    const dueText = localDraft.dueDate ? `due on ${localDraft.dueDate}` : 'no due date set';
    const utter = new SpeechSynthesisUtterance(
      `${partyLabel}: ${localDraft.qty} ${localDraft.itemName} at ${formatINR(
        localDraft.rate
      )}, total ${formatINR(check.expectedTotal)}, status ${paymentStatusLabel}, ${dueText}.`
    );
    window.speechSynthesis.speak(utter);
  };

  const patchField = (patch) => {
    const updated = { ...localDraft, ...patch };
    setLocalDraft(updated);
    onUpdateDraft(updated);
  };

  const handleAddBuyerSubmit = (e) => {
    e.preventDefault();
    const cleanName = newBuyerName.trim();
    if (!cleanName) return;
    const created = onCreateNewBuyer({
      name: cleanName,
      city: newBuyerCity.trim() || 'Hosur',
      state: newBuyerState,
      phone: newBuyerPhone.trim(),
    });
    patchField({ selectedPartyId: created.id });
    setShowNewBuyerForm(false);
  };

  const handleConfirm = () => {
    if (!canFinalConfirm) return;
    onConfirmEntry({
      ...localDraft,
      finalAmount: check.expectedTotal,
      buyer: selectedBuyer,
    });
  };

  const duePresets = [
    { label: 'Today', date: getTodayIST() },
    { label: '+7 Days', date: addDaysToTodayIST(7) },
    { label: '+15 Days', date: addDaysToTodayIST(15) },
    { label: '+30 Days', date: addDaysToTodayIST(30) },
  ];

  return (
    <div className="vv-card rounded-2xl border-2 border-amber-400 p-4 space-y-4">
      <div className="flex items-start justify-between gap-2">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-[11px] font-bold uppercase tracking-wider text-amber-800 bg-amber-100 px-2 py-0.5 rounded-full">
              Review Before Saving
            </span>
            <span
              className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-full ${
                localDraft.paymentType === 'Credit'
                  ? 'bg-rose-100 text-rose-800'
                  : 'bg-emerald-100 text-emerald-800'
              }`}
            >
              {paymentStatusLabel}
            </span>
          </div>
          <h3 className="text-base font-bold text-slate-900 mt-1">Entry Confirmation Card</h3>
        </div>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={speakRecap}
            title="Play spoken recap"
            className="p-2 rounded-xl border border-slate-200 hover:bg-slate-100 text-slate-700"
          >
            <Volume2 className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={onCancelDraft}
            title="Discard draft"
            className="p-2 rounded-xl border border-slate-200 hover:bg-slate-100 text-slate-500"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {check.isLowConfidence && (
        <div className="flex items-start gap-2 text-xs bg-amber-50 border border-amber-300 text-amber-950 rounded-xl p-3">
          <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
          <div>
            <strong>Low confidence ({Math.round(localDraft.confidence * 100)}%):</strong> Check transcript or numbers before confirming.
          </div>
        </div>
      )}

      {check.isMathMismatch && (
        <div className="flex items-start gap-2 text-xs bg-red-50 border border-red-300 text-red-900 rounded-xl p-3">
          <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
          <div>
            <strong>Math mismatch blocked:</strong> {localDraft.qty} × {formatINR(localDraft.rate)} equals{' '}
            <strong>{formatINR(check.expectedTotal)}</strong>, not{' '}
            <strong className="text-red-700">{formatINR(localDraft.statedTotal)}</strong>.
          </div>
        </div>
      )}

      {check.isHighValue && (
        <div className="flex items-start gap-2 text-xs bg-slate-100 border border-slate-300 text-slate-800 rounded-xl p-3">
          <ShieldCheck className="w-4 h-4 text-slate-700 shrink-0 mt-0.5" />
          <div>
            <strong>High-value entry ({formatINR(check.expectedTotal)} ≥ ₹50,000):</strong> Please verify and tick the acknowledgment below before confirming.
          </div>
        </div>
      )}

      {/* Buyer Selector */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <label className="text-xs font-semibold text-slate-700">
            Buyer / Party {localDraft.rawParty ? `(Detected: "${localDraft.rawParty}")` : ''}
          </label>
          <button
            type="button"
            onClick={() => {
              setNewBuyerName((prev) => prev || localDraft.rawParty || '');
              setShowNewBuyerForm((v) => !v);
            }}
            className="inline-flex items-center gap-1 text-xs font-semibold text-amber-700 hover:text-amber-900"
          >
            <UserPlus className="w-3.5 h-3.5" />
            {showNewBuyerForm ? 'Hide New Buyer' : '+ Add New Buyer'}
          </button>
        </div>

        {localDraft.matchedParties?.length > 1 && !localDraft.selectedPartyId && (
          <div className="flex flex-wrap gap-2">
            {localDraft.matchedParties.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => patchField({ selectedPartyId: p.id })}
                className="vv-chip text-xs px-3 py-1.5 rounded-full bg-amber-100 hover:bg-amber-200 text-amber-950 font-semibold border border-amber-300"
              >
                Pick: {p.name} ({p.city})
              </button>
            ))}
          </div>
        )}

        <select
          value={localDraft.selectedPartyId}
          onChange={(e) => patchField({ selectedPartyId: e.target.value })}
          className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white"
        >
          <option value="">-- Select Buyer or Create New Below --</option>
          {buyers.map((b) => (
            <option key={b.id} value={b.id}>
              {b.name} — {b.city} ({b.state})
            </option>
          ))}
        </select>

        {showNewBuyerForm && (
          <div className="bg-amber-50/80 border border-amber-200 rounded-xl p-3 space-y-2.5">
            <div className="text-xs font-bold text-slate-800">
              Create &amp; Select New Buyer (Saved to Local Ledger)
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <input
                type="text"
                placeholder="New Buyer Name"
                value={newBuyerName}
                onChange={(e) => setNewBuyerName(e.target.value)}
                className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs bg-white"
              />
              <input
                type="text"
                placeholder="City (e.g. Hosur)"
                value={newBuyerCity}
                onChange={(e) => setNewBuyerCity(e.target.value)}
                className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs bg-white"
              />
              <select
                value={newBuyerState}
                onChange={(e) => setNewBuyerState(e.target.value)}
                className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs bg-white"
              >
                {INDIAN_STATES.map((st) => (
                  <option key={st} value={st}>{st}</option>
                ))}
              </select>
              <input
                type="text"
                placeholder="WhatsApp Phone (e.g. 9876543210)"
                value={newBuyerPhone}
                onChange={(e) => setNewBuyerPhone(e.target.value)}
                className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs bg-white"
              />
            </div>
            <button
              type="button"
              onClick={handleAddBuyerSubmit}
              className="w-full py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold"
            >
              Save New Buyer &amp; Select for This Entry
            </button>
          </div>
        )}
      </div>

      {/* Item / Qty / Rate / Total */}
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">Item</label>
          <input
            type="text"
            value={localDraft.itemName}
            onChange={(e) => patchField({ itemName: e.target.value })}
            className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">Quantity</label>
          <input
            type="number"
            min="1"
            value={localDraft.qty}
            onChange={(e) => patchField({ qty: Number(e.target.value) || 0 })}
            className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
          />
        </div>
        <div>
          <label className="flex items-center justify-between text-xs font-semibold text-slate-700 mb-1">
            <span>Unit Rate (₹)</span>
            {localDraft.rateSuggested && (
              <span className="text-[10px] bg-amber-100 text-amber-800 px-1.5 py-0.5 rounded">
                Suggested
              </span>
            )}
          </label>
          <input
            type="number"
            min="0"
            value={localDraft.rate}
            onChange={(e) =>
              patchField({ rate: Number(e.target.value) || 0, rateSuggested: false })
            }
            className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">
            Computed Total: {formatINR(check.expectedTotal)}
          </label>
          <input
            type="number"
            min="0"
            value={localDraft.statedTotal}
            onChange={(e) => patchField({ statedTotal: Number(e.target.value) || 0 })}
            className={`w-full rounded-xl border px-3 py-2 text-sm font-semibold ${
              check.isMathMismatch
                ? 'border-red-500 bg-red-50 text-red-700'
                : 'border-slate-300 text-slate-900'
            }`}
          />
        </div>
      </div>

      {/* Payment + Due */}
      <div className="space-y-2">
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Payment Mode</label>
            <select
              value={localDraft.paymentType}
              onChange={(e) => patchField({ paymentType: e.target.value })}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white"
            >
              <option value="Credit">Credit (Pending Due)</option>
              <option value="Cash">Cash (Paid)</option>
            </select>
          </div>
          <div>
            <label className="flex items-center gap-1 text-xs font-semibold text-slate-700 mb-1">
              <Calendar className="w-3.5 h-3.5 text-amber-600" />
              <span>Calendar Due Date</span>
            </label>
            <input
              type="date"
              value={localDraft.dueDate || ''}
              onChange={(e) => patchField({ dueDate: e.target.value })}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {duePresets.map((preset) => (
            <button
              key={preset.label}
              type="button"
              onClick={() => patchField({ dueDate: preset.date })}
              className={`vv-chip text-[11px] font-semibold px-2.5 py-1 rounded-lg border ${
                localDraft.dueDate === preset.date
                  ? 'bg-slate-900 text-amber-300 border-slate-900'
                  : 'bg-slate-100 text-slate-700 border-slate-200 hover:bg-slate-200'
              }`}
            >
              {preset.label} ({preset.date.slice(5)})
            </button>
          ))}
        </div>
      </div>

      {check.isHighValue && (
        <label className="flex items-center gap-2 text-xs font-medium text-slate-800 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 cursor-pointer">
          <input
            type="checkbox"
            checked={highValueAck}
            onChange={(e) => setHighValueAck(e.target.checked)}
            className="w-4 h-4 accent-emerald-600"
          />
          I have verified this high-value amount ({formatINR(check.expectedTotal)}) with the buyer.
        </label>
      )}

      <div className="flex items-center gap-3 pt-1">
        <button
          type="button"
          onClick={handleConfirm}
          disabled={!canFinalConfirm}
          className={`flex-1 py-3 px-4 rounded-xl font-semibold text-sm flex items-center justify-center gap-2 transition ${
            canFinalConfirm
              ? 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm'
              : 'bg-slate-200 text-slate-400 cursor-not-allowed'
          }`}
        >
          <CheckCircle2 className="w-4 h-4" />
          Confirm &amp; Save Entry
        </button>
        <button
          type="button"
          onClick={onCancelDraft}
          className="py-3 px-4 rounded-xl border border-slate-300 hover:bg-slate-100 text-slate-700 font-semibold text-sm flex items-center gap-1.5"
        >
          <RotateCcw className="w-4 h-4" />
          Undo
        </button>
      </div>
    </div>
  );
}

export function UndoToast({ undoState, onUndo }) {
  if (!undoState) return null;
  return (
    <div className="fixed bottom-20 inset-x-4 z-30 max-w-2xl mx-auto bg-slate-950 text-white px-4 py-3 rounded-2xl shadow-lg flex items-center justify-between gap-3 border border-slate-700">
      <span className="text-xs sm:text-sm">
        Saved <strong>{undoState.label}</strong> ({formatINR(undoState.amount)})
      </span>
      <button
        type="button"
        onClick={onUndo}
        className="text-xs font-bold uppercase tracking-wide text-amber-400 hover:text-amber-300 shrink-0"
      >
        Undo
      </button>
    </div>
  );
}