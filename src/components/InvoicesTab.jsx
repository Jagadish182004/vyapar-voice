import React, { useState, useEffect } from 'react';
import { jsPDF } from 'jspdf';
import { FileDown, Send, Check, Volume2 } from 'lucide-react';
import { SELLER_PROFILE } from '../data/seedData';
import { calculateGST, formatINR, normalizeWhatsAppPhone } from '../utils/voiceParser';

export function InvoicesTab({ invoices, buyers, isGstMode, activeNudgeBuyer, onClearNudgeBuyer }) {
  const [selectedBuyerId, setSelectedBuyerId] = useState(
    activeNudgeBuyer?.id || buyers[0]?.id || ''
  );
  const [tone, setTone] = useState('polite');
  const [copied, setCopied] = useState(false);
  const [customPhone, setCustomPhone] = useState('');

  useEffect(() => {
    if (activeNudgeBuyer?.id) setSelectedBuyerId(activeNudgeBuyer.id);
  }, [activeNudgeBuyer]);

  const targetBuyer = buyers.find((b) => b.id === selectedBuyerId) || buyers[0];

  useEffect(() => {
    if (targetBuyer) setCustomPhone(targetBuyer.phone || '');
  }, [targetBuyer?.id, targetBuyer?.phone]);

  const buildReminderMessage = () => {
    if (!targetBuyer) return '';
    const dueStr = formatINR(targetBuyer.balance);
    if (tone === 'polite') {
      return `Vanakkam / Namaste ${targetBuyer.name}, gentle reminder from ${SELLER_PROFILE.businessName}: pending balance is ${dueStr}. Please share payment update when convenient. Thank you!`;
    }
    return `Hello ${targetBuyer.name}, reminder from ${SELLER_PROFILE.businessName} regarding overdue balance of ${dueStr}. Kindly arrange settlement at the earliest so we can keep dispatches smooth.`;
  };

  const reminderText = buildReminderMessage();
  const cleanPhone = normalizeWhatsAppPhone(customPhone || targetBuyer?.phone);
  const whatsappUrl = `https://wa.me/${cleanPhone}?text=${encodeURIComponent(reminderText)}`;

  const handleSpeakReminder = () => {
    if (!('speechSynthesis' in window) || !reminderText) return;
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(new SpeechSynthesisUtterance(reminderText));
  };

  const handleCopyText = async () => {
    try {
      await navigator.clipboard.writeText(reminderText);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (_) {}
  };

  const downloadDraftPdf = (inv) => {
    const doc = new jsPDF();
    const isPaid = inv.paymentType === 'Cash';
    const paidAmount = isPaid ? inv.grandTotal : 0;
    const pendingAmount = isPaid ? 0 : inv.grandTotal;

    // Header
    doc.setFontSize(15);
    doc.setTextColor(180, 30, 30);
    doc.text('DRAFT - NOT A FINAL TAX INVOICE', 14, 18);
    doc.setTextColor(0);

    doc.setFontSize(13);
    doc.text(SELLER_PROFILE.businessName, 14, 30);

    doc.setFontSize(9);
    doc.text(
      `Seller GSTIN (Demo): ${SELLER_PROFILE.gstin} | ${SELLER_PROFILE.city}, ${SELLER_PROFILE.state}`,
      14, 37
    );

    // Buyer block
    doc.setDrawColor(200);
    doc.line(14, 41, 196, 41);
    doc.setFontSize(10);
    doc.text(`Buyer: ${inv.buyerName}`, 14, 48);
    doc.text(`Location: ${inv.buyerCity}, ${inv.buyerState}`, 14, 54);
    doc.text(`Buyer GSTIN (Demo): ${inv.buyerGstin || 'N/A'}`, 14, 60);

    doc.text(`Invoice Ref: ${inv.id}`, 14, 68);
    doc.text(`Date: ${inv.date}`, 110, 68);
    doc.text(`Due Date: ${inv.dueDate || 'N/A'}`, 14, 74);
    doc.text(`Mode: ${inv.taxLabel}`, 110, 74);

    // Payment status badge
    if (isPaid) {
      doc.setFillColor(220, 252, 231);
      doc.rect(14, 80, 62, 8, 'F');
      doc.setTextColor(22, 101, 52);
      doc.setFontSize(10);
      doc.text('PAYMENT STATUS: PAID', 18, 86);
    } else {
      doc.setFillColor(254, 243, 199);
      doc.rect(14, 80, 78, 8, 'F');
      doc.setTextColor(146, 64, 14);
      doc.setFontSize(10);
      doc.text('PAYMENT STATUS: PENDING / DUE', 18, 86);
    }
    doc.setTextColor(0);

    // Line items table
    doc.setFontSize(10);
    doc.line(14, 94, 196, 94);
    doc.text('Item', 14, 100);
    doc.text('HSN', 100, 100);
    doc.text('Qty', 125, 100);
    doc.text('Rate', 150, 100);
    doc.text('Amount', 175, 100);
    doc.line(14, 103, 196, 103);

    doc.text(String(inv.itemName || '').slice(0, 40), 14, 110);
    doc.text(String(inv.hsn || ''), 100, 110);
    doc.text(String(inv.qty || 0), 125, 110);
    doc.text(`Rs.${inv.rate || 0}`, 150, 110);
    doc.text(`Rs.${inv.taxable || 0}`, 175, 110);
    doc.line(14, 113, 196, 113);

    // Amount breakdown
    let y = 122;
    doc.setFontSize(10);
    doc.text('Taxable Base:', 130, y);
    doc.text(`Rs.${inv.taxable || 0}`, 175, y);
    y += 6;
    if (inv.cgst > 0 || inv.sgst > 0) {
      doc.text('CGST:', 130, y);
      doc.text(`Rs.${inv.cgst}`, 175, y);
      y += 6;
      doc.text('SGST:', 130, y);
      doc.text(`Rs.${inv.sgst}`, 175, y);
      y += 6;
    } else if (inv.igst > 0) {
      doc.text('IGST:', 130, y);
      doc.text(`Rs.${inv.igst}`, 175, y);
      y += 6;
    } else {
      doc.text('Non-GST (no tax applied)', 130, y);
      y += 6;
    }
    doc.setFontSize(11);
    doc.text('Total Bill Amount:', 118, y);
    doc.text(`Rs.${inv.grandTotal}`, 172, y);
    y += 8;
    doc.setFontSize(10);
    doc.setTextColor(22, 101, 52);
    doc.text('Paid Amount:', 130, y);
    doc.text(`Rs.${paidAmount}`, 175, y);
    y += 6;
    doc.setTextColor(146, 64, 14);
    doc.text('Pending / Due Amount:', 118, y);
    doc.text(`Rs.${pendingAmount}`, 175, y);
    doc.setTextColor(0);

    // Footer
    doc.setFontSize(8);
    doc.setTextColor(120);
    doc.text('Sample rates for demo purposes only. Not valid for GST filing.', 14, 285);

    doc.save(`${inv.id}-DRAFT.pdf`);
  };

  return (
    <section className="space-y-4">
      <div className="vv-card rounded-2xl p-4 space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold text-slate-900">
            Owner-Approved WhatsApp Payment Nudge
          </h2>
          {activeNudgeBuyer && (
            <button
              type="button"
              onClick={onClearNudgeBuyer}
              className="text-xs text-slate-500 underline"
            >
              Clear selection
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2">
          <select
            value={selectedBuyerId}
            onChange={(e) => setSelectedBuyerId(e.target.value)}
            className="rounded-xl border border-slate-300 px-3 py-1.5 text-xs bg-white font-medium"
          >
            {buyers.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name} (Due: {formatINR(b.balance)})
              </option>
            ))}
          </select>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setTone('polite')}
              className={`text-xs px-3 py-1.5 rounded-lg font-semibold ${
                tone === 'polite' ? 'bg-emerald-600 text-white' : 'bg-slate-100 text-slate-700'
              }`}
            >
              Polite
            </button>
            <button
              type="button"
              onClick={() => setTone('firm')}
              className={`text-xs px-3 py-1.5 rounded-lg font-semibold ${
                tone === 'firm' ? 'bg-amber-600 text-white' : 'bg-slate-100 text-slate-700'
              }`}
            >
              Firm
            </button>
          </div>
        </div>

        <div className="flex items-center gap-2 text-xs">
          <label htmlFor="vv-wa-phone" className="font-semibold text-slate-600 shrink-0">
            WhatsApp No. (with 91):
          </label>
          <input
            id="vv-wa-phone"
            type="text"
            value={customPhone}
            onChange={(e) => setCustomPhone(e.target.value)}
            placeholder={targetBuyer?.phone || '919xxxxxxxxx'}
            className="flex-1 rounded-xl border border-slate-300 px-3 py-1.5 bg-white font-mono text-xs"
          />
          <span className="text-[10px] text-slate-400 font-mono">→ {cleanPhone}</span>
        </div>

        <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs text-slate-700">
          {reminderText}
        </div>

        <div className="flex items-center gap-2">
          <a
            href={whatsappUrl}
            target="_blank"
            rel="noreferrer"
            className="flex-1 py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs flex items-center justify-center gap-1.5"
          >
            <Send className="w-3.5 h-3.5" />
            Approve &amp; Open WhatsApp
          </a>
          <button
            type="button"
            onClick={handleSpeakReminder}
            title="Play voice reminder"
            className="py-2.5 px-3 rounded-xl border border-slate-300 hover:bg-slate-100 text-slate-700 text-xs font-semibold flex items-center"
          >
            <Volume2 className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={handleCopyText}
            className="py-2.5 px-3 rounded-xl border border-slate-300 hover:bg-slate-100 text-slate-700 text-xs font-semibold flex items-center gap-1"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : null}
            {copied ? 'Copied' : 'Copy'}
          </button>
        </div>
      </div>

      <div className="space-y-2.5">
        <div className="flex items-center justify-between px-1">
          <h3 className="text-sm font-bold uppercase tracking-wider text-slate-500">
            Draft Invoices &amp; Credit Slips ({isGstMode ? 'GST Sample Rates' : 'Non-GST Mode'})
          </h3>
          <span className="text-xs text-slate-500">{invoices.length} generated</span>
        </div>

        {invoices.length === 0 ? (
          <div className="vv-card rounded-2xl p-6 text-center text-xs text-slate-500">
            Confirm a voice entry on the Capture tab to generate a DRAFT PDF invoice or credit slip.
          </div>
        ) : (
          invoices.map((inv) => {
            const tax = calculateGST(inv.amount, inv.gstRate, inv.buyerState, isGstMode);
            const isPaid = inv.paymentType === 'Cash';
            return (
              <div
                key={inv.id}
                className="vv-card rounded-2xl p-4 flex items-center justify-between gap-3"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-bold text-sm text-slate-900">{inv.buyerName}</span>
                    <span className="text-[10px] font-bold uppercase bg-amber-100 text-amber-800 px-2 py-0.5 rounded">
                      DRAFT
                    </span>
                    <span
                      className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded ${
                        isPaid
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-rose-100 text-rose-800'
                      }`}
                    >
                      {isPaid ? 'PAID' : 'PENDING'}
                    </span>
                  </div>
                  <div className="text-xs text-slate-600">
                    {inv.qty} × {inv.itemName} @ {formatINR(inv.rate)} · {tax.taxLabel}
                  </div>
                  <div className="text-[11px] text-slate-400">
                    {inv.date} · Due: {inv.dueDate || 'N/A'}
                  </div>
                </div>

                <div className="text-right space-y-1.5">
                  <div className="text-sm font-bold text-slate-900">
                    {formatINR(tax.grandTotal)}
                  </div>
                  <button
                    type="button"
                    onClick={() => downloadDraftPdf({ ...inv, ...tax })}
                    className="inline-flex items-center gap-1 text-xs font-semibold bg-slate-900 hover:bg-slate-800 text-white px-3 py-1.5 rounded-xl"
                  >
                    <FileDown className="w-3.5 h-3.5 text-amber-400" />
                    PDF
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>
    </section>
  );
}