import React, { useState } from 'react';
import { ChevronDown, ChevronUp, MessageSquare, Building2, Search, Wallet, Plus } from 'lucide-react';
import { formatINR } from '../utils/voiceParser';
import { INDIAN_STATES } from '../data/seedData';

export function LedgersTab({ buyers, onOpenNudge, onRecordPayment, onCreateNewBuyer }) {
  const [expandedId, setExpandedId] = useState(buyers[0]?.id || null);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [paymentInputs, setPaymentInputs] = useState({});
  const [showAddForm, setShowAddForm] = useState(false);
  const [name, setName] = useState('');
  const [city, setCity] = useState('Hosur');
  const [stateName, setStateName] = useState('Tamil Nadu');
  const [phone, setPhone] = useState('');

  const filteredBuyers = buyers.filter((b) => {
    const matchesSearch =
      b.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      b.city.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesStatus =
      statusFilter === 'all' ||
      (statusFilter === 'pending' && b.balance > 0) ||
      (statusFilter === 'settled' && b.balance === 0);
    return matchesSearch && matchesStatus;
  });

  const handlePaymentSubmit = (buyerId) => {
    const val = Number(paymentInputs[buyerId] || 0);
    if (val <= 0) return;
    onRecordPayment(buyerId, val);
    setPaymentInputs((prev) => ({ ...prev, [buyerId]: '' }));
  };

  const handleAddParty = (e) => {
    e.preventDefault();
    if (!name.trim()) return;
    onCreateNewBuyer({
      name: name.trim(),
      city: city.trim() || 'Hosur',
      state: stateName,
      phone: phone.trim(),
    });
    setName('');
    setPhone('');
    setShowAddForm(false);
  };

  const filterChips = [
    { id: 'all', label: 'All' },
    { id: 'pending', label: 'Pending Due' },
    { id: 'settled', label: 'Settled' },
  ];

  return (
    <section className="space-y-3">
      <div className="vv-card rounded-2xl p-3 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search buyer or city..."
              className="w-full pl-9 pr-3 py-2 text-xs rounded-xl border border-slate-200 bg-slate-50 focus:outline-none focus:ring-2 focus:ring-amber-400"
            />
          </div>
          <button
            type="button"
            onClick={() => setShowAddForm((v) => !v)}
            className="inline-flex items-center gap-1 text-xs font-semibold bg-slate-900 text-white px-3 py-2 rounded-xl"
          >
            <Plus className="w-3.5 h-3.5 text-amber-400" />
            New Buyer
          </button>
        </div>

        <div className="flex items-center gap-1.5">
          {filterChips.map((chip) => (
            <button
              key={chip.id}
              type="button"
              onClick={() => setStatusFilter(chip.id)}
              className={`text-[11px] font-semibold px-2.5 py-1 rounded-lg border ${
                statusFilter === chip.id
                  ? 'bg-slate-900 text-amber-300 border-slate-900'
                  : 'bg-slate-100 text-slate-700 border-slate-200 hover:bg-slate-200'
              }`}
            >
              {chip.label}
            </button>
          ))}
          <span className="ml-auto text-[11px] text-slate-500">
            {filteredBuyers.length} of {buyers.length}
          </span>
        </div>

        {showAddForm && (
          <div className="pt-2 border-t border-slate-100 grid grid-cols-1 sm:grid-cols-2 gap-2">
            <input
              type="text"
              placeholder="Buyer name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs"
            />
            <input
              type="text"
              placeholder="City"
              value={city}
              onChange={(e) => setCity(e.target.value)}
              className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs"
            />
            <select
              value={stateName}
              onChange={(e) => setStateName(e.target.value)}
              className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs bg-white"
            >
              {INDIAN_STATES.map((st) => (
                <option key={st} value={st}>{st}</option>
              ))}
            </select>
            <div className="flex gap-1.5">
              <input
                type="text"
                placeholder="Phone (987...)"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="flex-1 rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs"
              />
              <button
                type="button"
                onClick={handleAddParty}
                className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-semibold"
              >
                Add
              </button>
            </div>
          </div>
        )}
      </div>

      {filteredBuyers.length === 0 && (
        <div className="vv-card rounded-2xl p-6 text-center text-xs text-slate-500">
          No buyers match this filter.
        </div>
      )}

      {filteredBuyers.map((buyer) => {
        const isOpen = expandedId === buyer.id;
        return (
          <div key={buyer.id} className="vv-card rounded-2xl overflow-hidden">
            <div className="p-4 flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => setExpandedId(isOpen ? null : buyer.id)}
                className="flex-1 text-left space-y-1"
              >
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="font-bold text-slate-900">{buyer.name}</span>
                  <span className="text-[11px] bg-slate-100 text-slate-600 px-2 py-0.5 rounded-full">
                    {buyer.city}, {buyer.state}
                  </span>
                </div>
                <div className="text-xs text-slate-500 flex items-center gap-1.5">
                  <Building2 className="w-3.5 h-3.5 text-slate-400" />
                  <span>Demo GSTIN: {buyer.gstin}</span>
                </div>
              </button>

              <div className="text-right space-y-1">
                <div className="text-[11px] text-slate-400">Outstanding</div>
                <div
                  className={`text-base font-bold ${
                    buyer.balance > 0 ? 'text-amber-700' : 'text-emerald-600'
                  }`}
                >
                  {formatINR(buyer.balance)}
                </div>
                <div className="flex items-center justify-end gap-1.5">
                  {buyer.balance > 0 && (
                    <button
                      type="button"
                      onClick={() => onOpenNudge(buyer)}
                      className="inline-flex items-center gap-1 text-xs font-semibold bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 px-2.5 py-1 rounded-lg"
                    >
                      <MessageSquare className="w-3.5 h-3.5" />
                      Nudge
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setExpandedId(isOpen ? null : buyer.id)}
                    className="p-1 text-slate-500 hover:bg-slate-100 rounded-lg"
                  >
                    {isOpen ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                  </button>
                </div>
              </div>
            </div>

            {isOpen && (
              <div className="border-t border-slate-100 bg-slate-50/80 px-4 py-3 space-y-3">
                {buyer.balance > 0 && (
                  <div className="flex items-center gap-2">
                    <input
                      type="number"
                      min="1"
                      max={buyer.balance}
                      placeholder="Record partial/full receipt (₹)"
                      value={paymentInputs[buyer.id] || ''}
                      onChange={(e) =>
                        setPaymentInputs((prev) => ({ ...prev, [buyer.id]: e.target.value }))
                      }
                      className="flex-1 rounded-xl border border-slate-300 px-3 py-1.5 text-xs bg-white"
                    />
                    <button
                      type="button"
                      onClick={() => handlePaymentSubmit(buyer.id)}
                      className="inline-flex items-center gap-1 text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 text-white px-3 py-1.5 rounded-xl"
                    >
                      <Wallet className="w-3.5 h-3.5" />
                      Record Paid
                    </button>
                  </div>
                )}

                <div className="text-xs font-semibold text-slate-600">
                  Customer Payment History
                </div>
                {buyer.history?.length ? (
                  <div className="divide-y divide-slate-200 bg-white rounded-xl border border-slate-200">
                    {buyer.history.map((row) => (
                      <div
                        key={row.id}
                        className="p-2.5 flex items-center justify-between gap-2 text-xs"
                      >
                        <div>
                          <div className="font-semibold text-slate-800">{row.desc}</div>
                          <div className="text-[11px] text-slate-500">
                            Date: {row.date} · Due: {row.dueDate}
                          </div>
                        </div>
                        <div className="text-right">
                          <div
                            className={`font-bold ${
                              row.amount < 0 ? 'text-emerald-600' : 'text-slate-900'
                            }`}
                          >
                            {row.amount < 0
                              ? `-${formatINR(Math.abs(row.amount))}`
                              : formatINR(row.amount)}
                          </div>
                          <span className="inline-block text-[10px] px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 mt-0.5">
                            {row.status}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-slate-500">No transactions yet for this buyer.</p>
                )}
              </div>
            )}
          </div>
        );
      })}
    </section>
  );
}