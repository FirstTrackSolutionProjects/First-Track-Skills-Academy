export async function downloadCertificatePdf(element, filename = "course-certificate.pdf") {
  if (!element) throw new Error("Certificate preview is not available.");
  const [{ default: html2canvas }, { jsPDF }] = await Promise.all([import("html2canvas"), import("jspdf")]);
  const canvas = await html2canvas(element, {
    scale: 2,
    backgroundColor: "#fffdf8",
    useCORS: true,
    logging: false,
  });
  const pdf = new jsPDF({ orientation: "landscape", unit: "mm", format: "a4" });
  const width = 297;
  const height = (canvas.height * width) / canvas.width;
  pdf.addImage(canvas.toDataURL("image/png"), "PNG", 0, (210 - height) / 2, width, height);
  pdf.save(filename);
}
