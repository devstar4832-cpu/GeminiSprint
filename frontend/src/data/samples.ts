import type { SampleScenario } from "../types";

export const SAMPLE_SCENARIOS: SampleScenario[] = [
  {
    id: "upi-pin-receive",
    label: "UPI PIN / QR Receive Trap",
    badge: "UPI Scam",
    verificationRecommended: false,
    content:
      "Hi bro I am sending Rs 12,000 advance for the sofa on OLX. Scan this QR code and enter your UPI PIN to receive the amount immediately.",
  },
  {
    id: "sbi-kyc-phishing",
    label: "Fake Bank KYC Phishing SMS",
    badge: "Phishing",
    verificationRecommended: true,
    content:
      "URGENT: Dear SBI customer your YONO KYC expires in 2 hours! Update PAN now at http://sbi-kyc-verify88.xyz/update or account will be frozen.",
  },
  {
    id: "doctored-invoice",
    label: "Doctored Vendor Invoice",
    badge: "Invoice Fraud",
    verificationRecommended: true,
    content:
      "TAX INVOICE #INV-409 | Apex Tech Solutions | GSTIN: 27ABCDE1234F1Z | Web Design: ₹10,000 + Server Setup: ₹5,000 | Subtotal: ₹15,000 | GST (18%): ₹4,500 | Grand Total: ₹21,500 | Pay urgently to personal UPI: rahul.vendor99@okaxis",
  },
  {
    id: "legit-bank-alert",
    label: "Legitimate Bank Alert (Safe Control)",
    badge: "Safe Control",
    verificationRecommended: true,
    content:
      "Alert: INR 1,250.00 debited from A/c XX4821 on 12-Dec-26 via UPI to ZOMATO. Ref 634712908112. If not done by you, call 1800-11-1109 or visit sbi.co.in.",
  },
];
