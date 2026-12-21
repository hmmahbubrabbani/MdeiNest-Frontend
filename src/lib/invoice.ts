import { formatMinutes, type Appointment } from "@/types/medinest";

function openPrintableDocument(title: string, bodyHtml: string) {
  const html = `<!doctype html><html><head><title>${title}</title>
    <style>
      body{font-family:system-ui,-apple-system,sans-serif;padding:36px;color:#0f172a;max-width:720px;margin:0 auto}
      h1{color:#0f766e;margin-bottom:4px}
      .meta{color:#64748b;font-size:13px;margin-bottom:24px}
      .box{border:1px solid #e2e8f0;border-radius:12px;padding:18px;margin:14px 0}
      .row{display:flex;justify-content:space-between;padding:6px 0;border-bottom:1px solid #f1f5f9;font-size:14px}
      .row:last-child{border-bottom:none}
      pre{white-space:pre-wrap;background:#f8fafc;padding:12px;border-radius:8px;font-size:13px}
    </style></head><body>${bodyHtml}<script>window.onload=()=>window.print();</script></body></html>`;
  const win = window.open("", "_blank");
  if (win) {
    win.document.write(html);
    win.document.close();
  }
}

export function downloadPaymentReceipt(appt: Appointment) {
  openPrintableDocument(
    `MediNest Receipt - ${appt._id}`,
    `<h1>MediNest Payment Receipt</h1>
     <div class="meta">Official Consultation Transaction Record</div>
     <div class="box">
       <div class="row"><span>Booking ID</span><strong>${appt._id}</strong></div>
       <div class="row"><span>Transaction ID</span><strong>${appt.tranId || "N/A"}</strong></div>
       <div class="row"><span>Specialist</span><strong>${appt.doctorName || appt.operatorId}</strong></div>
       <div class="row"><span>Schedule</span><strong>${appt.date} (${formatMinutes(appt.startMinutes)} – ${formatMinutes(appt.endMinutes)})</strong></div>
       <div class="row"><span>Mode</span><strong>${appt.mode.replace("_", " ")}</strong></div>
       <div class="row"><span>Payment Status</span><strong>${appt.paymentStatus}</strong></div>
       <div class="row"><span>Amount</span><strong>৳${appt.fee}</strong></div>
     </div>`
  );
}

export function downloadConsultationNotes(appt: Appointment) {
  openPrintableDocument(
    `MediNest Notes - ${appt._id}`,
    `<h1>MediNest Consultation Notes & Rx</h1>
     <div class="meta">Issued for ${appt.patientName || "Patient"} • ${appt.date}</div>
     <div class="box">
       <div class="row"><span>Specialist</span><strong>${appt.doctorName || appt.operatorId}</strong></div>
       <div class="row"><span>Appointment Status</span><strong>${appt.status}</strong></div>
     </div>
     <h3>Symptoms / History Log</h3>
     <pre>${appt.symptoms || "No symptoms recorded."}</pre>
     <h3>Digital Prescription</h3>
     <pre>${appt.prescription || "Pending issuance."}</pre>
     <h3>Consultation Notes</h3>
     <pre>${appt.consultationNotes || "No additional notes attached."}</pre>`
  );
}