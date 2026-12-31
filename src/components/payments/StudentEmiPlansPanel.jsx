import { useCallback, useEffect, useState } from "react";
import { FaCalendarAlt, FaCheckCircle, FaCreditCard, FaSpinner } from "react-icons/fa";
import { toast } from "react-toastify";
import { createEmiInstallmentOrder, getMyEmiPlans, verifyPayment } from "../../service/paymentService";
import { loadRazorpayScript } from "../../utils/loadRazorpay";
import { formatCoursePrice } from "../../utils/coursePricing";

const formatDate = (value) => value ? new Date(`${value}T00:00:00`).toLocaleDateString() : "—";

export default function StudentEmiPlansPanel({ currentUser }) {
  const [plans, setPlans] = useState([]);
  const [loading, setLoading] = useState(true);
  const [payingId, setPayingId] = useState(null);
  const [sandboxOrder, setSandboxOrder] = useState(null);

  const refresh = useCallback(async () => {
    const data = await getMyEmiPlans();
    setPlans(Array.isArray(data) ? data : []);
  }, []);

  useEffect(() => {
    let active = true;
    getMyEmiPlans()
      .then((data) => { if (active) setPlans(Array.isArray(data) ? data : []); })
      .catch((error) => toast.error(error.response?.data?.message || "Could not load EMI plans"))
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  const verify = async (order, response, method = "ONLINE") => {
    await verifyPayment({
      razorpay_order_id: order.order_id,
      razorpay_payment_id: response.razorpay_payment_id,
      razorpay_signature: response.razorpay_signature,
      batch_timing: "MORNING",
      payment_method: method,
    });
    await refresh();
    toast.success(`Installment ${order.installment_number} paid successfully.`);
    setSandboxOrder(null);
  };

  const payInstallment = async (installment) => {
    try {
      setPayingId(installment.id);
      const order = await createEmiInstallmentOrder(installment.id);
      const scriptLoaded = order.is_mock ? false : await loadRazorpayScript();
      if (order.is_mock || !scriptLoaded || !window.Razorpay || order.key_id?.includes("placeholder")) {
        setSandboxOrder(order);
        setPayingId(null);
        return;
      }
      const razorpay = new window.Razorpay({
        key: order.key_id,
        amount: order.amount,
        currency: order.currency || "INR",
        name: "First Track Skills Academy",
        description: `${order.course?.title || "Course"} · EMI installment ${order.installment_number}`,
        order_id: order.order_id,
        prefill: { name: [currentUser?.first_name, currentUser?.last_name].filter(Boolean).join(" "), email: currentUser?.email },
        theme: { color: "#f97316" },
        handler: async (response) => {
          try {
            await verify(order, response);
          } catch (error) {
            toast.error(error.response?.data?.message || "Installment verification failed");
          } finally {
            setPayingId(null);
          }
        },
        modal: { ondismiss: () => setPayingId(null) },
      });
      razorpay.open();
    } catch (error) {
      toast.error(error.response?.data?.message || error.message || "Could not start EMI payment");
      setPayingId(null);
    }
  };

  const completeSandboxPayment = async () => {
    if (!sandboxOrder) return;
    try {
      setPayingId(sandboxOrder.emi_installment_id);
      await verify(sandboxOrder, {
        razorpay_payment_id: `pay_mock_emi_${Date.now()}`,
        razorpay_signature: "mock_signature_dev_sandbox",
      }, "ONLINE_MOCK");
    } catch (error) {
      toast.error(error.response?.data?.message || "Sandbox installment payment failed");
    } finally {
      setPayingId(null);
    }
  };

  if (loading) return <div className="flex min-h-64 items-center justify-center gap-2 text-slate-600"><FaSpinner className="animate-spin text-orange-500" /> Loading your EMI plans…</div>;

  return (
    <section className="mx-auto max-w-6xl space-y-5">
      <header className="rounded-3xl bg-gradient-to-br from-slate-900 to-orange-950 p-6 text-white sm:p-8">
        <p className="text-xs font-black uppercase tracking-[.18em] text-orange-300">Flexible course payments</p>
        <h2 className="mt-2 text-3xl font-black">Your EMI plans</h2>
        <p className="mt-2 max-w-2xl text-sm text-slate-300">Review each monthly due date and pay installments securely. Your course access begins after your first successful installment.</p>
      </header>

      {!plans.length ? <div className="rounded-3xl border border-dashed border-slate-300 bg-white p-10 text-center"><FaCalendarAlt className="mx-auto text-3xl text-slate-300" /><h3 className="mt-3 font-black text-slate-800">No EMI offers yet</h3><p className="mt-1 text-sm text-slate-500">If the owner assigns an EMI plan to your account, it will appear here.</p></div> : plans.map((plan) => {
        const installments = plan.installments || [];
        const nextInstallment = installments.find((installment) => installment.status === "PENDING");
        const paidCount = installments.filter((installment) => installment.status === "PAID").length;
        const paidAmount = installments.filter((installment) => installment.status === "PAID").reduce((sum, installment) => sum + Number(installment.amount || 0), 0);
        const progress = plan.installment_count ? Math.round(paidCount / plan.installment_count * 100) : 0;
        return <article key={plan.id} className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
          <div className="flex flex-col gap-4 border-b border-slate-100 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
            <div><p className="text-xs font-black uppercase tracking-widest text-orange-600">{plan.course?.category || "Course EMI"}</p><h3 className="mt-1 text-xl font-black text-slate-900">{plan.course?.title || "Course"}</h3><p className="mt-1 text-sm text-slate-500">{paidCount} of {plan.installment_count} installments paid · ₹{formatCoursePrice(paidAmount)} paid</p></div>
            <div className="flex items-center gap-3"><div className="text-right"><p className="text-xs text-slate-500">Plan total</p><p className="text-xl font-black text-slate-900">₹{formatCoursePrice(plan.total_amount)}</p></div><span className={`rounded-full px-3 py-1.5 text-xs font-black ${plan.status === "COMPLETED" ? "bg-emerald-100 text-emerald-800" : plan.status === "CANCELLED" ? "bg-rose-100 text-rose-800" : "bg-orange-100 text-orange-800"}`}>{plan.status}</span></div>
          </div>
          <div className="px-5 pt-5 sm:px-6"><div className="h-2 overflow-hidden rounded-full bg-slate-100"><div className="h-full rounded-full bg-emerald-500 transition-all" style={{ width: `${progress}%` }} /></div></div>
          <div className="grid gap-3 p-5 sm:grid-cols-2 lg:grid-cols-3 sm:p-6">{installments.map((installment) => {
            const isNext = nextInstallment?.id === installment.id && ["OFFERED", "ACTIVE"].includes(plan.status);
            return <div key={installment.id} className={`rounded-2xl border p-4 ${installment.status === "PAID" ? "border-emerald-200 bg-emerald-50/70" : isNext ? "border-orange-300 bg-orange-50/70" : "border-slate-200 bg-slate-50"}`}>
              <div className="flex items-center justify-between gap-2"><p className="text-xs font-black uppercase tracking-wider text-slate-500">Installment {installment.sequence_number}</p>{installment.status === "PAID" && <FaCheckCircle className="text-emerald-600" />}</div>
              <p className="mt-2 text-xl font-black text-slate-900">₹{formatCoursePrice(installment.amount)}</p><p className="mt-1 text-xs text-slate-500">Due {formatDate(installment.due_date)}</p>
              <div className="mt-3">{isNext ? <button type="button" disabled={payingId !== null} onClick={() => payInstallment(installment)} className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-orange-500 px-3 py-2.5 text-sm font-black text-slate-950 disabled:opacity-60">{payingId === installment.id ? <FaSpinner className="animate-spin" /> : <FaCreditCard />}{payingId === installment.id ? "Opening payment…" : installment.sequence_number === 1 && plan.status === "OFFERED" ? "Accept & pay first EMI" : "Pay next installment"}</button> : <span className={`inline-block rounded-full px-3 py-1.5 text-xs font-bold ${installment.status === "PAID" ? "bg-emerald-100 text-emerald-800" : "bg-slate-200 text-slate-600"}`}>{installment.status === "PAID" ? "Paid" : "Upcoming"}</span>}</div>
            </div>;
          })}</div>
        </article>;
      })}

      {sandboxOrder && <div role="dialog" aria-modal="true" className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/60 p-4"><div className="w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl"><p className="text-xs font-black uppercase tracking-widest text-orange-600">Payment confirmation</p><h3 className="mt-2 text-2xl font-black text-slate-900">Installment {sandboxOrder.installment_number}</h3><p className="mt-2 text-sm text-slate-600">Confirm the sandbox installment payment of <strong>₹{formatCoursePrice(sandboxOrder.amount_in_rupees)}</strong>.</p><div className="mt-5 flex justify-end gap-3"><button type="button" disabled={payingId !== null} onClick={() => setSandboxOrder(null)} className="rounded-xl border border-slate-300 px-4 py-2 font-bold text-slate-700">Cancel</button><button type="button" disabled={payingId !== null} onClick={completeSandboxPayment} className="inline-flex items-center gap-2 rounded-xl bg-orange-500 px-4 py-2 font-black text-slate-950 disabled:opacity-60">{payingId !== null && <FaSpinner className="animate-spin" />}Confirm sandbox payment</button></div></div></div>}
    </section>
  );
}
