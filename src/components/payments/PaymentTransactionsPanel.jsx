import { useState, useEffect, useCallback, useMemo } from "react";
import {
  FaSearch,
  FaSpinner,
  FaSyncAlt,
  FaReceipt,
  FaEye,
  FaTimes,
} from "react-icons/fa";
import { toast } from "react-toastify";
import { getAllPayments } from "../../service/paymentService";
import TaxInvoiceModal from "./TaxInvoiceModal";

const statusBadgeStyles = {
  SUCCESS: "bg-emerald-50 text-emerald-700 border-emerald-200",
  PENDING: "bg-amber-50 text-amber-700 border-amber-200",
  FAILED: "bg-rose-50 text-rose-700 border-rose-200",
};

const PaymentTransactionsPanel = () => {
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [totalRevenue, setTotalRevenue] = useState(0);
  const [totalCount, setTotalCount] = useState(0);
  const [selectedTx, setSelectedTx] = useState(null);
  const [selectedInvoice, setSelectedInvoice] = useState(null);

  // Filters
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [typeFilter, setTypeFilter] = useState("ALL");
  const [page, setPage] = useState(1);
  const limit = 10;

  const fetchTransactions = useCallback(async () => {
    try {
      setLoading(true);
      const res = await getAllPayments({
        search: search.trim() || undefined,
        status: statusFilter !== "ALL" ? statusFilter : undefined,
        payment_type: typeFilter !== "ALL" ? typeFilter : undefined,
        page,
        limit,
      });

      setTransactions(res?.data || []);
      setTotalRevenue(res?.totalRevenue || 0);
      setTotalCount(res?.totalCount || 0);
    } catch (err) {
      console.error(err);
      toast.error(err.response?.data?.message || "Failed to load transactions");
    } finally {
      setLoading(false);
    }
  }, [search, statusFilter, typeFilter, page, limit]);

  useEffect(() => {
    let active = true;
    getAllPayments({
      search: search.trim() || undefined,
      status: statusFilter !== "ALL" ? statusFilter : undefined,
      payment_type: typeFilter !== "ALL" ? typeFilter : undefined,
      page,
      limit,
    })
      .then((res) => {
        if (!active) return;
        setTransactions(res?.data || []);
        setTotalRevenue(res?.totalRevenue || 0);
        setTotalCount(res?.totalCount || 0);
      })
      .catch((err) => {
        if (active) {
          console.error(err);
          toast.error(err.response?.data?.message || "Failed to load transactions");
        }
      })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [search, statusFilter, typeFilter, page, limit]);

  const metrics = useMemo(() => {
    const successCount = transactions.filter((t) => t.status === "SUCCESS").length;
    const pendingCount = transactions.filter((t) => t.status === "PENDING").length;
    const individualCount = transactions.filter((t) => t.payment_type === "INDIVIDUAL").length;
    const cohortCount = transactions.filter((t) => t.payment_type === "COHORT").length;
    return { successCount, pendingCount, individualCount, cohortCount };
  }, [transactions]);

  const totalPages = Math.max(1, Math.ceil(totalCount / limit));
  const goToPage = (next) => {
    setLoading(true);
    setPage(next);
  };
  const pageButton = "rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40";

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-semibold tracking-tight text-slate-900">Payment transactions</h2>
          <p className="mt-1 text-sm text-slate-500">Online admissions and student payments.</p>
        </div>
        <button type="button" onClick={fetchTransactions} disabled={loading} className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-60">
          <FaSyncAlt className={loading ? "animate-spin" : ""} /> Refresh
        </button>
      </header>

      <div className="grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-slate-200 bg-slate-200 lg:grid-cols-4">
        {[
          ["Total revenue", `₹${Number(totalRevenue || 0).toLocaleString("en-IN")}`, "text-emerald-600"],
          ["All transactions", totalCount],
          ["Individual (this page)", metrics.individualCount],
          ["Cohort (this page)", metrics.cohortCount],
        ].map(([label, value, tone]) => (
          <div key={label} className="bg-white p-5">
            <p className="text-sm text-slate-500">{label}</p>
            <p className={`mt-1 text-3xl font-semibold tabular-nums ${tone || "text-slate-900"}`}>{value}</p>
          </div>
        ))}
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <div className="relative min-w-[220px] flex-1">
          <FaSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-xs text-slate-400" />
          <input type="search" aria-label="Search transactions" placeholder="Search by student name or email" value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} className="h-10 w-full rounded-lg border border-slate-300 bg-white pl-9 pr-3 text-sm outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-100" />
        </div>
        <select aria-label="Filter by status" value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }} className="h-10 rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-700 outline-none focus:border-orange-500">
          <option value="ALL">All payment statuses</option>
          <option value="SUCCESS">Success</option>
          <option value="PENDING">Pending</option>
          <option value="FAILED">Failed</option>
        </select>
        <select aria-label="Filter by admission type" value={typeFilter} onChange={(e) => { setTypeFilter(e.target.value); setPage(1); }} className="h-10 rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-700 outline-none focus:border-orange-500">
          <option value="ALL">All admission types</option>
          <option value="INDIVIDUAL">Individual admission</option>
          <option value="COHORT">College cohort</option>
        </select>
      </div>

      {/* Transactions Table */}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        {loading ? (
          <div className="flex flex-col items-center justify-center p-16 text-orange-600 gap-3">
            <FaSpinner className="animate-spin text-3xl" />
            <p className="text-sm font-bold text-slate-600">Loading transactions...</p>
          </div>
        ) : transactions.length === 0 ? (
          <div className="p-16 text-center text-slate-500">
            <FaReceipt className="mx-auto text-4xl text-slate-300 mb-3" />
            <p className="font-bold text-slate-700">No payment records found</p>
            <p className="text-xs text-slate-400 mt-1">
              Transactions will appear here automatically when students enroll online.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-sm text-slate-500">
                <tr>
                  <th className="py-3 px-4 font-medium">Receipt / Order</th>
                  <th className="py-3 px-4 font-medium">Student</th>
                  <th className="py-3 px-4 font-medium">Course</th>
                  <th className="py-3 px-4 font-medium">Type</th>
                  <th className="py-3 px-4 font-medium">Amount</th>
                  <th className="py-3 px-4 font-medium">Status</th>
                  <th className="py-3 px-4 font-medium">Date</th>
                  <th className="py-3 px-4 font-medium text-right">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {transactions.map((tx) => {
                  const studentName =
                    [tx.student?.first_name, tx.student?.last_name].filter(Boolean).join(" ") ||
                    tx.student?.email ||
                    `User #${tx.student_id}`;

                  return (
                    <tr key={tx.id} className="hover:bg-slate-50">
                      <td className="py-3.5 px-4 font-mono text-xs text-slate-600">
                        <div className="truncate max-w-[150px]" title={tx.receipt || tx.razorpay_order_id}>
                          {tx.receipt || tx.razorpay_order_id}
                        </div>
                        {tx.razorpay_payment_id && (
                          <div className="text-[10px] text-emerald-600 font-mono">
                            {tx.razorpay_payment_id}
                          </div>
                        )}
                      </td>

                      <td className="py-3.5 px-4">
                        <div className="font-bold text-slate-900">{studentName}</div>
                        <div className="text-[11px] text-slate-500">{tx.student?.email}</div>
                      </td>

                      <td className="py-3.5 px-4">
                        <div className="font-bold text-slate-800 truncate max-w-[180px]">
                          {tx.course?.title || `Course #${tx.course_id}`}
                        </div>
                        <div className="text-[10px] text-orange-600 font-semibold">
                          {tx.course?.category}
                        </div>
                      </td>

                      <td className="py-3.5 px-4">
                        <span className="text-slate-700">{tx.payment_type === "INDIVIDUAL" ? "Individual" : tx.payment_type === "COHORT" ? "Cohort" : tx.payment_type}</span>
                      </td>

                      <td className="py-3.5 px-4 font-bold text-slate-900">
                        ₹{Number(tx.amount || 0).toLocaleString("en-IN")}
                      </td>

                      <td className="py-3.5 px-4">
                        <span
                          className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[10px] font-extrabold border ${
                            statusBadgeStyles[tx.status] || "bg-slate-100 text-slate-700 border-slate-200"
                          }`}
                        >
                          <span
                            className={`h-1.5 w-1.5 rounded-full ${
                              tx.status === "SUCCESS"
                                ? "bg-emerald-500"
                                : tx.status === "PENDING"
                                ? "bg-amber-500"
                                : "bg-rose-500"
                            }`}
                          />
                          {tx.status}
                        </span>
                      </td>

                      <td className="py-3.5 px-4 text-slate-500 whitespace-nowrap">
                        {tx.created_at ? new Date(tx.created_at).toLocaleDateString("en-IN") : "N/A"}
                      </td>

                      <td className="py-3.5 px-4 text-right">
                        <button
                          type="button"
                          onClick={() =>
                            tx.status === "SUCCESS"
                              ? setSelectedInvoice(tx)
                              : setSelectedTx(tx)
                          }
                          className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-medium text-slate-700 hover:border-slate-900 hover:bg-slate-900 hover:text-white"
                        >
                          <FaEye className="text-xs" />
                          View
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 px-4 py-3">
          <p className="text-sm text-slate-500">
            {totalCount ? `Showing ${(page - 1) * limit + 1}–${Math.min(page * limit, totalCount)} of ${totalCount}` : "No records"}
          </p>
          <div className="flex items-center gap-3">
            <button type="button" disabled={loading || page <= 1} onClick={() => goToPage(page - 1)} className={pageButton}>Previous</button>
            <span className="text-sm text-slate-600">Page {page} of {totalPages}</span>
            <button type="button" disabled={loading || page >= totalPages} onClick={() => goToPage(page + 1)} className={pageButton}>Next</button>
          </div>
        </div>
      </div>

      {/* Transaction Details Modal */}
      {selectedTx && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs">
          <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl">
            <div className="flex items-start justify-between border-b border-slate-100 pb-4">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-orange-100 text-orange-600 font-bold">
                  <FaReceipt className="text-xl" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-slate-900">Transaction Receipt</h3>
                  <p className="text-xs text-slate-500 font-mono">
                    ID #{selectedTx.id} &bull; {selectedTx.receipt || selectedTx.razorpay_order_id}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedTx(null)}
                className="rounded-xl p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition"
              >
                <FaTimes />
              </button>
            </div>

            <div className="mt-5 space-y-3 text-xs max-h-[60vh] overflow-y-auto pr-1">
              <div className="rounded-xl bg-slate-50 border border-slate-200 p-4 space-y-2">
                <div className="flex justify-between items-center py-1 border-b border-slate-200">
                  <span className="text-slate-500 font-medium">Status</span>
                  <span
                    className={`font-black uppercase px-2 py-0.5 rounded text-[10px] border ${
                      statusBadgeStyles[selectedTx.status] || "bg-slate-100"
                    }`}
                  >
                    {selectedTx.status}
                  </span>
                </div>
                <div className="flex justify-between items-center py-1 border-b border-slate-200">
                  <span className="text-slate-500 font-medium">Amount</span>
                  <span className="text-sm font-black text-emerald-700">
                    ₹{Number(selectedTx.amount || 0).toLocaleString("en-IN")} {selectedTx.currency}
                  </span>
                </div>
                <div className="flex justify-between items-center py-1 border-b border-slate-200">
                  <span className="text-slate-500 font-medium">Admission Type</span>
                  <span className="font-bold text-slate-800">{selectedTx.payment_type}</span>
                </div>
                <div className="flex justify-between items-center py-1 border-b border-slate-200">
                  <span className="text-slate-500 font-medium">Course</span>
                  <span className="font-bold text-slate-800">{selectedTx.course?.title || `ID ${selectedTx.course_id}`}</span>
                </div>
                <div className="flex justify-between items-center py-1 border-b border-slate-200">
                  <span className="text-slate-500 font-medium">Student</span>
                  <span className="font-bold text-slate-800">
                    {[selectedTx.student?.first_name, selectedTx.student?.last_name].filter(Boolean).join(" ") || "Student"}
                  </span>
                </div>
                <div className="flex justify-between items-center py-1 border-b border-slate-200">
                  <span className="text-slate-500 font-medium">Student Email</span>
                  <span className="font-mono text-slate-700">{selectedTx.student?.email}</span>
                </div>
                <div className="flex justify-between items-center py-1 border-b border-slate-200">
                  <span className="text-slate-500 font-medium">Razorpay Order ID</span>
                  <span className="font-mono text-slate-700">{selectedTx.razorpay_order_id}</span>
                </div>
                {selectedTx.razorpay_payment_id && (
                  <div className="flex justify-between items-center py-1 border-b border-slate-200">
                    <span className="text-slate-500 font-medium">Razorpay Payment ID</span>
                    <span className="font-mono font-bold text-emerald-700">{selectedTx.razorpay_payment_id}</span>
                  </div>
                )}
                {selectedTx.payment_method && (
                  <div className="flex justify-between items-center py-1 border-b border-slate-200">
                    <span className="text-slate-500 font-medium">Payment Method</span>
                    <span className="font-bold text-slate-700">{selectedTx.payment_method}</span>
                  </div>
                )}
                <div className="flex justify-between items-center py-1">
                  <span className="text-slate-500 font-medium">Timestamp</span>
                  <span className="text-slate-700">
                    {selectedTx.created_at ? new Date(selectedTx.created_at).toLocaleString("en-IN") : "N/A"}
                  </span>
                </div>
              </div>
            </div>

            <div className="mt-5 flex justify-end">
              <button
                type="button"
                onClick={() => setSelectedTx(null)}
                className="rounded-xl bg-slate-100 hover:bg-slate-200 px-5 py-2.5 text-xs font-bold text-slate-700 transition"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
      {selectedInvoice && (
        <TaxInvoiceModal
          receipt={selectedInvoice}
          onClose={() => setSelectedInvoice(null)}
        />
      )}
    </div>
  );
};

export default PaymentTransactionsPanel;