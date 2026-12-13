import assert from "node:assert/strict";
import { test } from "node:test";
import {
  calculateTaxBreakdown,
  generateInvoiceHTMLString,
} from "./invoiceGenerator.js";

test("calculates CGST and SGST for a same-state transaction", () => {
  assert.deepEqual(calculateTaxBreakdown(1180, true), {
    bv: 1000,
    cgst: 90,
    sgst: 90,
    igst: 0,
    tax: 180,
    total: 1180,
  });
});

test("calculates IGST for an inter-state transaction", () => {
  assert.deepEqual(calculateTaxBreakdown(1180, false), {
    bv: 1000,
    cgst: 0,
    sgst: 0,
    igst: 180,
    tax: 180,
    total: 1180,
  });
});

test("uses stored tax amounts when present and derives tax for older receipts", () => {
  assert.deepEqual(calculateTaxBreakdown(1180, true, 1000, 180), {
    bv: 1000,
    cgst: 90,
    sgst: 90,
    igst: 0,
    tax: 180,
    total: 1180,
  });
  assert.equal(calculateTaxBreakdown(1180, false).igst, 180);
});

test("generates an invoice from transaction data without placeholder details", () => {
  const invoice = generateInvoiceHTMLString({
    id: 17,
    amount: 1180,
    status: "SUCCESS",
    created_at: "2026-12-13T10:00:00.000Z",
    razorpay_payment_id: "pay_actual_17",
    student: {
      first_name: "Asha",
      last_name: "Kumar",
      email: "asha@example.com",
      student_profile: { state: "Odisha" },
    },
    course: { title: "Frontend Development", category: "FRONTEND" },
  });

  assert.match(invoice, /FTSTINV261200017/);
  assert.match(invoice, /ASHA KUMAR/);
  assert.match(invoice, /pay_actual_17/);
  assert.match(invoice, /CGST \(9%\)/);
  assert.match(invoice, /SGST \(9%\)/);
  assert.match(invoice, /IGST \(18%\)/);
  assert.doesNotMatch(invoice, /ANIKET KUMAR|pay_live_948aBc123xyz|25000/);
});
