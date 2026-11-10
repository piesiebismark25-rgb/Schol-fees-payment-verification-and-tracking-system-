import React from 'react';
import { jsPDF } from 'jspdf';
import 'jspdf-autotable';
import { Printer, Download, CheckCircle, ShieldCheck, QrCode } from 'lucide-react';
import { formatGHS, formatAccraDate, getChannelLabel } from '../../utils/formatters';

export function ReceiptCard({ receipt, institution = {} }) {
  if (!receipt) return null;

  const instName = institution.name || "Kwapong Nursing Training College";
  const instAddress = institution.address || "P.O. Box 45, Kwapong, Ahafo Region, Ghana";
  const instPhone = institution.phone || "+233 24 456 7890";
  const instEmail = institution.email || "accounts@kntc.edu.gh";

  const handlePrint = () => {
    window.print();
  };

  const handleDownloadPDF = () => {
    const doc = new jsPDF({
      orientation: 'portrait',
      unit: 'mm',
      format: 'a4'
    });

    // Header with KNTC Forest Green
    doc.setFillColor(21, 128, 61);
    doc.rect(0, 0, 210, 34, 'F');

    doc.setTextColor(255, 255, 255);
    doc.setFontSize(15);
    doc.setFont('helvetica', 'bold');
    doc.text(instName.toUpperCase(), 105, 13, { align: 'center' });

    doc.setFontSize(9);
    doc.setFont('helvetica', 'normal');
    doc.text('Disciplina Opus Et Eventus • Est. 2015', 105, 19, { align: 'center' });
    doc.text(`${instAddress} | Tel: ${instPhone} | Email: ${instEmail}`, 105, 25, { align: 'center' });
    doc.setFontSize(8.5);
    doc.text('OFFICIAL ELECTRONIC PAYMENT RECEIPT (VERIFIED)', 105, 30, { align: 'center' });

    // Receipt Meta Box
    doc.setTextColor(30, 41, 59);
    doc.setFontSize(10);
    doc.setFont('helvetica', 'bold');
    doc.text(`Receipt Number: ${receipt.receiptNumber}`, 15, 42);
    doc.text(`Date of Issue: ${formatAccraDate(receipt.verificationDate || receipt.createdAt, true)}`, 130, 42);

    doc.setDrawColor(226, 232, 240);
    doc.line(15, 46, 195, 46);

    // Student Information Table
    const studentInfo = [
      ['Student Full Name:', receipt.studentName || '—', 'Student Index No:', receipt.studentIndex || '—'],
      ['Programme of Study:', receipt.programmeName || 'General Studies', 'Academic Level:', `Level ${receipt.level || '100'}`],
      ['Academic Period:', receipt.academicPeriod || 'Current Semester', 'Payment Channel:', getChannelLabel(receipt.paymentChannel)],
      ['Payment Provider:', receipt.paymentProvider || '—', 'External Reference:', receipt.externalReference || '—'],
      ['Transaction ID:', receipt.transactionId || '—', 'Verification Status:', 'OFFICIALLY VERIFIED']
    ];

    doc.autoTable({
      startY: 50,
      body: studentInfo,
      theme: 'plain',
      styles: { fontSize: 9, cellPadding: 2 },
      columnStyles: {
        0: { fontStyle: 'bold', textColor: [100, 116, 139], width: 45 },
        1: { textColor: [15, 23, 42], width: 55 },
        2: { fontStyle: 'bold', textColor: [100, 116, 139], width: 45 },
        3: { textColor: [15, 23, 42], width: 45 }
      }
    });

    // Payment Financials Table
    const financeData = [
      ['Total Verified Amount Received', formatGHS(receipt.amountPaid)],
      ['Remaining Fee Balance for Period', formatGHS(receipt.remainingBalance)]
    ];

    doc.autoTable({
      startY: doc.lastAutoTable.finalY + 8,
      head: [['Description', 'Amount (Ghana Cedis)']],
      body: financeData,
      theme: 'grid',
      headStyles: { fillColor: [10, 61, 110], textColor: [255, 255, 255], fontStyle: 'bold' },
      styles: { fontSize: 10, cellPadding: 3.5 },
      columnStyles: {
        0: { fontStyle: 'bold', width: 130 },
        1: { halign: 'right', fontStyle: 'bold', textColor: [16, 185, 129], width: 50 }
      }
    });

    // Security Verification Hash
    const finalY = doc.lastAutoTable.finalY + 14;
    doc.setFillColor(248, 250, 252);
    doc.roundedRect(15, finalY, 180, 26, 3, 3, 'F');
    doc.setDrawColor(203, 213, 225);
    doc.roundedRect(15, finalY, 180, 26, 3, 3, 'D');

    doc.setFontSize(8.5);
    doc.setTextColor(71, 85, 105);
    doc.text(`Digital Verification Code: ${receipt.verificationCode || 'VALID-VERIFIED-TRANSACTION'}`, 20, finalY + 8);
    doc.text(`Verified By: ${receipt.generatedBy || 'Accounts Directorate'} | Africa/Accra Standard Time`, 20, finalY + 14);
    doc.text('This is an authentic computer-generated official receipt. Any alteration renders this certificate invalid.', 20, finalY + 20);

    // Save
    doc.save(`Receipt_${receipt.receiptNumber}.pdf`);
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-200/90 shadow-lg overflow-hidden max-w-2xl mx-auto printable-area">
      {/* Top action bar */}
      <div className="bg-slate-50 border-b border-slate-200 px-6 py-3 flex items-center justify-between no-print">
        <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
          <ShieldCheck className="w-4 h-4 text-emerald-600" />
          Authentic Verified Receipt
        </span>
        <div className="flex items-center gap-2">
          <button
            onClick={handlePrint}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 bg-white border border-slate-300 rounded-lg shadow-2xs hover:bg-slate-50 transition-colors"
          >
            <Printer className="w-3.5 h-3.5" />
            Print
          </button>
          <button
            onClick={handleDownloadPDF}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-brand-600 rounded-lg shadow-2xs hover:bg-brand-700 transition-colors"
          >
            <Download className="w-3.5 h-3.5" />
            Download PDF
          </button>
        </div>
      </div>

      {/* Main receipt body */}
      <div className="p-8">
        {/* Institutional Header */}
        <div className="text-center border-b border-slate-200 pb-6">
          <img
            src="/logo.jpg"
            alt="KNTC Crest"
            className="w-20 h-20 object-contain mx-auto mb-2 bg-white rounded-xl p-1 shadow-sm border border-slate-200"
          />
          <h2 className="text-xl font-black tracking-tight text-slate-900 uppercase">{instName}</h2>
          <p className="text-xs font-semibold text-emerald-800 tracking-wide">Disciplina Opus Et Eventus • Est. 2015</p>
          <p className="text-xs text-slate-500 mt-1">{instAddress}</p>
          <p className="text-xs text-slate-500">Tel: {instPhone} | Email: {instEmail}</p>
          <div className="inline-flex items-center gap-1.5 bg-emerald-50 text-emerald-800 border border-emerald-200 text-xs font-bold px-3 py-1 rounded-full mt-3">
            <CheckCircle className="w-3.5 h-3.5 text-emerald-600" />
            OFFICIAL ELECTRONIC RECEIPT
          </div>
        </div>

        {/* Receipt Meta */}
        <div className="grid grid-cols-2 gap-4 py-4 border-b border-slate-100 text-xs">
          <div>
            <span className="text-slate-400 block font-medium">Receipt Number:</span>
            <span className="font-bold text-slate-800 text-sm font-mono">{receipt.receiptNumber}</span>
          </div>
          <div className="text-right">
            <span className="text-slate-400 block font-medium">Date Verified:</span>
            <span className="font-semibold text-slate-800">{formatAccraDate(receipt.verificationDate || receipt.createdAt, true)}</span>
          </div>
        </div>

        {/* Student & Payment Information */}
        <div className="py-4 space-y-3 text-sm">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <span className="text-xs text-slate-400 block">Student Name</span>
              <span className="font-bold text-slate-900">{receipt.studentName}</span>
            </div>
            <div>
              <span className="text-xs text-slate-400 block">Student Index Number</span>
              <span className="font-semibold text-slate-900 font-mono">{receipt.studentIndex}</span>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <span className="text-xs text-slate-400 block">Programme</span>
              <span className="text-slate-800">{receipt.programmeName || 'General Studies'}</span>
            </div>
            <div>
              <span className="text-xs text-slate-400 block">Academic Level</span>
              <span className="text-slate-800">Level {receipt.level || '100'}</span>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <span className="text-xs text-slate-400 block">Payment Channel & Provider</span>
              <span className="text-slate-800">{receipt.paymentProvider} ({getChannelLabel(receipt.paymentChannel)})</span>
            </div>
            <div>
              <span className="text-xs text-slate-400 block">Bank / MoMo Reference</span>
              <span className="font-mono text-slate-800 font-medium">{receipt.externalReference}</span>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <span className="text-xs text-slate-400 block">Internal Transaction ID</span>
              <span className="font-mono text-xs text-slate-600">{receipt.transactionId}</span>
            </div>
            <div>
              <span className="text-xs text-slate-400 block">Verified By</span>
              <span className="text-slate-800 text-xs font-medium">{receipt.generatedBy || 'Accounts Directorate'}</span>
            </div>
          </div>
        </div>

        {/* Amount Box */}
        <div className="bg-slate-50 rounded-xl p-5 border border-slate-200 mt-3 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-sm font-bold text-slate-700">Amount Paid (GHS):</span>
            <span className="text-2xl font-black text-emerald-600 font-mono">{formatGHS(receipt.amountPaid)}</span>
          </div>
          <div className="flex items-center justify-between text-xs pt-2 border-t border-slate-200">
            <span className="text-slate-500 font-medium">Remaining Outstanding Balance:</span>
            <span className="font-bold text-slate-800 font-mono">{formatGHS(receipt.remainingBalance)}</span>
          </div>
        </div>

        {/* Security QR and Verification Hash */}
        <div className="mt-6 pt-4 border-t border-slate-100 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-slate-100 rounded-lg text-slate-700">
              <QrCode className="w-8 h-8" />
            </div>
            <div className="text-[11px] text-slate-500 leading-tight">
              <p className="font-semibold text-slate-800">Verification Hash:</p>
              <p className="font-mono text-slate-600">{receipt.verificationCode}</p>
              <p className="text-[10px] text-slate-400 mt-0.5">Scan or verify at /verify/{receipt.verificationCode}</p>
            </div>
          </div>

          {/* Institutional Stamp seal badge */}
          <div className="w-20 h-20 rounded-full border-2 border-dashed border-emerald-600 flex flex-col items-center justify-center text-center rotate-[-8deg] p-1 select-none">
            <span className="text-[7px] font-black uppercase tracking-widest text-emerald-800">ACCOUNTS</span>
            <span className="text-[9px] font-extrabold uppercase text-emerald-700">VERIFIED</span>
            <span className="text-[7px] font-bold text-emerald-800">KNTC KWAPONG</span>
          </div>
        </div>
      </div>
    </div>
  );
}

