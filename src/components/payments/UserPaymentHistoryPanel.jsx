import { useState, useEffect, useCallback, useMemo } from "react";
import { Link } from "react-router-dom";
import {
  FaCreditCard, FaReceipt, FaSearch, FaSpinner, FaCheckCircle,
  FaClock, FaTimesCircle, FaSyncAlt, FaBookOpen,
} from "react-icons/fa";
import { toast } from "react-toastify";
import { getMyPayments } from "../../service/paymentService";
import TaxInvoiceModal from "./TaxInvoiceModal";

const statusConfig = {
  SUCCESS: { label: "Successful", badge: "bg-emerald-100 text-emerald-800", bar: "bg-emerald-500", Icon: FaCheckCircle },
  PENDING: { label: "Pending", badge: "bg-amber-100 text-amber-800", bar: "bg-amber-500", Icon: FaClock },
  FAILED: { label: "Failed", badge: "bg-rose-100 text-rose-800", bar: "bg-rose-500", Icon: FaTimesCircle },
};

const filters = [["ALL", "All"], ["SUCCESS", "Successful"], ["PENDING", "Pending"], ["FAILED", "Failed"]];

const money = (amount) => `₹${Number(amount || 0).toLocaleString("en-IN")}`;

const fullName = (student) => `${student?.first_name || ""} ${student?.last_name || ""}`.trim();

