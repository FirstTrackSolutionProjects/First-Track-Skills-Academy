import { useState } from "react";
import { createPortal } from "react-dom";
import {
  FaTimes,
  FaPrint,
  FaDownload,
  FaFileInvoice,
  FaSpinner,
} from "react-icons/fa";
import {
  COMPANY_INFO,
  calculateTaxBreakdown,
  formatInvoiceDate,
  getInvoiceNumber,
  numberToWordsINR,
  downloadInvoiceAsFile,
  downloadInvoiceAsPDF,
  getInvoiceCustomerState,
  isSameStateAsSupplier,
} from "../../utils/invoiceGenerator";
import { formatCourseDuration } from "../../utils/courseDuration";

const TaxInvoiceModal = ({ receipt, currentUser, onClose, isOdisha: sameStateOverride }) => {
  const [downloadingPdf, setDownloadingPdf] = useState(false);
  if (!receipt) return null;

  const amount = Number(receipt.amount);
  if (!Number.isFinite(amount) || amount <= 0) {
    return createPortal(
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/70 p-4">
        <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
          <h2 className="text-lg font-bold text-slate-900">Invoice unavailable</h2>
          <p className="mt-2 text-sm text-slate-600">This transaction does not contain a valid paid amount.</p>
          <button type="button" onClick={onClose} className="mt-5 rounded-xl bg-slate-100 px-4 py-2 text-sm font-semibold text-slate-700">
            Close
          </button>
        </div>
      </div>,
      document.body
    );
  }

  const customerState = getInvoiceCustomerState(receipt, currentUser);
  const isSameState =
    typeof sameStateOverride === "boolean"
      ? sameStateOverride
      : isSameStateAsSupplier(customerState);
  const tax = calculateTaxBreakdown(
    amount,
    isSameState,
    receipt.taxable_amount,
    receipt.gst_amount
  );
  const invoiceNo = getInvoiceNumber(receipt);
  const invoiceDate = formatInvoiceDate(receipt.created_at);

  const studentProfile =
    receipt.student?.student_profile ||
    receipt.student_profile ||
    currentUser?.student_profile ||
    {};
  const studentName =
    [
      receipt.student?.first_name || currentUser?.first_name,
      receipt.student?.last_name || currentUser?.last_name,
    ]
      .filter(Boolean)
      .join(" ")
      .trim()
      .toUpperCase() || "Not provided";

  const studentEmail =
    receipt.student?.email || currentUser?.email || "Not provided";
  const studentPhone =
    receipt.student?.phone_number ||
    receipt.student?.phone ||
    studentProfile.phone_number ||
    currentUser?.phone_number ||
    currentUser?.student_profile?.phone_number ||
    "Not provided";

  const studentAddress =
    receipt.student?.address ||
    (studentProfile.district
      ? `${studentProfile.district}, ${studentProfile.state || "Odisha"}, India - ${studentProfile.pin || "751007"}`
      : `${customerState}, India`);

  const courseTitle =
    receipt.course?.title || "Course";
  const courseCategory = receipt.course?.category || "N/A";
  const durationLabel = formatCourseDuration(receipt.course?.duration_weeks);
  const orderRef =
    receipt.razorpay_payment_id ||
    receipt.razorpay_order_id ||
    "N/A";

  const amountInWords = numberToWordsINR(amount);

  const handlePrint = () => {
    window.print();
  };

  const handleDownloadFile = () => {
    downloadInvoiceAsFile(receipt, currentUser, {
      isOdisha: isSameState,
      customerState,
      invoiceNo,
    });
  };

  const handleDownloadPDF = async () => {
    try {
      setDownloadingPdf(true);
      await downloadInvoiceAsPDF("print-invoice-sheet", invoiceNo);
    } finally {
      setDownloadingPdf(false);
    }
  };

  return createPortal(
    <div className="invoice-modal-overlay fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-2 sm:p-4 backdrop-blur-sm">
      {/* Print Stylesheet injection to ensure pixel-perfect print isolation */}
      <style>{`
        @media print {
          body * {
            visibility: hidden !important;
          }
          #print-invoice-sheet, #print-invoice-sheet * {
            visibility: visible !important;
          }
          #print-invoice-sheet {
            position: absolute !important;
            left: 0 !important;
            top: 0 !important;
            width: 100% !important;
            max-width: 100% !important;
            min-height: 0 !important;
            margin: 0 !important;
            padding: 12mm 15mm !important;
            border: none !important;
            box-shadow: none !important;
            background: #ffffff !important;
          }
          .invoice-modal-container {
            position: static !important;
            display: block !important;
            width: auto !important;
            max-width: none !important;
            max-height: none !important;
            overflow: visible !important;
            border: none !important;
            box-shadow: none !important;
          }
          .invoice-modal-overlay {
            position: static !important;
            display: block !important;
            padding: 0 !important;
            overflow: visible !important;
            background: transparent !important;
            backdrop-filter: none !important;
          }
          .invoice-preview-viewport {
            display: block !important;
            max-height: none !important;
            min-height: 0 !important;
            overflow: visible !important;
            padding: 0 !important;
            background: #ffffff !important;
          }
          .no-print {
            display: none !important;
          }
        }
      `}</style>

      <div className="invoice-modal-container relative flex max-h-[94vh] w-full max-w-4xl flex-col overflow-hidden rounded-3xl bg-white shadow-2xl">
        {/* Header (print mein nahi aata) */}
        <div className="no-print shrink-0">
          <div className="flex flex-wrap items-center justify-between gap-3 bg-slate-900 px-4 py-4 text-white sm:px-6">
            <div className="flex items-center gap-3">
              <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-orange-500 text-lg text-slate-900">
                <FaFileInvoice />
              </span>
              <div>
                <h2 className="text-base font-black sm:text-lg">Tax Invoice</h2>
                <p className="text-xs text-slate-300">
                  {invoiceNo} • SAC {COMPANY_INFO.sacCode} • {isSameState ? "CGST + SGST" : "IGST"}
                </p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button type="button" onClick={handleDownloadPDF} disabled={downloadingPdf} className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-orange-500 px-5 py-2.5 text-sm font-bold text-slate-900 hover:bg-orange-400 disabled:opacity-60">
                {downloadingPdf ? <FaSpinner className="animate-spin" /> : <FaDownload />} PDF
              </button>
              <button type="button" onClick={handleDownloadFile} className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-white/10 px-4 py-2.5 text-sm font-bold hover:bg-white/20">
                <FaDownload /> HTML
              </button>
              <button type="button" onClick={handlePrint} className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-white/10 px-4 py-2.5 text-sm font-bold hover:bg-white/20">
                <FaPrint /> Print
              </button>
              <button type="button" onClick={onClose} aria-label="Close invoice" className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-full bg-white/10 hover:bg-red-500">
                <FaTimes />
              </button>
            </div>
          </div>
          {receipt.status && receipt.status.toUpperCase() !== "SUCCESS" && (
            <p className="bg-amber-100 px-4 py-2 text-sm font-bold text-amber-900 sm:px-6">
              Payment status: {receipt.status.toUpperCase()}. This payment is not confirmed as received.
            </p>
          )}
        </div>

        {/* Scrollable Printable Invoice Container */}
        <div className="invoice-preview-viewport flex min-h-0 flex-1 items-start justify-center overflow-auto bg-slate-200 p-3 sm:p-8">
          <div
            id="print-invoice-sheet"
            className="h-max w-full max-w-[820px] min-h-[297mm] bg-white p-6 sm:p-10 shadow-xl border-t-8 border-orange-500 text-slate-800 text-[12px] sm:text-[13px] leading-relaxed"
          >
            {/* Header Section */}
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div className="flex items-center gap-3.5">
                <img
                  src="/images/companylogo.jpg"
                  alt="Company Logo"
                  className="h-12 w-12 sm:h-14 sm:w-14 rounded-full border-2 border-orange-500 object-cover shrink-0 shadow-xs"
                />
                <div>
                  <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight leading-none">
                    First Track Skills Academy
                  </h1>
                  <p className="text-[11px] font-semibold text-slate-500 mt-1">
                    {COMPANY_INFO.legalEntity} &bull; Student Tuition Invoice
                  </p>
                </div>
              </div>

              <div className="text-left sm:text-right text-xs text-slate-600 font-medium">
                <div>
                  <span className="text-slate-400 font-semibold">Invoice No:</span>{" "}
                  <strong className="text-slate-900 font-mono">{invoiceNo}</strong>
                </div>
                <div>
                  <span className="text-slate-400 font-semibold">Invoice Date:</span>{" "}
                  <strong className="text-slate-900">{invoiceDate}</strong>
                </div>
                <div>
                  <span className="text-slate-400 font-semibold">HSN/SAC Code:</span>{" "}
                  <strong className="text-slate-900 font-mono">{COMPANY_INFO.sacCode}</strong>
                </div>
              </div>
            </div>

            {/* Orange / Copper Accent Line */}
            <div className="h-0.75 w-full bg-[#b85d19] my-4 sm:my-5"></div>

            {/* From & To Section */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 sm:gap-10 text-[11.5px] text-slate-600 leading-normal my-4">
              {/* From Column */}
              <div className="space-y-0.5 rounded-xl bg-slate-50 p-4">
                <div className="text-xs font-black text-orange-600 uppercase tracking-wider mb-1.5">
                  From
                </div>
                <div className="font-bold text-slate-900">{COMPANY_INFO.legalEntity}</div>
                <div>{COMPANY_INFO.address}</div>
                <div>Contact No: {COMPANY_INFO.contactNo}</div>
                <div>Email Id: {COMPANY_INFO.email}</div>
                <div>
                  <strong>GSTIN:</strong> {COMPANY_INFO.gstin}
                </div>
                <div>
                  <strong>PAN:</strong> {COMPANY_INFO.pan}
                </div>
              </div>

              {/* To Column */}
              <div className="space-y-0.5 rounded-xl bg-slate-50 p-4">
                <div className="text-xs font-black text-orange-600 uppercase tracking-wider mb-1.5">
                  To
                </div>
                <div className="font-bold text-slate-900">{studentName}</div>
                <div>{studentAddress}</div>
                <div><strong>Place of Supply:</strong> {customerState}</div>
                <div>Contact No: {studentPhone}</div>
                <div>Email: {studentEmail}</div>
                <div>
                  <strong>GSTIN:</strong> N/A
                </div>
                <div>
                  <strong>PAN:</strong> N/A
                </div>
              </div>
            </div>

            {/* Items Table */}
            <div className="overflow-x-auto mt-6 mb-4">
              <table className="w-full border-collapse text-[11px] sm:text-xs">
                <thead>
                  <tr className="bg-slate-900 text-white font-bold">
                    <th className="py-2.5 px-2 text-center border-r border-slate-700 w-[5%]">
                      S.L
                    </th>
                    <th className="py-2.5 px-2 text-center border-r border-slate-700 w-[18%]">
                      Date
                    </th>
                    <th className="py-2.5 px-3 text-left border-r border-slate-700 w-[32%]">
                      Order ID / Consignment
                    </th>
                    <th className="py-2.5 px-2 text-center border-r border-slate-700 w-[6%]">
                      Qty
                    </th>
                    <th className="py-2.5 px-2 text-center border-r border-slate-700 w-[13%]">
                      Course Fee (Rs)
                    </th>
                    <th className="py-2.5 px-2 text-center border-r border-slate-700 w-[13%]">
                      Dispute Charge (Rs)
                    </th>
                    <th className="py-2.5 px-2 text-center border-r border-slate-700 w-[13%]">
                      Extra Charge (Rs)
                    </th>
                    <th className="py-2.5 px-2 text-center w-[14%]">
                      Total Amount (Rs)
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  <tr className="border-b border-slate-200">
                    <td className="py-3 px-2 text-center font-semibold text-slate-700">1</td>
                    <td className="py-3 px-2 text-center font-mono text-[10px] sm:text-[11px] text-slate-600">
                      {invoiceDate}
                    </td>
                    <td className="py-3 px-3 text-left">
                      <div className="font-bold text-slate-900">{courseTitle}</div>
                      <div className="text-[10px] text-slate-500 font-mono mt-0.5">
                        Ref: {orderRef} &bull; {durationLabel} &bull; {courseCategory}
                      </div>
                    </td>
                    <td className="py-3 px-2 text-center font-semibold text-slate-700">1</td>
                    <td className="py-3 px-2 text-center font-mono">
                      {tax.bv.toFixed(2)}
                    </td>
                    <td className="py-3 px-2 text-center font-mono text-slate-400">0.00</td>
                    <td className="py-3 px-2 text-center font-mono text-slate-400">0.00</td>
                    <td className="py-3 px-2 text-center font-mono font-bold text-slate-900">
                      {tax.total.toFixed(2)}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>

            {/* Bottom Summary Section (Words on Left, Tax Box on Right) */}
            <div className="mt-4 grid grid-cols-1 sm:grid-cols-12 gap-6 pt-2">
              <div className="sm:col-span-7 text-xs text-slate-600 flex flex-col justify-between">
                <div>
                  <span className="font-bold text-slate-800">Total Amount in Words:</span>{" "}
                  <span className="font-medium text-slate-700">{amountInWords}.</span>
                </div>

                <div className="mt-6 text-[11px] text-slate-500 leading-relaxed hidden sm:block">
                  <div className="font-semibold text-slate-700">Tax Breakdown Notice:</div>
                  {isSameState
                    ? `CGST and SGST apply because both the supplier and recipient are in ${customerState}.`
                    : `IGST applies because the recipient is in ${customerState}, outside Odisha.`}{" "}
                  Commercial training and vocational skill education are taxed at 18% GST (SAC: 999293).
                </div>
              </div>

              {/* Tax Calculations Box */}
              <div className="sm:col-span-5">
                <table className="w-full text-xs border-collapse">
                  <tbody>
                    <tr>
                      <td className="py-1 text-slate-500 font-semibold">BV</td>
                      <td className="py-1 text-right font-mono font-medium text-slate-800">
                        Rs. {tax.bv.toFixed(2)}
                      </td>
                    </tr>
                    <tr>
                      <td className="py-1 text-slate-500 font-semibold">CGST (9%)</td>
                      <td className="py-1 text-right font-mono font-medium text-slate-800">
                        Rs. {tax.cgst.toFixed(2)}
                      </td>
                    </tr>
                    <tr>
                      <td className="py-1 text-slate-500 font-semibold">SGST (9%)</td>
                      <td className="py-1 text-right font-mono font-medium text-slate-800">
                        Rs. {tax.sgst.toFixed(2)}
                      </td>
                    </tr>
                    <tr>
                      <td className="py-1 text-slate-500 font-semibold">IGST (18%)</td>
                      <td className="py-1 text-right font-mono font-medium text-slate-800">
                        Rs. {tax.igst.toFixed(2)}
                      </td>
                    </tr>
                    <tr className="border-t-2 border-orange-500 bg-orange-50 font-bold text-slate-900">
                      <td className="px-2 py-3 text-xs uppercase tracking-wide">
                        Total Amount (With Tax)
                      </td>
                      <td className="px-2 py-3 text-right font-mono text-sm font-black">
                        Rs. {tax.total.toFixed(2)}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>

            {/* Footer */}
            <div className="mt-10 pt-4 border-t border-slate-200 text-center text-[11px] text-slate-500 leading-normal">
              <div>Details: Billing of {invoiceDate}</div>
              <div className="mt-0.5">
                This is a computer-generated invoice and does not require a signature.
              </div>
            </div>
          </div>
        </div>

        <div className="no-print shrink-0 border-t border-slate-200 bg-white px-4 py-3 text-center text-xs text-slate-500">
          Need an official stamped copy? Reach out to{" "}
          <a href="mailto:support@firsttracksolution.in" className="font-bold text-orange-600 underline">
            support@firsttracksolution.in
          </a>
        </div>
      </div>
    </div>,
    document.body
  );
};

export default TaxInvoiceModal;