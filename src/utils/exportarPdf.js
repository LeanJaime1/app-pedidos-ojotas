import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import { formatearFecha } from "./fechas";

export function exportarPdfPedido(order) {
  const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
  const club = order.client_name || "Sin nombre";
  const entrega = formatearFecha(order.due_date);
  const totalPares = order.total_pairs ?? order.items?.length ?? 0;

  // Encabezado
  doc.setFontSize(16);
  doc.setTextColor(230, 15, 0); // brand-red
  doc.text("El rey de las ojotas", 14, 16);

  doc.setFontSize(12);
  doc.setTextColor(30, 41, 59);
  doc.text(`Pedido: ${club}`, 14, 24);

  doc.setFontSize(10);
  doc.setTextColor(71, 85, 105);
  doc.text(`Entrega: ${entrega}   |   Total: ${totalPares} pares`, 14, 30);

  // Cuadrícula principal para armar y controlar
  const filas = (order.items || []).map((item, idx) => [
    idx + 1,
    item.player_name || "-",
    item.category || "-",
    item.size || "-",
    item.sole_color || "-",
    item.strap_color || "-",
    "[  ]",
  ]);

  autoTable(doc, {
    startY: 36,
    head: [["#", "Nombre", "Cat.", "Talle", "Goma", "Tira", "Listo"]],
    body: filas,
    styles: {
      fontSize: 9,
      cellPadding: 2.5,
      lineColor: [203, 213, 225],
      lineWidth: 0.2,
    },
    headStyles: {
      fillColor: [230, 15, 0],
      textColor: [255, 255, 255],
      fontStyle: "bold",
    },
    alternateRowStyles: {
      fillColor: [248, 250, 252],
    },
    columnStyles: {
      0: { cellWidth: 10, halign: "center" },
      3: { cellWidth: 16, halign: "center", fontStyle: "bold" },
      4: { cellWidth: 24 },
      5: { cellWidth: 24 },
      6: { cellWidth: 15, halign: "center" },
    },
    theme: "grid",
  });

  // Resumen consolidado por combinación (Goma / Tira) y talle
  const summary = order.summary || {};
  const resumenFilas = Object.entries(summary).map(([combo, talles]) => {
    const detalleTalles = Object.entries(talles)
      .sort(([a], [b]) => a.localeCompare(b, undefined, { numeric: true }))
      .map(([talle, cant]) => `T.${talle}: ${cant}`)
      .join("   |   ");
    return [combo, detalleTalles];
  });

  if (resumenFilas.length > 0) {
    const finalY = doc.lastAutoTable?.finalY ?? 40;
    doc.setFontSize(11);
    doc.setTextColor(30, 41, 59);
    doc.text("Resumen para armar", 14, finalY + 10);

    autoTable(doc, {
      startY: finalY + 14,
      head: [["Combinación", "Cantidades por talle"]],
      body: resumenFilas,
      styles: { fontSize: 9, cellPadding: 2.5 },
      headStyles: {
        fillColor: [255, 193, 7], // brand-gold
        textColor: [30, 41, 59],
        fontStyle: "bold",
      },
      theme: "grid",
    });
  }

  const nombreArchivo = `pedido-${club.toLowerCase().replace(/\s+/g, "-")}.pdf`;
  doc.save(nombreArchivo);
}