const formatDateTime = (value) =>
  value
    ? new Date(value).toLocaleString("en-IN", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" })
    : "N/A";

const UserPaymentHistoryPanel = ({ isCollege = false, currentUser = null }) => {
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [selectedReceipt, setSelectedReceipt] = useState(null);

  const fetchPayments = useCallback(async () => {
    try {
      setLoading(true);
      const data = await getMyPayments();
      setPayments(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error("Failed to load user payments:", err);
      toast.error(err.response?.data?.message || "Failed to load payment history");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    getMyPayments()
      .then((data) => { if (active) setPayments(Array.isArray(data) ? data : []); })
      .catch((err) => {
        if (active) {
          console.error("Failed to load user payments:", err);
          toast.error(err.response?.data?.message || "Failed to load payment history");
        }
      })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  const filteredPayments = useMemo(() => {
    const term = search.toLowerCase().trim();
    return payments.filter((item) => {
      if (statusFilter !== "ALL" && (item.status || "PENDING").toUpperCase() !== statusFilter) return false;
      if (!term) return true;
      return [
        item.course?.title,
        item.course?.category,
        item.razorpay_payment_id,
        item.razorpay_order_id,
        fullName(item.student),
      ].some((text) => text?.toLowerCase().includes(term));
    });
  }, [payments, statusFilter, search]);

  const metrics = useMemo(() => {
    const success = payments.filter((p) => p.status === "SUCCESS");
    return {
      totalSpent: success.reduce((sum, p) => sum + (Number(p.amount) || 0), 0),
      successCount: success.length,
      pendingCount: payments.filter((p) => p.status === "PENDING").length,
      totalCount: payments.length,
    };
  }, [payments]);

  return (
    <div className="space-y-6">
      {/* Summary hero */}
      <section className="rounded-3xl bg-slate-900 p-6 text-white shadow-xl sm:p-10">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h2 className="text-sm font-bold text-slate-300">
              {isCollege ? "Total fees paid by your students" : "Total fees paid"}
            </h2>
            <p className="mt-1 text-4xl font-black sm:text-6xl">{money(metrics.totalSpent)}</p>
          </div>
          <button
            type="button"
            onClick={fetchPayments}
            disabled={loading}
            className="inline-flex items-center gap-2 rounded-full bg-orange-500 px-5 py-3 text-sm font-bold text-slate-900 hover:bg-orange-400 disabled:opacity-60"
          >
            <FaSyncAlt className={loading ? "animate-spin" : ""} /> Refresh
          </button>
        </div>
        <div className="mt-8 grid grid-cols-3 gap-3">
          {[
            ["Successful", metrics.successCount, "bg-emerald-400"],
            ["Pending", metrics.pendingCount, "bg-amber-400"],
            ["All records", metrics.totalCount, "bg-orange-500"],
          ].map(([label, value, bar]) => (
            <div key={label} className="rounded-2xl bg-white/10 p-4">
              <div className={`mb-3 h-1.5 w-8 rounded-full ${bar}`} />
              <p className="text-3xl font-black">{value}</p>
              <p className="text-xs font-bold text-slate-300">{label}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Search and filter */}
      <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
        <label className="relative block w-full xl:max-w-md">
          <FaSearch className="absolute left-5 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            aria-label="Search payments"
            placeholder="Search course, payment ID or order ID"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full rounded-full bg-white py-3 pl-12 pr-4 text-sm shadow-md outline-none focus:ring-2 focus:ring-orange-500"
          />
        </label>
        <div className="flex flex-wrap gap-2">
          {filters.map(([value, label]) => (
            <button
              key={value}
              type="button"
              aria-pressed={statusFilter === value}
              onClick={() => setStatusFilter(value)}
              className={`rounded-full px-5 py-2.5 text-sm font-bold transition ${
                statusFilter === value ? "bg-slate-900 text-white" : "bg-white text-slate-700 shadow-sm hover:bg-orange-50"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Payment records */}
      {loading ? (
        <div className="flex min-h-[260px] items-center justify-center gap-3 rounded-3xl bg-white font-semibold text-slate-700 shadow-lg">
          <FaSpinner className="animate-spin text-xl text-orange-500" /> Loading payment history...
        </div>
      ) : !filteredPayments.length ? (
        <div className="rounded-3xl border-2 border-dashed border-orange-300 bg-orange-50 p-10 text-center">
          <FaCreditCard className="mx-auto mb-3 text-4xl text-orange-500" />
          <h3 className="font-bold text-slate-900">No payment transactions found</h3>
          <p className="mx-auto mt-1 max-w-md text-sm text-slate-600">
            {search || statusFilter !== "ALL"
              ? "No payments match your search or filter. Try resetting them."
              : isCollege
              ? "No student payments have been recorded under your partner college yet."
              : "You haven't made any course fee payments yet. Explore our career programs to enroll."}
          </p>
          {!isCollege && (
            <Link to="/courses" className="mt-6 inline-flex items-center gap-2 rounded-full bg-orange-500 px-6 py-3 text-sm font-bold text-slate-900 hover:bg-orange-400">
              <FaBookOpen /> Browse Courses
            </Link>
          )}
        </div>
      ) : (
        <ul className="space-y-4">
          {filteredPayments.map((payment) => {
            const { label, badge, bar, Icon } =
              statusConfig[(payment.status || "PENDING").toUpperCase()] || statusConfig.PENDING;

            return (
              <li key={payment.id} className="flex overflow-hidden rounded-3xl bg-white shadow-lg">
                <div aria-hidden="true" className={`w-2 shrink-0 ${bar}`} />
                <div className="min-w-0 flex-1 p-5 sm:p-6">
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div>
                      <p className="text-xs font-bold text-orange-600">
                        {payment.course?.category || "CERTIFICATION"} •{" "}
                        {payment.payment_type === "COHORT" ? "College Cohort" : "Individual"}
                      </p>
                      <h3 className="mt-1 text-lg font-black text-slate-900">
                        {payment.course?.title || "Industry Training Program"}
                      </h3>
                      {isCollege && (
                        <p className="mt-1 text-sm text-slate-600">
                          {fullName(payment.student) || "Student"} ({payment.student?.email || "N/A"})
                        </p>
                      )}
                    </div>
                    <div className="sm:text-right">
                      <p className="text-2xl font-black text-slate-900">{money(payment.amount)}</p>
                      <span className={`mt-1 inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold ${badge}`}>
                        <Icon /> {label}
                      </span>
                    </div>
                  </div>

                  <div className="mt-4 flex flex-wrap items-end justify-between gap-4 border-t border-dashed border-slate-200 pt-4">
                    <dl className="flex flex-wrap gap-x-8 gap-y-2 text-sm">
                      <div>
                        <dt className="text-xs text-slate-500">Date and time</dt>
                        <dd className="font-semibold text-slate-800">{formatDateTime(payment.created_at)}</dd>
                      </div>
                      <div>
                        <dt className="text-xs text-slate-500">Method</dt>
                        <dd className="font-semibold text-slate-800">{payment.payment_method || "Online"}</dd>
                      </div>
                      <div className="min-w-0">
                        <dt className="text-xs text-slate-500">Payment ID</dt>
                        <dd className="break-all font-mono text-xs font-semibold text-slate-800">
                          {payment.razorpay_payment_id || "Pending capture"}
                        </dd>
                      </div>
                    </dl>
                    <button
                      type="button"
                      onClick={() => setSelectedReceipt(payment)}
                      className="inline-flex items-center gap-2 rounded-full bg-slate-900 px-5 py-2.5 text-sm font-bold text-white hover:bg-slate-700"
                    >
                      <FaReceipt /> View invoice
                    </button>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {selectedReceipt && (
        <TaxInvoiceModal receipt={selectedReceipt} currentUser={currentUser} onClose={() => setSelectedReceipt(null)} />
      )}
    </div>
  );
};

export default UserPaymentHistoryPanel;
